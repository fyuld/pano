import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defineFeature, loadFeature } from 'jest-cucumber';
import { scanDeclarations } from '../../src/assessments/duplicate-declarations/index.js';
import { collectOccurrences, OccurrenceBucket } from '../../src/collectors/collect-occurrences.js';
import { ScannedRow } from '../../src/datamodel/entities/scanned-row.js';

const feature = loadFeature('specs/features/behaviour-declarations.feature');

type RawRow = Record<string, string>;

defineFeature(feature, (test) => {
  let workDir = '';
  let files: string[] = [];
  let scanned: ScannedRow[] = [];
  let buckets: OccurrenceBucket[] = [];

  const writeFixture = (fileName: string, source: string): void => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-behaviour-declarations-'));
    const file = path.join(workDir, fileName);
    fs.writeFileSync(file, source);
    files = [file];
  };

  const bucketNamed = (key: string): OccurrenceBucket => {
    const bucket = buckets.find((b) => b.key === key);
    expect(bucket).toBeDefined();
    return bucket!;
  };

  afterEach(() => {
    if (workDir) fs.rmSync(workDir, { recursive: true, force: true });
    workDir = '';
  });

  test('functions, classes and function-valued variables are behaviour, data is not', ({ given, when, then }) => {
    given(/^a TypeScript file "(.*)" containing:$/, (fileName: string, source: string) => {
      writeFixture(fileName, source);
    });

    when('declarations are scanned', () => {
      scanned = scanDeclarations(files);
    });

    then('the scanned declarations carry behaviour:', (table: RawRow[]) => {
      const actual: RawRow[] = scanned.map((row) => ({
        Name: String(row.name),
        Kind: String(row.kind),
        IsBehaviour: String(row.isBehaviour),
      }));
      expect(actual).toEqual(table);
    });
  });

  test('occurrence bucket exposes behaviour declarations', ({ given, when, then, and }) => {
    given(/^a TypeScript file "(.*)" containing:$/, (fileName: string, source: string) => {
      writeFixture(fileName, source);
    });

    when('occurrences are collected', () => {
      buckets = collectOccurrences(files, workDir);
    });

    then(/^the "(.*)" bucket contains "(.*)"$/, (key: string, names: string) => {
      const actual = bucketNamed(key).occurrences.map((o) => String(o.name));
      expect(actual).toEqual(names.split(',').map((s) => s.trim()));
    });

    and(/^the "(.*)" bucket is written to "(.*)"$/, (key: string, file: string) => {
      expect(bucketNamed(key).file).toBe(file);
    });
  });
});
