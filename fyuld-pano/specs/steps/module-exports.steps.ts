import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defineFeature, loadFeature } from 'jest-cucumber';
import { scanModuleExports } from '../../src/assessments/module-exports/index.js';
import { collectOccurrences, OccurrenceBucket } from '../../src/collectors/collect-occurrences.js';
import { ModuleExports } from '../../src/datamodel/index.js';

const feature = loadFeature('specs/features/module-exports.feature');

type RawRow = Record<string, string>;

defineFeature(feature, (test) => {
  let workDir = '';
  let files: string[] = [];
  let rows: ModuleExports[] = [];
  let buckets: OccurrenceBucket[] = [];

  const writeFixture = (fileName: string, source: string): void => {
    if (!workDir) workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-module-exports-'));
    const file = path.join(workDir, fileName);
    fs.writeFileSync(file, source);
    files.push(file);
  };

  const singleRow = (): ModuleExports => {
    expect(rows).toHaveLength(1);
    return rows[0];
  };

  const expectRowFields = (table: RawRow[]): void => {
    const row = singleRow() as unknown as Record<string, unknown>;
    const actual: RawRow[] = table.map((expected) => ({
      Field: expected.Field,
      Value: String(row[expected.Field]),
    }));
    expect(actual).toEqual(table);
  };

  const expectExports = (table: RawRow[]): void => {
    const actual: RawRow[] = singleRow().exports.map((entry) => ({
      Line: String(entry.line),
      Name: entry.name,
      Kind: entry.kind,
    }));
    expect(actual).toEqual(table);
  };

  const givenFixture = (fileName: string, source: string): void => {
    writeFixture(fileName, source);
  };

  const scan = (): void => {
    rows = scanModuleExports(files);
  };

  afterEach(() => {
    if (workDir) fs.rmSync(workDir, { recursive: true, force: true });
    workDir = '';
    files = [];
    rows = [];
  });

  test('a file exporting one class is a single export named after the class', ({ given, when, then, and }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('module exports are scanned', scan);
    then('the module export row is:', expectRowFields);
    and('the exports are:', expectExports);
  });

  test('a file exporting two constants has multiple exports and a kebab-case name', ({ given, when, then, and }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('module exports are scanned', scan);
    then('the module export row is:', expectRowFields);
    and('the exports are:', expectExports);
  });

  test('a class exported together with a type alias is a class among multiple exports', ({ given, when, then, and }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('module exports are scanned', scan);
    then('the module export row is:', expectRowFields);
    and('the exports are:', expectExports);
  });

  test('re-exports, namespace re-exports and default exports are recorded by kind', ({ given, when, then, and }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('module exports are scanned', scan);
    then('the module export row is:', expectRowFields);
    and('the exports are:', expectExports);
  });

  test('index files and files without exports produce no rows', ({ given, and, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    and(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('module exports are scanned', scan);
    then('no module exports are recorded', () => {
      expect(rows).toEqual([]);
    });
  });

  test('occurrence bucket exposes module exports', ({ given, when, then }) => {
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
