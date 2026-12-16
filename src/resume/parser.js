const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_TEXT_LENGTH = 180_000;

function cleanText(value) {
  return String(value || '').replace(/\u0000/g, ' ').replace(/[\t\r ]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXT_LENGTH);
}

async function inflate(bytes, format = 'deflate-raw') {
  if (typeof DecompressionStream === 'undefined') throw new Error('This browser does not support local document extraction.');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > 10 * 1024 * 1024) { await reader.cancel(); throw new Error('The extracted document is too large to process safely.'); }
    chunks.push(value);
  }
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
  return output;
}

function decodeXmlText(xml) {
  return cleanText(xml.replace(/<w:tab\b[^>]*\/>/g, '\t').replace(/<w:br\b[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"));
}

async function extractDocx(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  let central = -1;
  for (let index = bytes.length - 22; index >= Math.max(0, bytes.length - 65_557); index -= 1) {
    if (view.getUint32(index, true) === 0x06054b50) { central = view.getUint32(index + 16, true); break; }
  }
  if (central < 0) throw new Error('This DOCX file does not contain a readable ZIP directory.');
  let offset = central;
  while (offset + 46 < bytes.length && view.getUint32(offset, true) === 0x02014b50) {
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.slice(offset + 46, offset + 46 + nameLength));
    if (name === 'word/document.xml') {
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.slice(dataStart, dataStart + compressedSize);
      const xmlBytes = method === 0 ? compressed : method === 8 ? await inflate(compressed) : null;
      if (!xmlBytes) throw new Error('This DOCX compression method is not supported.');
      return decodeXmlText(new TextDecoder().decode(xmlBytes));
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error('Could not find readable text in this DOCX file.');
}

function decodePdfLiteral(value) {
  return value.replace(/\\([nrtbf()\\])/g, (_, char) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' })[char] || char)
    .replace(/\\([0-7]{1,3})/g, (_, octal) => String.fromCharCode(parseInt(octal, 8)))
    .replace(/\\\r?\n/g, '');
}

function decodePdfHex(value) {
  const hex = value.replace(/\s+/g, '');
  const bytes = new Uint8Array(Math.floor(hex.length / 2));
  for (let index = 0; index < bytes.length; index += 1) bytes[index] = parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    let output = '';
    for (let index = 2; index + 1 < bytes.length; index += 2) output += String.fromCharCode((bytes[index] << 8) | bytes[index + 1]);
    return output;
  }
  return new TextDecoder('latin1').decode(bytes);
}

function pdfTextFromOperators(source) {
  const blocks = source.match(/BT[\s\S]*?ET/g) || [];
  const output = [];
  for (const block of blocks) {
    const tokens = /\(((?:\\.|[^\\)])*)\)\s*Tj|<([0-9A-Fa-f\s]+)>\s*Tj|\[((?:[\s\S])*?)\]\s*TJ/g;
    let match;
    while ((match = tokens.exec(block))) {
      if (match[1] !== undefined) output.push(decodePdfLiteral(match[1]));
      else if (match[2] !== undefined) output.push(decodePdfHex(match[2]));
      else {
        const strings = match[3].match(/\(((?:\\.|[^\\)])*)\)|<([0-9A-Fa-f\s]+)>/g) || [];
        output.push(strings.map((item) => item.startsWith('<') ? decodePdfHex(item.slice(1, -1)) : decodePdfLiteral(item.slice(1, -1))).join(''));
      }
    }
  }
  return output.join('\n');
}

async function extractPdf(buffer) {
  const bytes = new Uint8Array(buffer);
  const binary = new TextDecoder('latin1').decode(bytes);
  const chunks = [];
  const streamPattern = /<<(.*?)>>\s*stream\r?\n/gms;
  let match;
  while ((match = streamPattern.exec(binary))) {
    const start = streamPattern.lastIndex;
    const end = binary.indexOf('endstream', start);
    if (end < 0) break;
    let streamEnd = end;
    while (streamEnd > start && (bytes[streamEnd - 1] === 0x0a || bytes[streamEnd - 1] === 0x0d)) streamEnd -= 1;
    let streamBytes = bytes.slice(start, streamEnd);
    if (/\/FlateDecode/.test(match[1])) {
      try { streamBytes = await inflate(streamBytes, 'deflate'); } catch { streamPattern.lastIndex = end + 9; continue; }
    } else if (/\/Filter\s*\[/.test(match[1])) {
      streamPattern.lastIndex = end + 9;
      continue;
    }
    const streamText = new TextDecoder('latin1').decode(streamBytes);
    const extracted = pdfTextFromOperators(streamText);
    if (extracted) chunks.push(extracted);
    streamPattern.lastIndex = end + 9;
  }
  const direct = pdfTextFromOperators(binary);
  if (direct) chunks.push(direct);
  const result = cleanText(chunks.join('\n'));
  if (!result) throw new Error('No selectable text was found. This may be a scanned PDF; image-only OCR is not supported.');
  return result;
}

export async function extractResumeText(file) {
  if (!file) throw new Error('Choose a resume file first.');
  if (file.size > MAX_FILE_SIZE) throw new Error('Resume files must be 8 MB or smaller.');
  const name = String(file.name || '').toLowerCase();
  const buffer = await file.arrayBuffer();
  if (name.endsWith('.txt') || file.type === 'text/plain') return cleanText(new TextDecoder().decode(buffer));
  if (name.endsWith('.docx') || file.type.includes('wordprocessingml')) return extractDocx(buffer);
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return extractPdf(buffer);
  throw new Error('Use a PDF, DOCX, or plain-text resume.');
}
