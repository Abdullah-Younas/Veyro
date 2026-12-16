import { describe, expect, it } from 'vitest';
import { extractResumeText } from './parser.js';

describe('local resume document extraction', () => {
  it('reads plain text resumes', async () => {
    const file = new File(['Software developer with C++ and OpenGL experience.'], 'resume.txt', { type: 'text/plain' });
    await expect(extractResumeText(file)).resolves.toContain('C++ and OpenGL');
  });

  it('extracts selectable text from a basic PDF', async () => {
    const source = '%PDF-1.4\n1 0 obj\n<< /Length 100 >>\nstream\nBT (Software developer with C++ and OpenGL experience.) Tj ET\nendstream\nendobj\n%%EOF';
    const file = new File([source], 'resume.pdf', { type: 'application/pdf' });
    await expect(extractResumeText(file)).resolves.toContain('C++ and OpenGL');
  });

  it('rejects unsupported file types clearly', async () => {
    const file = new File(['data'], 'resume.rtf', { type: 'application/rtf' });
    await expect(extractResumeText(file)).rejects.toThrow('Use a PDF, DOCX, or plain-text resume.');
  });
});
