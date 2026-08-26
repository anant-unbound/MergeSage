import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';

const allowedSeverities = new Set(['error', 'warning', 'suggestion']);

function buildPrompt({ prTitle, repoFullName, files }) {
  const changes = files.map((file) => `FILE: ${file.filename}\nPATCH:\n${file.patch || '(binary or no patch available)'}`).join('\n\n');
  return `You are an expert code reviewer. Review this GitHub Pull Request diff. Find concrete bugs, security vulnerabilities, performance concerns, readability problems, and missing error handling. Only comment on changed lines with an exact new-file line number. Do not invent issues.\n\nPR Title: ${prTitle}\nRepository: ${repoFullName}\n\nReturn only a JSON array with this exact shape:\n[{"file":"src/index.js","line":42,"severity":"error|warning|suggestion","comment":"Concise actionable review comment"}]\n\nCode Diff:\n${changes}`;
}

export async function reviewDiff(input) {
  if (!env.geminiApiKey) throw new Error('GEMINI_API_KEY is not configured');
  const client = new GoogleGenerativeAI(env.geminiApiKey);
  const model = client.getGenerativeModel({ model: env.geminiModel, generationConfig: { responseMimeType: 'application/json', temperature: 0.15 } });
  const result = await model.generateContent(buildPrompt(input));
  const raw = result.response.text();
  let parsed;
  try { parsed = JSON.parse(raw); } catch { throw new Error('Gemini returned invalid JSON'); }
  if (!Array.isArray(parsed)) throw new Error('Gemini response is not an array');
  const changedPaths = new Set(input.files.map((file) => file.filename));
  return { raw, comments: parsed.filter((item) => changedPaths.has(item?.file) && Number.isInteger(item?.line) && item.line > 0 && allowedSeverities.has(item?.severity) && typeof item?.comment === 'string' && item.comment.trim()).map((item) => ({ file: item.file, line: item.line, severity: item.severity, comment: item.comment.trim().slice(0, 65535) })) };
}
