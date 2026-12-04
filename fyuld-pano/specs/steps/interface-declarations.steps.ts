import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defineFeature, loadFeature } from 'jest-cucumber';
import { scanInterfaceDeclarations } from '../../src/assessments/interface-declarations/index.js';
import { collectOccurrences, OccurrenceBucket } from '../../src/collectors/collect-occurrences.js';
import { InterfaceDeclaration } from '../../src/datamodel/index.js';

const feature = loadFeature('specs/features/interface-declarations.feature');

type RawRow = Record<string, string>;

defineFeature(feature, (test) => {
  let workDir = '';
  let files: string[] = [];
  let rows: InterfaceDeclaration[] = [];
  let buckets: OccurrenceBucket[] = [];

  const writeFixture = (fileName: string, source: string): void => {
    if (!workDir) workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-interface-declarations-'));
    const file = path.join(workDir, fileName);
    fs.writeFileSync(file, source);
    files.push(file);
  };

  const singleRow = (): InterfaceDeclaration => {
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

  const expectRows = (table: RawRow[]): void => {
    const actual: RawRow[] = rows.map((row) => ({
      Name: row.name,
      HasMethods: String(row.hasMethods),
      ExtendsInterface: String(row.extendsInterface),
      Parents: row.parents.join(', '),
    }));
    expect(actual).toEqual(table);
  };

  const givenFixture = (fileName: string, source: string): void => {
    writeFixture(fileName, source);
  };

  const scan = (): void => {
    rows = scanInterfaceDeclarations(files);
  };

  afterEach(() => {
    if (workDir) fs.rmSync(workDir, { recursive: true, force: true });
    workDir = '';
    files = [];
    rows = [];
  });

  test('an interface with only properties has no methods', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('interface declarations are scanned', scan);
    then('the interface declaration row is:', expectRowFields);
  });

  test('method, call and construct signatures and function-typed properties are methods', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('interface declarations are scanned', scan);
    then('the interface declaration row is:', expectRowFields);
  });

  test('an interface that extends other interfaces records its parents', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, givenFixture);
    when('interface declarations are scanned', scan);
    then('the interface declarations are:', expectRows);
  });

  test('occurrence bucket exposes interface declarations', ({ given, when, then }) => {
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
