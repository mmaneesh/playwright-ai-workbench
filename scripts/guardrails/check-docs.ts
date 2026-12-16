import fs from 'node:fs';
import path from 'node:path';
import { loadExampleTargets, loadTargets } from '../../helpers/target.helper';
import type { Target } from '../../types/schemas/target.schema';
import { planFiles } from '../evals/plans';
import { DIMENSIONS, ORACLES, TOURS, badOracles, field, scenarios } from '../evals/vocabulary';
import { hardcodedOrigins } from '../targets/origins';

// Mechanical consistency checks for the process documents (templates, workbooks, log).
// Judgement stays with the phase sign-off; this only checks what a script can see.

interface Problem {
  file: string;
  message: string;
}

const TEMPLATES_DIR = path.join('docs', 'templates');
const SPECS_DIR = 'specs';
const LOG_FILE = path.join('docs', 'LOG.md');
const LOG_ACTIVE_CAP = 30;
const SKIP_DIRS = new Set(['node_modules', '.git', 'test-results', 'playwright-report', 'dist']);

const problems: Problem[] = [];

function report(file: string, message: string): void {
  problems.push({ file, message });
}

// Every document path mentioned must exist. Paths with placeholders are skipped.
function checkFileReferences(files: string[]): void {
  const docPath =
    /docs\/(?:templates|targets)\/[A-Za-z0-9_.\-/<>]+\.md|docs\/[A-Z_]+\.md|CORE_PRINCIPLES\.md/g;
  const templateName = /\b0[1-6]-[A-Z-]+\.template\.md\b/g;
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    for (const match of content.matchAll(docPath)) {
      const ref = match[0];
      if (!ref.includes('<') && !fs.existsSync(ref)) report(file, `references missing file ${ref}`);
    }
    for (const match of content.matchAll(templateName)) {
      if (!fs.existsSync(path.join(TEMPLATES_DIR, match[0]))) {
        report(file, `references missing template ${match[0]}`);
      }
    }
  }
}

// The log holds only active entries, unique IDs, valid phases, and stays under the cap.
function checkLog(): void {
  const ids = new Set<string>();
  let active = 0;
  for (const line of fs.readFileSync(LOG_FILE, 'utf-8').split('\n')) {
    const cells = line.split('|').map((cell) => cell.trim());
    const id = /^`([DL]-\d{3})`$/.exec(cells[1] ?? '')?.[1];
    if (!id) continue;
    if (ids.has(id)) report(LOG_FILE, `duplicate ID ${id}`);
    ids.add(id);
    const phase = cells[3] ?? '';
    const status = cells[4] ?? '';
    if (!/^(All|[1-6](, [1-6])*)$/.test(phase))
      report(LOG_FILE, `${id} has invalid phase "${phase}"`);
    if (status === 'Active') active++;
    else report(LOG_FILE, `${id} has status "${status}"; delete entries that are not Active`);
  }
  if (active > LOG_ACTIVE_CAP) {
    report(
      LOG_FILE,
      `${active} active entries exceed the cap of ${LOG_ACTIVE_CAP}; prune at sign-off`
    );
  }
}

// Per docs/INTENT.md §4 and the rubric in docs/templates/README.md: every
// "## Confidence Log" entry in a spec file must have all three fields,
// Confidence an integer 1-10 - makes the confidence rubric mechanically
// enforced instead of an instruction nothing verifies.
function checkConfidenceBlocks(): void {
  for (const file of planFiles()) {
    const content = fs.readFileSync(file, 'utf-8');
    const logSection = /## Confidence Log([\s\S]*)$/.exec(content)?.[1];
    if (logSection === undefined) {
      report(file, 'has no "## Confidence Log" section');
      continue;
    }
    const entries = logSection.split(/^### /m).slice(1);
    if (entries.length === 0) {
      report(file, '"## Confidence Log" has no dated entries');
      continue;
    }
    for (const entry of entries) {
      const heading = entry.split('\n')[0]?.trim() ?? '(unknown entry)';
      const confidence = /^-\s*Confidence:\s*(\S+)/m.exec(entry)?.[1];
      const unknowns = /^-\s*Unknowns:\s*(.+)$/m.exec(entry)?.[1]?.trim();
      const rationale = /^-\s*Rationale:\s*(.+)$/m.exec(entry)?.[1]?.trim();
      for (const name of ['Status', 'Confidence', 'Unknowns']) {
        if (entry.split(`\n- ${name}:`).length !== 2) {
          report(file, `Confidence Log entry "${heading}" needs exactly one ${name} line`);
        }
      }
      const status = /^-\s*Status:\s*(Done|Needs review)\s*$/m.exec(entry)?.[1];
      if (!status) report(file, `Confidence Log entry "${heading}" has no valid Status`);
      // The whole bullet, wrapped lines included, must say "none" and nothing else.
      const open =
        entry
          .split(/^- Unknowns:/m)[1]
          ?.split(/^(?:- |\s*$)/m)[0]
          .trim() ?? '';
      if (status === 'Done' && (Number(confidence) < 8 || !/^none\.?$/i.test(open))) {
        report(file, `Confidence Log entry "${heading}" cannot be Done: needs 8+ and no unknowns`);
      }
      if (
        !confidence ||
        !/^\d+$/.test(confidence) ||
        Number(confidence) < 1 ||
        Number(confidence) > 10
      ) {
        report(file, `Confidence Log entry "${heading}" has no valid Confidence (1-10 integer)`);
      }
      if (!unknowns) report(file, `Confidence Log entry "${heading}" has no Unknowns field`);
      if (!rationale) report(file, `Confidence Log entry "${heading}" has no Rationale field`);
    }
  }
}

// Per specs/TEMPLATE.md, "Coverage map": every plan lists its areas with a status, whether
// each is in this pass, and the risks and scenarios behind it. A declared risk has a
// scenario or a "Not covered: R-nnn, reason" line, and no Confidence Log entry may say
// Done, or "Unknowns: none", while an area in this pass is not Tested.
const MAP_STATUS = ['Not explored', 'Explored', 'Tested'];
const MAP_COLUMNS = ['Area', 'Status', 'Pass', 'Risks', 'Scenarios'];

function checkCoverageMaps(): void {
  for (const file of planFiles()) {
    const content = fs.readFileSync(file, 'utf-8');
    const section = /^## Coverage map[ \t]*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(content)?.[1];
    if (section === undefined) {
      report(file, 'has no "## Coverage map" section (format: specs/TEMPLATE.md)');
      continue;
    }
    const rows = section
      .split('\n')
      .filter((line) => line.trim().startsWith('|'))
      .map((line) =>
        line
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((cell) => cell.trim())
      );
    if (rows.length < 3 || rows[0].join('|') !== MAP_COLUMNS.join('|')) {
      report(
        file,
        `Coverage map is malformed: needs a table with columns ${MAP_COLUMNS.join(', ')}`
      );
      continue;
    }
    const known = new Set(scenarios(content).map((scenario) => scenario.id));
    const mapped = new Set<string>();
    const declared = new Set<string>();
    let openInScope = false;
    for (const row of rows.slice(2)) {
      const [area, status, pass, risks, linked] = row;
      if (row.length !== MAP_COLUMNS.length || !area) {
        report(file, `Coverage map row "${row.join(' | ')}" does not have 5 cells with an Area`);
        continue;
      }
      if (!MAP_STATUS.includes(status)) {
        report(
          file,
          `Coverage map row "${area}" has Status "${status}"; use ${MAP_STATUS.join(', ')}`
        );
      }
      if (pass !== 'In' && pass !== 'Out') {
        report(file, `Coverage map row "${area}" has Pass "${pass}"; use In or Out`);
      }
      if (pass === 'In' && status !== 'Tested') openInScope = true;
      for (const [cells, pattern, column] of [
        [risks, /^R-\d{3}$/, 'Risks'],
        [linked, /^(SC|VIS|AUD)-\d{3}$/, 'Scenarios'],
      ] as const) {
        const ids = cells
          .replace(/`/g, '')
          .split(',')
          .map((id) => id.trim());
        if (ids.join() === '-') continue;
        for (const id of ids) {
          if (!pattern.test(id))
            report(file, `Coverage map row "${area}" has "${id}" in ${column}; use IDs or -`);
          else if (column === 'Risks') declared.add(id);
          else if (!known.has(id))
            report(file, `Coverage map row "${area}" names ${id}, which is not a scenario`);
          else mapped.add(id);
        }
      }
    }
    // A risk is declared by the map or by a risk table row; it needs a scenario or a reason.
    for (const match of content.matchAll(/^\|\s*`?(R-\d{3})`?\s*\|/gm)) declared.add(match[1]);
    const covered = new Set<string>();
    for (const { body } of scenarios(content)) {
      const line = /^- Risk:.*$/m.exec(body)?.[0] ?? '';
      for (const id of line.matchAll(/R-\d{3}/g)) covered.add(id[0]);
    }
    for (const match of content.matchAll(/Not covered:\s*`?(R-\d{3})`?\s*,\s*\S.{2,}/g)) {
      covered.add(match[1]);
    }
    for (const id of [...declared].sort()) {
      if (!covered.has(id)) {
        const short = new RegExp(`Not covered:\\s*\`?${id}\`?`).test(content);
        report(
          file,
          short
            ? `${id} has a "Not covered" line the check rejects: after "${id}," the reason needs at least 3 characters after the comma, for example "Not covered: ${id}, low risk"`
            : `${id} has no scenario and no "Not covered: ${id}, <reason>" line`
        );
      }
    }
    const logSection = /## Confidence Log([\s\S]*)$/.exec(content)?.[1] ?? '';
    if (!openInScope) continue;
    for (const entry of logSection.split(/^### /m).slice(1)) {
      const status = /^-\s*Status:\s*(\S+)/m.exec(entry)?.[1];
      const open = /^-\s*Unknowns:\s*(.+)$/m.exec(entry)?.[1]?.trim() ?? '';
      if (status === 'Done' || /^none\.?$/i.test(open)) {
        const heading = entry.split('\n')[0]?.trim() ?? '(unknown entry)';
        report(
          file,
          `Confidence Log entry "${heading}" says Done or no unknowns while an in-scope Coverage map row is not Tested`
        );
      }
    }
  }
}

// Per docs/INTENT.md §1 (first-time journey): no target is explored before the user
// said they are allowed to test it, recorded as originConfirmedOn.
function checkOriginsConfirmed(targets: Target[]): void {
  for (const target of targets) {
    if (target.originConfirmedOn) continue;
    report(
      `${target.name}.target.ts`,
      'has no originConfirmedOn; ask the user whether they are allowed to test this target, then record the date they said yes'
    );
  }
}

// Per docs/INTENT.md §2: origins live in target files only, never in shared run config.
function checkNoHardcodedOrigins(): void {
  const files = [
    ...listFiles('config'),
    ...listFiles('fixtures'),
    ...listFiles('examples').filter((file) => /[/\\]fixtures[/\\][^/\\]+\.ts$/.test(file)),
    path.join('helpers', 'target.helper.ts'),
    'docker-compose.yml',
  ];
  for (const file of files) {
    for (const origin of hardcodedOrigins(fs.readFileSync(file, 'utf-8'))) {
      report(file, `hardcodes ${origin}; origins belong in the target file`);
    }
  }
}

// Per docs/INTENT.md §2: the process layer must never name a specific target. Checks
// every target file's aliases against AGENTS.md, CORE_PRINCIPLES.md, and every
// agent/skill file.
function checkProcessLayerAgnostic(targets: Target[]): void {
  const names = targets.flatMap((target) => target.aliases.map((alias) => alias.toLowerCase()));
  if (names.length === 0) return;

  const processFiles = [
    'AGENTS.md',
    'CORE_PRINCIPLES.md',
    ...listFiles(path.join('.claude', 'agents')),
    ...listFiles(path.join('.claude', 'skills')),
    ...listFiles(path.join('.agents', 'agents')),
    ...listFiles(path.join('.agents', 'skills')),
  ].filter((file) => fs.existsSync(file));

  for (const file of processFiles) {
    const lower = fs.readFileSync(file, 'utf-8').toLowerCase();
    for (const name of names) {
      if (lower.includes(name)) {
        report(file, `names a specific target ("${name}") - the process layer must stay agnostic`);
      }
    }
  }
}

// Full paths of the files under `dir`, and [] when there is no such folder.
function listFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
}

function body(content: string): string {
  const parts = content.split(/^---\s*$/m);
  return parts.length >= 3 ? parts.slice(2).join('---').trim() : content.trim();
}

// The skills under .claude are a generated copy of .agents. They must never differ.
function checkSkillCopies(): void {
  const source = path.join('.agents', 'skills');
  const copy = path.join('.claude', 'skills');
  const relative = (root: string): string[] =>
    listFiles(root).map((file) => path.relative(root, file));
  const sourceFiles = relative(source).sort();
  const copyFiles = relative(copy).sort();
  if (sourceFiles.join('\n') !== copyFiles.join('\n')) {
    report(copy, 'file list differs from .agents/skills; run npm run skills:sync');
    return;
  }
  for (const file of sourceFiles) {
    if (
      fs.readFileSync(path.join(source, file), 'utf-8') !==
      fs.readFileSync(path.join(copy, file), 'utf-8')
    ) {
      report(path.join(copy, file), 'differs from .agents/skills; run npm run skills:sync');
    }
  }
}

// Agent bodies are identical across platforms; only the tool names in the frontmatter differ.
function checkAgentBodies(): void {
  const source = path.join('.agents', 'agents');
  if (!fs.existsSync(source)) return;
  for (const name of fs.readdirSync(source)) {
    const copy = path.join('.claude', 'agents', name);
    if (!fs.existsSync(copy)) {
      report(copy, 'missing Claude copy of the agent');
    } else if (
      body(fs.readFileSync(path.join(source, name), 'utf-8')) !==
      body(fs.readFileSync(copy, 'utf-8'))
    ) {
      report(copy, 'body differs from .agents/agents; keep the bodies identical');
    }
  }
}

// Claude agent tool names must use a server that .mcp.json defines, and (closes L-001)
// the specific tool must actually exist on that server's pinned version, checked against
// a ground-truth allowlist captured from a live session - not just that the server exists.
function checkClaudeToolServers(): void {
  const agentsDir = path.join('.claude', 'agents');
  if (!fs.existsSync(agentsDir) || !fs.existsSync('.mcp.json')) return;
  const parsed: unknown = JSON.parse(fs.readFileSync('.mcp.json', 'utf-8'));
  const serverConfigs =
    typeof parsed === 'object' && parsed !== null && 'mcpServers' in parsed
      ? (parsed as { mcpServers: Record<string, { args?: string[] }> }).mcpServers
      : {};
  const servers = new Set(Object.keys(serverConfigs));

  const allowlistPath = path.join('scripts', 'guardrails', 'mcp-tool-allowlist.json');
  const allowlist: Record<string, Record<string, string[]>> = fs.existsSync(allowlistPath)
    ? JSON.parse(fs.readFileSync(allowlistPath, 'utf-8'))
    : {};

  // Resolve each server's pinned "<package>@<version>" from its launch args, e.g.
  // "@playwright/mcp@0.0.83", so a version bump is visible without parsing lockfiles.
  const pinnedVersions = new Map<string, string>();
  for (const [server, config] of Object.entries(serverConfigs)) {
    const pinned = (config.args ?? []).find((arg) => /^@?[\w-]+\/[\w-]+@[\w.-]+$/.test(arg));
    if (pinned) pinnedVersions.set(server, pinned);
  }

  for (const name of fs.readdirSync(agentsDir)) {
    const file = path.join(agentsDir, name);
    const toolsLine = /^tools:\s*(.+)$/m.exec(fs.readFileSync(file, 'utf-8'))?.[1] ?? '';
    for (const tool of toolsLine.split(',').map((t) => t.trim())) {
      const match = /^mcp__([^_]+(?:_[^_]+)*?)__(.+)$/.exec(tool);
      if (!match) continue;
      const [, server, toolName] = match;
      if (!servers.has(server)) {
        report(file, `tool ${tool} uses server "${server}" which .mcp.json does not define`);
        continue;
      }
      const serverAllowlist = allowlist[server];
      if (!serverAllowlist) {
        report(
          file,
          `server "${server}" has no entry in ${allowlistPath}; add one to verify ${tool}`
        );
        continue;
      }
      const pinned = pinnedVersions.get(server);
      const versionTools = pinned ? serverAllowlist[pinned] : undefined;
      if (!versionTools) {
        report(
          file,
          `${allowlistPath} has no tool list for ${server}@${pinned ?? 'unknown'}; regenerate it from a live session before trusting ${tool}`
        );
        continue;
      }
      if (!versionTools.includes(toolName)) {
        report(
          file,
          `tool ${tool} is not in the known tool set for ${pinned} - it was likely renamed or removed upstream`
        );
      }
    }
  }
}

// Per docs/INTENT.md §4: every stage's agent or skill carries its own Done and stop
// conditions. Claude copies are covered by the identical-copy checks above.
function checkStageDoneSections(): void {
  const stageOwners: [string, number[]][] = [
    [path.join('.agents', 'agents', 'explorer.md'), [0, 1]],
    [path.join('.agents', 'skills', 'scenarios', 'SKILL.md'), [2, 3]],
    [path.join('.agents', 'skills', 'test-spec', 'SKILL.md'), [4]],
    [path.join('.agents', 'agents', 'verifier.md'), [5]],
  ];
  for (const [file, stages] of stageOwners) {
    if (!fs.existsSync(file)) {
      report(file, 'missing');
      continue;
    }
    const section = /^## Done \/ stop conditions.*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(
      fs.readFileSync(file, 'utf-8')
    )?.[1];
    if (section === undefined) {
      report(file, 'has no "## Done / stop conditions" section');
      continue;
    }
    // A file covering several stages names each one.
    for (const stage of stages) {
      const prefix = stages.length > 1 ? `Stage ${stage} ` : '';
      for (const phrase of [`${prefix}done when`, `${prefix}stop and ask when`]) {
        if (!section.toLowerCase().includes(phrase.toLowerCase())) {
          report(file, `Done section does not say "${phrase}"`);
        }
      }
    }
  }
}

// Per docs/INTENT.md §5: names from the shared vocabulary are used word for word.
// Per specs/TEMPLATE.md, "Depth record": an In area that is Explored or Tested says, for
// each of the four depth groups, whether it was tried or why not.
const DEPTH_COLUMNS = ['Area', 'Positive', 'Negative', 'Edge', 'Failure'];

function tableRows(section: string): string[][] {
  return section
    .split('\n')
    .filter((line) => line.trim().startsWith('|'))
    .map((line) =>
      line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((cell) => cell.trim())
    );
}

// A "Tried" cell names what it rests on: scenario IDs that exist in the plan, or
// evidence files that exist in the repository.
function checkTriedEvidence(
  file: string,
  area: string,
  group: string,
  cell: string,
  scenarioIds: Set<string>
): void {
  const ids = cell.match(/\bSC-\d+\b/g) ?? [];
  const files = cell.match(/[\w./-]+\.(?:png|jpe?g|md|json|txt|zip)\b/g) ?? [];
  const where = `Depth record row "${area}" (${group})`;
  if (ids.length === 0 && files.length === 0) {
    report(file, `${where} says Tried but names no scenario (SC-nnn) or evidence file`);
  }
  for (const id of ids) {
    if (!scenarioIds.has(id))
      report(file, `${where} cites ${id}, which is not a scenario in this plan`);
  }
  for (const evidence of files) {
    if (!fs.existsSync(evidence)) report(file, `${where} cites ${evidence}, which does not exist`);
  }
}

function checkDepthRecords(): void {
  for (const file of planFiles()) {
    const content = fs.readFileSync(file, 'utf-8');
    const mapRows = tableRows(
      /^## Coverage map[ \t]*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(content)?.[1] ?? ''
    ).slice(2);
    const needed = mapRows
      .filter(([, status, pass]) => pass === 'In' && (status === 'Explored' || status === 'Tested'))
      .map(([area]) => area);
    if (needed.length === 0) continue;
    const depth = /^## Depth record[ \t]*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(content)?.[1];
    if (depth === undefined) {
      report(file, 'has no "## Depth record" section (format: specs/TEMPLATE.md)');
      continue;
    }
    const rows = tableRows(depth);
    if (rows.length < 3 || rows[0].join('|') !== DEPTH_COLUMNS.join('|')) {
      report(
        file,
        `Depth record is malformed: needs a table with columns ${DEPTH_COLUMNS.join(', ')}`
      );
      continue;
    }
    const scenarioIds = new Set([...content.matchAll(/^### (SC-\d+)\b/gm)].map((m) => m[1]));
    const byArea = new Map(rows.slice(2).map((row) => [row[0], row]));
    for (const area of needed) {
      const row = byArea.get(area);
      if (!row) {
        report(file, `Depth record has no row for "${area}", which is In and Explored or Tested`);
        continue;
      }
      DEPTH_COLUMNS.slice(1).forEach((group, index) => {
        const cell = row[index + 1] ?? '';
        if (!/^(Tried\b|Not tried: \S.{2,})/.test(cell)) {
          report(
            file,
            `Depth record row "${area}" has "${cell}" for ${group}; use "Tried: <SC-nnn or evidence file>" or "Not tried: <reason>"`
          );
        } else if (cell.startsWith('Tried')) {
          checkTriedEvidence(file, area, group, cell, scenarioIds);
        }
      });
    }
  }
}

function checkVocabulary(): void {
  const notes = [SPECS_DIR, path.join('docs', 'targets'), 'examples'];
  for (const file of notes.flatMap((dir) => listFiles(dir))) {
    if (!file.endsWith('.md') || file.endsWith('TEMPLATE.md')) continue;
    const content = fs.readFileSync(file, 'utf-8');
    const rows = content.split('\n').filter((line) => line.startsWith('| `DEF-'));
    const used = [
      ...rows.map((row) => row.split('|')[5]),
      ...[...content.matchAll(/Oracle(?:\*\*)?:[ \t]*([^·\n]+)/g)].map((match) => match[1]),
    ];
    for (const name of used.flatMap(badOracles)) report(file, `unknown oracle "${name}"`);
  }
  for (const dir of ['.agents', '.claude']) {
    const file = path.join(dir, 'agents', 'explorer.md');
    const content = fs.readFileSync(file, 'utf-8');
    const list = (title: string) =>
      (content.split(`**${title}**`)[1]?.split(':\n')[1]?.split('\n\n')[0] ?? '')
        .replace(/\s+/g, ' ')
        .replace(/\.$/, '')
        .split(', ');
    const tours = [
      ...(content.split('**Tours**')[1]?.split('**Oracles**')[0] ?? '').matchAll(
        /^\d\. (.+?) - /gm
      ),
    ].map((match) => match[1]);
    const pairs: [string[], string[]][] = [
      [list('SFDIPOT dimensions'), DIMENSIONS],
      [tours, TOURS],
      [list('Oracles'), ORACLES],
    ];
    for (const [found, shared] of pairs) {
      if (found.join() !== shared.join()) report(file, `lists "${found.join(', ')}"`);
    }
  }
}

// Per docs/INTENT.md §4: every P0 and P1 scenario has a test that names it, or a reason.
// Whether the test passes is CI's to show.
function checkScenarioLinks(): void {
  for (const file of planFiles()) {
    // A heading that looks like a scenario but is not parsed would hide it.
    for (const [heading] of fs
      .readFileSync(file, 'utf-8')
      .matchAll(/^#+\s+\W*(?:SC|VIS|AUD)-?\d.*$/gm)) {
      if (!/^#{3,4} (SC|VIS|AUD)-\d{3} - /.test(heading)) {
        report(file, `"${heading}" is not a scenario heading`);
      }
    }
    for (const { id, body } of scenarios(fs.readFileSync(file, 'utf-8'))) {
      const priority = /^`(P[012])`/.exec(field(body, 'Priority'))?.[1];
      if (!priority) report(file, `${id} has no priority \`P0\`, \`P1\` or \`P2\``);
      if (priority !== 'P0' && priority !== 'P1') continue;
      const decision = field(body, 'Decision');
      if (!/^`Automate( \(known-defect\))?`/.test(decision)) {
        if (!/^`(Charter|Not covered)`.*\([^<)][^)]*\)/.test(decision))
          report(file, `${id} is not automated and gives no reason`);
        continue;
      }
      const spec = /Spec:\s*`([^`]+)`/.exec(body)?.[1] ?? '';
      if (!/^(examples\/[\w-]+\/)?tests\/.+\.spec\.ts$/.test(spec) || !fs.existsSync(spec)) {
        report(file, `${id} links to "${spec}", which is missing or not a spec`);
        continue;
      }
      // Comments are dropped first, so a commented-out test does not count.
      const code = fs.readFileSync(spec, 'utf-8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
      if (!/\btest(\.fail)?\(/.test(code) || !new RegExp(`['"\`]${id}\\b`).test(code)) {
        report(file, `${id}: ${spec} does not name it`);
      }
      if (/\btest\s*(\.\s*describe(\s*\.\s*\w+)?)?\s*\.\s*(skip|fixme)\s*\(/.test(code)) {
        report(file, `${id}: ${spec} has a skipped test`);
      }
    }
  }
}

// The stubs stay short and point at AGENTS.md.
function checkInstructionStubs(): void {
  for (const name of ['CLAUDE.md', 'GEMINI.md']) {
    if (!fs.existsSync(name)) {
      report(name, 'missing');
      continue;
    }
    const content = fs.readFileSync(name, 'utf-8');
    if (!content.includes('AGENTS.md')) report(name, 'does not point at AGENTS.md');
    if (content.split('\n').length > 25) report(name, 'is a stub and must stay under 25 lines');
  }
}

// Every ID cited in the AGENTS.md digest must exist and be Active in the log.
function checkAgentsDigest(): void {
  if (!fs.existsSync('AGENTS.md')) {
    report('AGENTS.md', 'missing');
    return;
  }
  const active = new Set<string>();
  for (const line of fs.readFileSync(LOG_FILE, 'utf-8').split('\n')) {
    const cells = line.split('|').map((cell) => cell.trim());
    const id = /^`([DL]-\d{3})`$/.exec(cells[1] ?? '')?.[1];
    if (id && cells[4] === 'Active') active.add(id);
  }
  const digest = /## Rules that cannot wait([\s\S]*?)(?=\n## |$)/.exec(
    fs.readFileSync('AGENTS.md', 'utf-8')
  )?.[1];
  if (digest === undefined) {
    report('AGENTS.md', 'has no "Rules that cannot wait" section');
    return;
  }
  for (const match of digest.matchAll(/\b([DL]-\d{3})\b/g)) {
    if (!active.has(match[1]))
      report('AGENTS.md', `cites ${match[1]}, which is not an Active log entry`);
  }
}

async function main(): Promise<void> {
  console.log('🔍 Running Playwright AI Workbench Documentation Checker...');
  const files = listFiles('.').filter(
    (file) => file.endsWith('.md') && !file.split(path.sep).some((part) => SKIP_DIRS.has(part))
  );

  checkFileReferences(files);
  checkLog();
  checkSkillCopies();
  checkAgentBodies();
  checkClaudeToolServers();
  checkStageDoneSections();
  checkInstructionStubs();
  checkAgentsDigest();
  checkConfidenceBlocks();
  checkCoverageMaps();
  checkDepthRecords();
  checkVocabulary();
  checkScenarioLinks();
  checkNoHardcodedOrigins();
  // The checks below must see the examples too: the process layer may name none of them.
  delete process.env.EXAMPLE;
  const targets = [...(await loadTargets()), ...(await loadExampleTargets())];
  checkProcessLayerAgnostic(targets);
  checkOriginsConfirmed(targets);

  if (problems.length === 0) {
    console.log(`✅ All documentation checks passed across ${files.length} files.`);
    return;
  }
  console.error(`❌ ${problems.length} documentation problem(s):`);
  for (const problem of problems) console.error(`  - ${problem.file}: ${problem.message}`);
  process.exit(1);
}

await main();
