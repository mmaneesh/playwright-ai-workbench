import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTargets } from '../../helpers/target.helper';
import type { Target } from '../../types/schemas/target.schema';

// The MCP client configs are static files that cannot read TypeScript, so their
// --allowed-origins list is written from the target files. docs:check fails on drift.

export const MCP_CONFIGS = [
  '.mcp.json',
  path.join('.agents', 'mcp_config.json'),
  path.join('.codex', 'config.toml'),
];

export const ALLOWED_ORIGINS = /(--allowed-origins"\s*,\s*")([^"]+)(")/;

export function hardcodedOrigins(content: string): string[] {
  // The second branch catches protocol-relative //host after a quote or compose `:-`.
  const pattern = /(?:https?:\/\/|(?<=['"`]|:-)\/\/(?=[\w[]))[^\s'"`}]+/g;
  return content.match(pattern) ?? [];
}

export function originsOf(targets: Target[]): string {
  const unconfirmed = targets.filter((target) => !target.originConfirmedOn);
  if (unconfirmed.length > 0) {
    const names = unconfirmed.map((target) => target.name).join(', ');
    throw new Error(`${names} has no originConfirmedOn; confirm the origin before allowing it`);
  }
  const urls = targets.flatMap((target) => [target.ui?.baseUrl, target.api?.baseUrl]);
  const origins = urls.filter((url) => url !== undefined).map((url) => new URL(url).origin);
  return [...new Set(origins)].sort().join(';');
}

async function main(): Promise<void> {
  const origins = originsOf(await loadTargets());
  if (!origins) throw new Error('No target files found; refusing to write an empty allowlist');
  for (const file of MCP_CONFIGS) {
    const content = fs.readFileSync(file, 'utf-8');
    if (!ALLOWED_ORIGINS.test(content)) throw new Error(`${file} has no --allowed-origins list`);
    fs.writeFileSync(file, content.replace(ALLOWED_ORIGINS, `$1${origins}$3`));
    console.log(`✅ ${file}: ${origins}`);
  }
  console.log('Restart your agent session so the browser server reads the new list.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
