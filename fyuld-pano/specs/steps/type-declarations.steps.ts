import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defineFeature, loadFeature } from 'jest-cucumber';
import { toPascalCasedTable } from '@fyuld/jest-cucumber-utils';
import { scanDeclarations } from '../../src/assessments/duplicate-declarations/index.js';
import { collectOccurrences, OccurrenceBucket } from '../../src/collectors/collect-occurrences.js';
import { ScannedRow } from '../../src/datamodel/entities/scanned-row.js';

const feature = loadFeature('specs/features/type-declarations.feature');

defineFeature(feature, (test) => {
  let workDir = '';
  let files: string[] = [];
  let scanned: ScannedRow[] = [];
  let buckets: OccurrenceBucket[] = [];

  const writeFixture = (fileName: string, source: string): void => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-type-declarations-'));
    const file = path.join(workDir, fileName);
    fs.writeFileSync(file, source);
    files = [file];
  };

  const bucketNamed = (key: string): OccurrenceBucket => {
    const bucket = buckets.find((b) => b.key === key);
    expect(bucket).toBeDefined();
    return bucket!;
  };

  const namesIn = (bucket: OccurrenceBucket): string[] =>
    bucket.occurrences.map((o) => String(o.name));

  const splitNames = (csv: string): string[] => csv.split(',').map((s) => s.trim());

  afterEach(() => {
    if (workDir) fs.rmSync(workDir, { recursive: true, force: true });
    workDir = '';
  });

  test('scanner records type aliases, interfaces, enums and classes with their export status', ({
    given,
    when,
    then,
  }) => {
    given(/^a TypeScript file "(.*)" containing:$/, (fileName: string, source: string) => {
      writeFixture(fileName, source);
    });

    when('declarations are scanned', () => {
      scanned = scanDeclarations(files);
    });

    then('the scanned declarations are:', (table: Array<Record<string, string>>) => {
      const expected = toPascalCasedTable(table);
      const actual = scanned.map((row) => ({
        name: row.name,
        kind: row.kind,
        exported: row.exported,
      }));
      expect(actual).toEqual(expected);
    });
  });

  test('scanner records whether a declaration name is strict PascalCase', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, (fileName: string, source: string) => {
      writeFixture(fileName, source);
    });

    when('declarations are scanned', () => {
      scanned = scanDeclarations(files);
    });

    then('the scanned declaration names are:', (table: Array<Record<string, string>>) => {
      const actual = scanned.map((row) => ({
        Name: String(row.name),
        IsPascalCase: String(row.isPascalCase),
      }));
      expect(actual).toEqual(table);
    });
  });

  test('occurrence buckets separate all type declarations, the exported ones, and the exported ones without classes', ({
    given,
    when,
    then,
    and,
  }) => {
    const expectNames = (key: string, names: string) => {
      expect(namesIn(bucketNamed(key))).toEqual(splitNames(names));
    };
    const expectFile = (key: string, file: string) => {
      expect(bucketNamed(key).file).toBe(file);
    };
    const containsRe = /^the "(.*)" bucket contains "(.*)"$/;
    const writtenToRe = /^the "(.*)" bucket is written to "(.*)"$/;

    given(/^a TypeScript file "(.*)" containing:$/, (fileName: string, source: string) => {
      writeFixture(fileName, source);
    });

    when('occurrences are collected', () => {
      buckets = collectOccurrences(files, workDir);
    });

    // jest-cucumber needs one handler per feature step line.
    then(containsRe, expectNames);
    and(containsRe, expectNames);
    and(containsRe, expectNames);
    and(writtenToRe, expectFile);
    and(writtenToRe, expectFile);
    and(writtenToRe, expectFile);
  });
});
