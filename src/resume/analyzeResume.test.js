import { describe, expect, it } from 'vitest';
import { analyzeResumeText, matchResumeToJob, combineJobAssessment } from './analyzeResume.js';

const resume = analyzeResumeText(`Software developer with experience in C++ and OpenGL.
Projects
Built an independent C++ OpenGL graphics engine using GLFW and CMake.
Education
Bachelor of Computer Science.`);

describe('resume-aware matching', () => {
  it('extracts skills and independent project evidence from resume text', () => {
    expect(resume.skills.map((item) => item.name)).toEqual(expect.arrayContaining(['C++', 'OpenGL', 'GLFW', 'CMake']));
    expect(resume.projects.some((item) => /independent C\+\+ OpenGL graphics engine/i.test(item.description))).toBe(true);
  });

  it('distinguishes required and preferred skills by their sentence context', () => {
    const result = matchResumeToJob({ title: 'Graphics Engineer', description: 'Required C++ and OpenGL. Unreal Engine preferred.' }, resume);
    expect(result.requirements.find((item) => item.name === 'C++').required).toBe(true);
    expect(result.requirements.find((item) => item.name === 'Unreal Engine').preferred).toBe(true);
  });

  it('does not reject a candidate for missing preferred skills', () => {
    const result = matchResumeToJob({ title: 'Graphics Engineer', description: 'Required C++ and OpenGL. Unreal Engine preferred.' }, resume);
    expect(result.missingSkills.map((item) => item.name)).toContain('Unreal Engine');
    expect(combineJobAssessment({ status: 'eligible' }, result).status).toBe('eligible');
  });

  it('does not let missing preferred skills lower the combined assessment', () => {
    const result = matchResumeToJob({ title: 'Engineer', description: 'C++ preferred. Unreal Engine is a bonus.' }, resume);
    expect(result.missingSkills.map((item) => item.name)).toContain('Unreal Engine');
    expect(result.score).toBe(100);
    expect(combineJobAssessment({ status: 'eligible' }, result).status).toBe('eligible');
  });

  it('treats a missing stated requirement as uncertain rather than rejected', () => {
    const result = matchResumeToJob({ title: 'Graphics Engineer', description: 'Required C++ and Unreal Engine.' }, resume);
    expect(combineJobAssessment({ status: 'eligible' }, result).status).toBe('uncertain');
  });

  it('keeps a weak or incomplete resume match uncertain, not rejected', () => {
    const thin = analyzeResumeText('Software developer with experience in JavaScript and React. Built a small web application for a class project. Education: Computer Science degree.');
    const result = matchResumeToJob({ title: 'Graphics Engineer', description: 'Required C++ and OpenGL. Required Vulkan and DirectX.' }, thin);
    expect(combineJobAssessment({ status: 'eligible' }, result).status).toBe('uncertain');
  });

  it('never lets a strong resume override an eligibility blocker', () => {
    const result = matchResumeToJob({ title: 'Graphics Engineer', description: 'C++ and OpenGL.' }, resume);
    expect(combineJobAssessment({ status: 'restricted' }, result).status).toBe('restricted');
  });

  it('does not invent a resume match when no resume is configured', () => {
    const result = matchResumeToJob({ title: 'Engineer', description: 'C++' }, null);
    expect(result.enabled).toBe(false);
    expect(combineJobAssessment({ status: 'eligible' }, result).status).toBe('eligible');
  });
});
