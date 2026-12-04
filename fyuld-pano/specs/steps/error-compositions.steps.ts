import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defineFeature, loadFeature } from 'jest-cucumber';
import { scanErrorCompositions } from '../../src/assessments/error-compositions/index.js';
import { collectOccurrences, OccurrenceBucket } from '../../src/collectors/collect-occurrences.js';
import { ErrorComposition } from '../../src/datamodel/index.js';

const feature = loadFeature('specs/features/error-compositions.feature');

type RawRow = Record<string, string>;

defineFeature(feature, (test) => {
  let workDir = '';
  let files: string[] = [];
  let rows: ErrorComposition[] = [];
  let buckets: OccurrenceBucket[] = [];

  const writeFixture = (fileName: string, source: string): void => {
    if (!workDir) workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-error-compositions-'));
    const file = path.join(workDir, fileName);
    fs.writeFileSync(file, source);
    files.push(file);
  };

  const expectRows = (table: RawRow[]): void => {
    const actual: RawRow[] = rows.map((row) => ({
      Name: row.name,
      Kind: row.kind,
      Members: row.members.join(', '),
      ErrorMembers: row.errorMembers.join(', '),
      ComposesErrors: String(row.composesErrors),
      IsNamedError: String(row.isNamedError),
    }));
    expect(actual).toEqual(table);
  };

  const givenFixture = (fileName: string, source: string): void => {
    writeFixture(fileName, source);
  };

  const scan = (): void => {
    rows = scanErrorCompositions(files);
  };

  afterEach(() => {
    if (workDir) fs.rmSync(workDir, { recursive: true, force: true });
    workDir = '';
    files = [];
    rows = [];
  });

  test('unions and classes built only from errors compose errors, by name or through another composition', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('error compositions are scanned', scan);
    then('the error compositions are:', expectRows);
  });

  test('a declaration mixing errors with other types, or built from no error, does not compose errors', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('error compositions are scanned', scan);
    then('the error compositions are:', expectRows);
  });

  test('Exception is an error suffix as well', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('error compositions are scanned', scan);
    then('the error compositions are:', expectRows);
  });

  test('occurrence bucket exposes error compositions', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);

    when('occurrences are collected', () => {
      buckets = collectOccurrences(files, workDir);
    });

    then(/^the "(.*)" bucket has (\d+) occurrences? written to "(.*)"$/, (key: string, count: string, file: string) => {
      const bucket = buckets.find((b) => b.key === key);
      expect(bucket).toBeDefined();
      expect(bucket!.occurrences.length).toBe(Number(count));
      expect(bucket!.file).toBe(file);
    });
  });
});
