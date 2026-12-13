#!/usr/bin/env node
/**
 * Copies this project's Claude Code chat history into prompts/, unedited
 * except for redactions the assessment allows: credentials, personal
 * information and local file paths.
 *
 *   node scripts/export-prompts.mjs
 *   $env:REDACT = 'me@example.com,another-term'; node scripts/export-prompts.mjs
 *
 * Redacted automatically: the Windows user name in paths, the git email, every
 * value in backend/.env and backend/.env.test. Extra terms (your email, test
 * passwords) go in REDACT, comma-separated, so they are never written in this file.
 * Run it again just before submitting, so the latest messages are included.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
// Claude Code keeps a project's sessions in ~/.claude/projects/<path with every non-alphanumeric character as ->.
const projectDir = join(homedir(), '.claude', 'projects', root.replace(/[^a-zA-Z0-9]/g, '-'));
const outDir = join(root, 'prompts', 'claude-code');

if (!existsSync(projectDir)) throw new Error(`No Claude Code history found in ${projectDir}`);

const terms = new Set();
const add = (value) => {
  const v = value?.trim();
  if (v && v.length >= 6) terms.add(v);
};

for (const t of (process.env.REDACT ?? '').split(',')) add(t);
try {
  add(execSync('git config user.email', { cwd: root }).toString());
} catch {
  // No git email configured.
}
for (const file of ['backend/.env', 'backend/.env.test']) {
  const path = join(root, file);
  if (!existsSync(path)) continue;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = /^[A-Z_]+=(.+)$/.exec(line);
    if (!match) continue;
    add(match[1]);
    // The password inside a database URL, on its own.
    const password = /^postgresql:\/\/[^:]+:([^@]+)@/.exec(match[1]);
    if (password) add(password[1]);
  }
}
// Values that are not secret (ports, origins, settings) would only blur the history.
for (const keep of ['development', 'production', 'http://localhost:5173', 'Eventora Admin']) terms.delete(keep);

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ordered = [...terms].sort((a, b) => b.length - a.length);
const user = userInfo().username;

function redact(text) {
  let out = text;
  for (const term of ordered) out = out.replace(new RegExp(escape(term), 'gi'), '[REDACTED]');
  // The user name wherever it stands alone: paths, ls output, folder names.
  out = out.replace(new RegExp(`\\b${escape(user)}\\b`, 'gi'), 'user');
  return out;
}

const sources = readdirSync(projectDir)
  .filter((name) => name.endsWith('.jsonl'))
  .map((name) => ({ from: join(projectDir, name), to: name }));
for (const { from } of [...sources]) {
  const records = join(from.replace(/\.jsonl$/, ''), 'subagents', 'model-calls', 'calls.jsonl.record');
  const session = from.replace(/^.*[\\/]/, '').replace(/\.jsonl$/, '');
  if (existsSync(records)) sources.push({ from: records, to: `${session}.model-calls.jsonl` });
}

mkdirSync(outDir, { recursive: true });
for (const { from, to } of sources) {
  const lines = readFileSync(from, 'utf8').split('\n');
  const cleaned = lines.map((line) => {
    if (!line.trim()) return line;
    const result = redact(line);
    JSON.parse(result); // Redaction must never break a record.
    return result;
  });
  const text = cleaned.join('\n');
  for (const term of ordered) {
    if (text.toLowerCase().includes(term.toLowerCase())) throw new Error(`A redacted value is still in ${to}`);
  }
  writeFileSync(join(outDir, to), text);
  console.log(`prompts/claude-code/${to}: ${cleaned.length} lines`);
}
console.log(`Redacted ${ordered.length} value(s) and the local user name.`);
