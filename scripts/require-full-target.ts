import { loadTargets } from '../helpers/target.helper';

// `npm test` runs the UI, API and audit suites against one TARGET. Say so up front
// instead of failing part way through.

const targets = await loadTargets();
const requested = process.env.TARGET;
const target = targets.find((candidate) => candidate.name === requested);

if (!target?.ui || !target.api) {
  const available = targets
    .map((t) => `${t.name} (${[t.ui && 'ui', t.api && 'api'].filter(Boolean).join(', ')})`)
    .join(', ');
  console.error(
    `npm test needs TARGET to name a target with both a ui and an api surface; ` +
      `TARGET is ${requested ? `"${requested}"` : 'not set'}.\n` +
      `Available: ${available}.\n` +
      'Run one suite at a time instead, for example TARGET=<name> npm run test:ui'
  );
  process.exit(1);
}
