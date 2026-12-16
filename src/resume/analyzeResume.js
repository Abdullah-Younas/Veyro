import { normalizeText } from '../engine/utils/text.js';

const SKILL_GROUPS = [
  ['C++', ['c++', 'cpp', 'cplusplus']], ['C', [' c ', ' c language ', 'c programming']],
  ['Python', ['python']], ['JavaScript', ['javascript', 'js']], ['TypeScript', ['typescript', 'ts']],
  ['Java', ['java']], ['C#', ['c#', 'c sharp']], ['Rust', ['rust']], ['Go', ['golang']], ['Ruby', ['ruby']], ['PHP', ['php']], ['Swift', ['swift']], ['Kotlin', ['kotlin']], ['Scala', ['scala']], ['R', ['r programming', 'rstudio']], ['MATLAB', ['matlab']], ['Bash', ['bash', 'shell scripting']], ['PowerShell', ['powershell']],
  ['OpenGL', ['opengl', 'glsl']], ['Vulkan', ['vulkan']], ['DirectX', ['directx', 'direct3d', 'dx12']],
  ['Computer Graphics', ['computer graphics', 'graphics programming', 'rendering', 'rasterization', 'ray tracing', '3d graphics']], ['Systems Programming', ['systems programming', 'system programming', 'operating systems']],
  ['Game Development', ['game development', 'game engine', 'gameplay programming']], ['Unreal Engine', ['unreal engine', 'unreal', 'ue5', 'ue4']],
  ['Unity', ['unity']], ['SDL', ['sdl2', 'sdl3', 'simple directmedia layer']], ['GLFW', ['glfw']],
  ['React', ['react', 'react.js', 'reactjs']], ['Next.js', ['next.js', 'nextjs']], ['Vue', ['vue.js', 'vuejs']], ['Angular', ['angular']], ['Svelte', ['svelte']], ['Node.js', ['node.js', 'nodejs']], ['Express', ['express.js', 'expressjs']], ['Django', ['django']], ['Flask', ['flask']], ['FastAPI', ['fastapi']], ['Spring', ['spring boot', 'spring framework']], ['.NET', ['.net', 'dotnet']], ['HTML', ['html']], ['CSS', ['css']],
  ['SQL', ['sql', 'postgresql', 'mysql', 'sqlite']], ['MongoDB', ['mongodb']], ['Redis', ['redis']], ['GraphQL', ['graphql']], ['WebSockets', ['websocket', 'websockets']], ['Linux', ['linux', 'ubuntu', 'debian', 'kernel']],
  ['Git', ['git', 'github']], ['Docker', ['docker', 'containerization']], ['Kubernetes', ['kubernetes', 'k8s']], ['Terraform', ['terraform']], ['CI/CD', ['ci/cd', 'continuous integration', 'continuous delivery']], ['Jenkins', ['jenkins']], ['AWS', ['aws', 'amazon web services']], ['Azure', ['microsoft azure']], ['Google Cloud', ['google cloud', 'gcp']],
  ['Machine Learning', ['machine learning', 'ml']], ['Deep Learning', ['deep learning']], ['Neural Networks', ['neural network', 'neural networks', 'transformer']],
  ['PyTorch', ['pytorch']], ['TensorFlow', ['tensorflow']], ['CUDA', ['cuda']], ['CMake', ['cmake']],
  ['Algorithms', ['algorithms', 'data structures']], ['Networking', ['networking', 'tcp/ip', 'http']], ['Compilers', ['compiler design', 'compiler construction', 'llvm']], ['Assembly', ['assembly language', 'x86 assembly', 'arm assembly']], ['Embedded Systems', ['embedded systems', 'microcontroller', 'firmware']], ['Robotics', ['robotics', 'ros2', 'robot operating system']], ['Data Engineering', ['data engineering', 'apache spark', 'kafka']],
  ['REST APIs', ['rest api', 'restful', 'api development']], ['Figma', ['figma']], ['UI/UX', ['ui/ux', 'user experience', 'user interface']]
];

const PREFERRED_MARKERS = /\b(preferred|preferably|nice to have|bonus|ideally|a plus|would be a plus|desirable|advantageous)\b/i;
const REQUIRED_MARKERS = /\b(required|must have|must be proficient|minimum qualifications|basic qualifications|you will need|we require|essential)\b/i;

function hasTerm(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i').test(text);
}

export function analyzeResumeText(rawText) {
  const text = String(rawText || '').slice(0, 180_000);
  const normalized = ` ${normalizeText(text)} `;
  if (normalized.trim().length < 80) throw new Error('The resume contains too little readable text to build a useful profile.');
  const skills = [];
  for (const [name, aliases] of SKILL_GROUPS) {
    const matched = aliases.find((alias) => hasTerm(normalized, alias.trim()));
    if (matched) skills.push({ name, matchedText: matched, evidence: 'resume' });
  }
  const lines = text.split(/\n+/).map((line) => line.trim()).filter((line) => line.length > 25);
  const projectLines = lines.filter((line) => /\b(project|built|developed|implemented|created|engine|application|open.?source|github)\b/i.test(line)).slice(0, 18);
  const experienceLines = lines.filter((line) => /\b(experience|engineer|developer|intern|employment|worked at|work history)\b/i.test(line)).slice(0, 12);
  const years = [...text.matchAll(/(\d+(?:\.\d+)?)\+?\s+years?\s+(?:of\s+)?(?:professional\s+)?experience/gi)].map((match) => Number(match[1])).filter(Number.isFinite);
  const sections = {
    projects: /\b(projects?|selected work|personal work|portfolio)\b/i.test(text),
    experience: /\b(experience|employment|work history|professional history)\b/i.test(text),
    education: /\b(education|university|bachelor|master|degree|school)\b/i.test(text)
  };
  return {
    version: 1,
    fileName: '',
    parsedAt: new Date().toISOString(),
    skills,
    projects: projectLines.map((description) => ({ description: description.slice(0, 280) })),
    experienceHighlights: experienceLines.map((description) => description.slice(0, 280)),
    statedExperienceYears: years.length ? Math.max(...years) : null,
    sections,
    textLength: text.length
  };
}

function extractJobSkills(description) {
  const text = String(description || '').replace(/\s+/g, ' ').trim();
  const found = [];
  for (const [name, aliases] of SKILL_GROUPS) {
    const alias = aliases.find((item) => hasTerm(` ${text} `, item.trim()));
    if (!alias) continue;
    const index = text.toLowerCase().indexOf(alias.trim().toLowerCase());
    const left = Math.max(text.lastIndexOf('.', index), text.lastIndexOf('!', index), text.lastIndexOf('?', index), text.lastIndexOf(';', index));
    const ends = [text.indexOf('.', index), text.indexOf('!', index), text.indexOf('?', index), text.indexOf(';', index)].filter((value) => value >= 0);
    const right = ends.length ? Math.min(...ends) + 1 : text.length;
    const context = text.slice(left + 1, right);
    const preferred = PREFERRED_MARKERS.test(context);
    const required = !preferred && REQUIRED_MARKERS.test(context);
    found.push({ name, required, preferred, importance: required ? 'required' : preferred ? 'preferred' : 'mentioned' });
  }
  return found;
}

export function matchResumeToJob(listing, resumeProfile) {
  if (!resumeProfile || !Array.isArray(resumeProfile.skills)) return {
    enabled: false, status: 'not_configured', score: null, matchedSkills: [], missingSkills: [], projectEvidence: [], experienceNotes: [], explanation: 'Add a resume in Veyro settings to enable resume matching.'
  };
  const description = `${listing?.title || ''}\n${listing?.description || ''}`;
  const requirements = extractJobSkills(description);
  const resumeSkills = new Set(resumeProfile.skills.map((item) => item.name.toLowerCase()));
  const matchedSkills = requirements.filter((item) => resumeSkills.has(item.name.toLowerCase())).map((item) => ({ ...item, evidence: resumeProfile.skills.find((skill) => skill.name.toLowerCase() === item.name.toLowerCase())?.evidence || 'resume' }));
  const missingSkills = requirements.filter((item) => !resumeSkills.has(item.name.toLowerCase()));
  const coreRequirements = requirements.filter((item) => !item.preferred);
  const weighted = coreRequirements.reduce((total, item) => total + (item.required ? 3 : 1), 0);
  const earned = matchedSkills.filter((item) => !item.preferred).reduce((total, item) => total + (item.required ? 3 : 1), 0);
  const score = requirements.length === 0 ? null : weighted ? Math.round((earned / weighted) * 100) : 100;
  const projectEvidence = resumeProfile.projects?.filter((project) => requirements.some((item) => project.description.toLowerCase().includes(item.name.toLowerCase()))).slice(0, 4) || [];
  const experienceEvidence = resumeProfile.experienceHighlights?.filter((line) => requirements.some((item) => line.toLowerCase().includes(item.name.toLowerCase()))).slice(0, 4) || [];
  const requiredMissing = missingSkills.filter((item) => item.required);
  const status = score === null ? 'insufficient_listing_detail' : score >= 55 ? 'strong' : requiredMissing.length ? 'limited_evidence' : 'partial';
  const experienceNotes = [];
  const experienceRequirement = description.match(/\b(\d+)\+?\s+years?\s+(?:of\s+)?(?:professional\s+)?experience\b/i);
  if (experienceRequirement) {
    const requested = Number(experienceRequirement[1]);
    if (resumeProfile.statedExperienceYears != null) experienceNotes.push(`The listing mentions ${requested}+ years; the resume states ${resumeProfile.statedExperienceYears}. Independent projects are also shown as practical evidence and are not converted into professional years.`);
    else experienceNotes.push(`The listing mentions ${requested}+ years, but the resume does not state a clear total. Relevant projects can still demonstrate practical ability; Veyro does not treat this gap alone as disqualification.`);
  } else if (resumeProfile.statedExperienceYears != null) experienceNotes.push(`Resume states ${resumeProfile.statedExperienceYears} years of experience; this is not independently verified.`);
  else experienceNotes.push('The resume does not state a clear total number of experience years.');
  return {
    enabled: true, status, score, requirements, matchedSkills, missingSkills, projectEvidence, experienceEvidence, experienceNotes, experienceRequirement: experienceRequirement ? Number(experienceRequirement[1]) : null,
    explanation: score === null ? 'The listing does not mention enough recognizable skills for a meaningful comparison.' : `${matchedSkills.length} of ${requirements.length} identified skills appear in the resume. Missing skills are evidence gaps, not proof that the candidate cannot perform the work.`
  };
}

export function combineJobAssessment(eligibility, resumeMatch) {
  const base = eligibility?.status || 'uncertain';
  if (base === 'restricted') return { status: 'restricted', reason: 'eligibility_blocker' };
  if (base === 'uncertain') return { status: 'uncertain', reason: 'eligibility_unconfirmed' };
  if (!resumeMatch?.enabled) return { status: 'eligible', reason: 'eligibility_only' };
  if (resumeMatch.score === null || resumeMatch.status === 'limited_evidence' || resumeMatch.status === 'partial') return { status: 'uncertain', reason: 'resume_match_needs_review' };
  return { status: 'eligible', reason: 'eligibility_and_resume_match' };
}
