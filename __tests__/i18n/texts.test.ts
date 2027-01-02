/// <reference types="node" />
import { parse } from '@babel/parser';
import traverse, { type NodePath } from '@babel/traverse';
import type { CallExpression, JSXAttribute, JSXText } from '@babel/types';
import fs from 'fs';
import path from 'path';
import { DAY_LABELS, MONTH_NAMES } from '@/features/delivery/screens/CreateDeliveryScreen/components/CustomCalendar';
import { MONTHS } from '@/features/delivery/utils/pickupDateTime';
import { PACKAGE_SIZES } from '@/features/delivery/packageTypes';
import { id } from '@/i18n/id';

const ROOT = path.join(__dirname, '../..');
const PLACES = ['app', 'components', 'contexts', 'features', 'hooks', 'services', 'utils'];

/** The props that somebody reads, or that is read to them. */
const READ = /^(label|title|subtitle|placeholder|hint|message|what|reason|actionLabel|backLabel|modalTitle|accessibilityLabel|accessibilityHint)$/;
/** Names, which are the same in every language. */
const NAMES = new Set(['Drovery', 'ID', 'Jakarta', 'WhatsApp', 'you@example.com']);

const files = PLACES.flatMap((place) =>
  (fs.readdirSync(path.join(ROOT, place), { recursive: true }) as string[])
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => path.join(place, file)),
);
const translated = new Set<string>();
const bare: string[] = [];

for (const file of files) {
  const ast = parse(fs.readFileSync(path.join(ROOT, file), 'utf8'), {
    sourceType: 'module',
    plugins: ['typescript', 'jsx'],
  });
  const note = (text: string) => {
    if (/[A-Za-z]{2}/.test(text) && !NAMES.has(text.trim())) bare.push(`${file}: ${text.trim()}`);
  };
  traverse(ast, {
    CallExpression({ node }: NodePath<CallExpression>) {
      const [text] = node.arguments;
      if (node.callee.type !== 'Identifier' || node.callee.name !== 't') return;
      if (text?.type === 'StringLiteral') translated.add(text.value);
    },
    JSXText: ({ node }: NodePath<JSXText>) => note(node.value),
    JSXAttribute({ node }: NodePath<JSXAttribute>) {
      if (READ.test(String(node.name.name)) && node.value?.type === 'StringLiteral') note(node.value.value);
    },
  });
}

describe('the texts of the app', () => {
  it('all go through t, or they stay English', () => {
    expect(bare).toEqual([]);
  });

  it('are all there in Indonesian', () => {
    for (const word of [...DAY_LABELS, ...MONTH_NAMES, ...MONTHS, ...PACKAGE_SIZES]) translated.add(word);
    expect([...translated].filter((text) => !(text in id))).toEqual([]);
  });

  it('have no translation that nobody uses any more', () => {
    expect(Object.keys(id).filter((text) => !translated.has(text))).toEqual([]);
  });

  it('keep their holes in the translation', () => {
    const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [text, said] of Object.entries(id)) expect([text, holes(said)]).toEqual([text, holes(text)]);
  });
});
