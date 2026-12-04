import { defineFeature, loadFeature } from 'jest-cucumber';
import { runPrinciples, PrincipleVerdict } from '../../src/principles/run-principles.js';
import { Principle } from '../../src/datamodel/index.js';

const feature = loadFeature('specs/features/constraint-fields.feature');

type RawRow = Record<string, string>;

const parseCell = (value: string): unknown => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
};

const toRows = (table: RawRow[]): Record<string, unknown>[] =>
  table.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, parseCell(value)])));

defineFeature(feature, (test) => {
  let doc: Record<string, unknown> = {};
  let principles: Principle[] = [];
  let verdicts: PrincipleVerdict[] = [];

  const verdict = (): PrincipleVerdict => {
    expect(verdicts).toHaveLength(1);
    return verdicts[0];
  };

  const errorsOf = (v: PrincipleVerdict): string[] => v.errors;

  const givenBucket = (key: string, table: RawRow[]): void => {
    doc = { [key]: toRows(table) };
  };

  const givenEmptyBucket = (key: string): void => {
    doc = { [key]: [] };
  };

  const givenPrinciple = (name: string, constraint: string): void => {
    principles = [
      {
        name,
        preferences: { points: 10 },
        purpose: 'Exists only to be run by a spec.',
        implementation: 'Nothing to implement.',
        constraints: [constraint],
      },
    ];
  };

  const run = (): void => {
    verdicts = runPrinciples(principles, doc);
  };

  const expectRemarks = (count: string): void => {
    expect(verdict().violations).toHaveLength(Number(count));
  };

  const expectError = (message: string): void => {
    expect(errorsOf(verdict())).toEqual([message]);
  };

  const expectNoError = (): void => {
    expect(errorsOf(verdict())).toEqual([]);
  };

  afterEach(() => {
    doc = {};
    principles = [];
    verdicts = [];
  });

  test('a constraint on a field no row has is an error, not a remark per row', ({ given, and, when, then }) => {
    given(/^a metrics document with bucket "(.*)" containing:$/, givenBucket);
    and(/^a principle "(.*)" with constraint "(.*)"$/, givenPrinciple);
    when('the principles are run', run);
    then(/^the principle has (\d+) remarks?$/, expectRemarks);
    and(/^the principle reports the error "(.*)"$/, expectError);
  });

  test('a constraint on a field the rows have produces remarks and no error', ({ given, and, when, then }) => {
    given(/^a metrics document with bucket "(.*)" containing:$/, givenBucket);
    and(/^a principle "(.*)" with constraint "(.*)"$/, givenPrinciple);
    when('the principles are run', run);
    then(/^the principle has (\d+) remarks?$/, expectRemarks);
    and('the principle reports no error', expectNoError);
  });

  test('an empty bucket is neither a remark nor an error', ({ given, and, when, then }) => {
    given(/^a metrics document with an empty bucket "(.*)"$/, givenEmptyBucket);
    and(/^a principle "(.*)" with constraint "(.*)"$/, givenPrinciple);
    when('the principles are run', run);
    then(/^the principle has (\d+) remarks?$/, expectRemarks);
    and('the principle reports no error', expectNoError);
  });
});
