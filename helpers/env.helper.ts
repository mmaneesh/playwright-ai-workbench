import dotenv from 'dotenv';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ENV_NAME } from '../types/schemas/target.schema';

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
  dotenv.config({ path: file });
  // Workers and the baseline's child runs inherit this marker, so the line prints once.
  if (!process.env.ENV_ANNOUNCED) console.log(`Environment: ${name} (env-config/${name}.env)`);
  process.env.ENV_ANNOUNCED = '1';
} else {
  dotenv.config();
}

const set = OVERRIDES.filter((key) => process.env[key] !== undefined);
if (set.length > 0) {
  stop(
    `${set.join(' and ')} is set (shell, .env or an environment file). ` +
      'Addresses come only from the target file (specs/<target>.target.ts); remove it.'
  );
}
