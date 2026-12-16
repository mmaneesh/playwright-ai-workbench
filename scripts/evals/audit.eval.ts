import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatFindings, formatLines, type Finding } from '../../helpers/baseline.helper';

const finding = (page: string, rule: string, impact: string, nodes = 1): Finding => ({
  page,
  rule,
  impact,
  nodes,
});

void test('no findings give an empty table', () => {
  assert.equal(formatFindings([]), '');
});

void test('one finding gives a header and one aligned row', () => {
  assert.equal(
    formatFindings([finding('/login', 'label', 'critical', 3)]),
    'Page    Rule   Impact    Elements\n/login  label  critical  3'
  );
});

void test('critical comes first, then serious, then by page and rule', () => {
  const input = [
    finding('/a', 'color-contrast', 'serious'),
    finding('/b', 'label', 'critical'),
    finding('/a', 'button-name', 'critical'),
    finding('/a', 'aria', 'serious'),
  ];
  const rows = formatFindings(input)
    .split('\n')
    .slice(1)
    .map((row) => row.split(/\s+/).slice(0, 3).join(' '));
  assert.deepEqual(rows, [
    '/a button-name critical',
    '/b label critical',
    '/a aria serious',
    '/a color-contrast serious',
  ]);
  assert.equal(input[0].rule, 'color-contrast', 'the input is not reordered');
});

void test('a long path is shortened and keeps both ends', () => {
  const page = `/start/${'x'.repeat(120)}/the-last-part`;
  const row = formatFindings([finding(page, 'label', 'serious')]).split('\n')[1];
  const shown = row.split('  ')[0];
  assert.equal(shown.length, 60);
  assert.ok(shown.startsWith('/start/') && shown.includes('...'));
  assert.ok(shown.endsWith('/the-last-part'));
});

void test('lines list one item each and never shorten a selector', () => {
  const selector = `div.${'y'.repeat(120)} > input`;
  assert.equal(
    formatLines('heading', [`label: not listed: ${selector}`, 'aria: x']),
    `heading\n- label: not listed: ${selector}\n- aria: x`
  );
});
