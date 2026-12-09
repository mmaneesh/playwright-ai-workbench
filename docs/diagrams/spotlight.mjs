// Turns Archify's still SVG into one that highlights a step and its neighbours in turn.
// Usage: node docs/diagrams/spotlight.mjs <still.svg> <out.svg> <light|dark>
// <still.svg> comes from Archify (github.com/tt-a1i/archify): render workbench-flow.workflow.json to
// HTML, then run its bin/export-svg.mjs <html> <still.svg> light (and again with dark).
import { readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';

const STEPS = [
  ['learn', 'Learn the app'],
  ['yes', 'You agree what is correct'],
  ['write', 'Write the tests'],
  ['check', 'Repo check: a failure goes back to be fixed'],
  ['run', 'Run the tests'],
  ['heal', 'A test fails: fix, flag or ask'],
  ['go', 'Say go for the next round'],
  ['review', 'Review, then you merge'],
];
const SECONDS_PER_STEP = 4; // the first slot shows the whole diagram
const DIM = 0.14;

const [input, output, theme] = process.argv.slice(2);
const colour = theme === 'dark' ? '#e6fffb' : '#064e48';
let svg = readFileSync(input, 'utf8');

const nodes = [...new Set([...svg.matchAll(/data-node-id="([^"]+)"/g)].map((m) => m[1]))];
const edges = new Map();
for (const [tag] of svg.matchAll(/<(?:path|g)\b[^>]*data-edge-id="[^>]*>/g)) {
  const read = (name) => tag.match(new RegExp(`data-edge-${name}="([^"]+)"`))?.[1];
  edges.set(read('id'), [read('from'), read('to')]);
}
const missing = STEPS.filter(([id]) => !nodes.includes(id));
if (missing.length > 0 || edges.size === 0) {
  throw new Error(`Diagram does not match the steps: ${missing.map(([id]) => id).join(', ')}`);
}

const slots = STEPS.length + 1;
const total = SECONDS_PER_STEP * slots;
const litEdges = [new Set(edges.keys())];
const litNodes = [new Set(nodes)];
for (const [focus] of STEPS) {
  const touching = [...edges].filter(([, ends]) => ends.includes(focus));
  litEdges.push(new Set(touching.map(([id]) => id)));
  litNodes.push(new Set([focus, ...touching.flatMap(([, ends]) => ends)]));
}

const css = [];
function frames(name, values) {
  const stops = values.map((value, i) => {
    const start = ((i * 100) / slots + 0.8).toFixed(2);
    const end = (((i + 1) * 100) / slots - 0.8).toFixed(2);
    return `${start}%,${end}%{opacity:${value}}`;
  });
  css.push(`@keyframes ${name}{${stops.join('')}}`);
}
function animate(selector, name, values) {
  frames(name, values);
  css.push(`${selector}{animation:${name} ${total}s linear infinite!important}`);
}

for (const node of nodes) {
  const values = litNodes.map((lit) => (lit.has(node) ? 1 : DIM));
  animate(`[data-node-id="${node}"]`, `sp-n-${node}`, values);
}
for (const edge of edges.keys()) {
  const values = litEdges.map((lit) => (lit.has(edge) ? 1 : DIM));
  animate(`[data-edge-id="${edge}"]`, `sp-e-${edge}`, values);
}

// Moving dots on top of the highlighted arrows.
svg = svg.replace(/<path\b[^>]*data-edge-id="[^>]*?(?:\/>|><\/path>)/g, (tag) => {
  const edge = tag.match(/data-edge-id="([^"]+)"/)[1];
  const d = tag.match(/\sd="([^"]+)"/)[1];
  const values = litEdges.map((lit, i) => (i > 0 && lit.has(edge) ? 1 : 0));
  frames(`sp-f-${edge}`, values);
  css.push(
    `.sp-f-${edge}{animation:sp-f-${edge} ${total}s linear infinite,sp-march .8s linear infinite}`
  );
  return `${tag}<path class="sp-flow sp-f-${edge}" d="${d}"/>`;
});

const [, , width, height] = svg
  .match(/viewBox="([^"]+)"/)[1]
  .split(/\s+/)
  .map(Number);
const captions = STEPS.map(([, text], i) => {
  const index = i + 1;
  const values = Array.from({ length: slots }, (_, slot) => (slot === index ? 1 : 0));
  animate(`.sp-c-${index}`, `sp-c-${index}`, values);
  return `<text class="sp-caption sp-c-${index}" x="${width - 24}" y="${height - 22}">${text}</text>`;
});

css.push(
  '@keyframes sp-march{to{stroke-dashoffset:-16}}',
  `.sp-flow{fill:none;stroke:${colour};stroke-width:2.4;stroke-linecap:round;stroke-dasharray:2 14;opacity:0}`,
  `.sp-caption{fill:${colour};font:600 17px 'JetBrains Mono',Menlo,monospace;text-anchor:end;opacity:0}`,
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}.sp-flow,.sp-caption{display:none}}'
);
const end = svg.lastIndexOf('</svg>');
svg = `${svg.slice(0, end)}${captions.join('')}<style>${css.join('\n')}</style></svg>\n`;
writeFileSync(output, svg);
process.stdout.write(
  `${output}: ${STEPS.length} steps, ${total}s loop, ${edges.size} arrows` + '\n'
);
