import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { ENV_NAME } from '../types/schemas/target.schema';
import { exampleNames } from './target.helper';

// Loads secrets before anything else reads process.env (docs/INTENT.md §1, Environments).
// ENV=<name> loads env-config/<name>.env directly; without it, the plain .env as before.
// Addresses are never taken from here: they come from the target file only.

const DIR = fileURLToPath(new URL('../env-config/', import.meta.url));
const OVERRIDES = ['UI_BASE_URL', 'API_BASE_URL'];

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const name = process.env.ENV;
if (name) {
  const found = fs.existsSync(DIR)
    ? fs.readdirSync(DIR).filter((file) => file.endsWith('.env') && file !== 'example.env')
    : [];
  const file = `${DIR}${name}.env`;
  if (!ENV_NAME.test(name) || name === 'example' || !fs.existsSync(file)) {
    stop(`ENV=${name} has no file in env-config/ (found: ${found.join(', ') || 'none'})`);
  }
  process.loadEnvFile(file);
  // Workers and the baseline's child runs inherit this marker, so the line prints once.
  if (!process.env.ENV_ANNOUNCED) console.log(`Environment: ${name} (env-config/${name}.env)`);
  process.env.ENV_ANNOUNCED = '1';
} else if (fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

// EXAMPLE=<app> runs one example app (examples/<app>/) and nothing of the user's own.
const example = process.env.EXAMPLE;
if (example) {
  const found = exampleNames();
  if (!found.includes(example)) {
    stop(`EXAMPLE=${example} has no folder in examples/ (found: ${found.join(', ') || 'none'})`);
  }
  process.env.TARGET ||= example;
  // The example's public demo values (login names, demo key) fill any variable still empty.
  const demo = fileURLToPath(new URL(`../examples/${example}/demo.env`, import.meta.url));
  if (fs.existsSync(demo)) {
    for (const [key, value] of Object.entries(parseEnv(fs.readFileSync(demo, 'utf-8')))) {
      if (!process.env[key]) process.env[key] = value;
    }
  }
}

const set = OVERRIDES.filter((key) => process.env[key] !== undefined);
if (set.length > 0) {
  stop(
    `${set.join(' and ')} is set (shell, .env or an environment file). ` +
      'Addresses come only from the target file (specs/<name>.target.ts); remove it.'
  );
}
