import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defineFeature, loadFeature } from 'jest-cucumber';
import { scanFallbackExpressions, scanDefaultParameters } from '../../src/assessments/defaults/index.js';
import { collectOccurrences, OccurrenceBucket } from '../../src/collectors/collect-occurrences.js';
import { FallbackExpression, DefaultParameterDeclaration } from '../../src/datamodel/index.js';

const feature = loadFeature('specs/features/defaults.feature');

type RawRow = Record<string, string>;

defineFeature(feature, (test) => {
  let workDir = '';
  let files: string[] = [];
  let fallbacks: FallbackExpression[] = [];
  let defaults: DefaultParameterDeclaration[] = [];
  let buckets: OccurrenceBucket[] = [];

  const writeFixture = (fileName: string, source: string): void => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-defaults-'));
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

  test('fallback expressions are collected with the value they guard and the default they supply', ({
    given,
    when,
    then,
  }) => {
    given(/^a TypeScript file "(.*)" containing:$/, (fileName: string, source: string) => {
      writeFixture(fileName, source);
    });

    when('fallback expressions are scanned', () => {
      fallbacks = scanFallbackExpressions(files);
    });

    then('the fallback expressions are:', (table: RawRow[]) => {
      const actual: RawRow[] = fallbacks.map((row) => ({
        Line: String(row.line),
        Operator: row.operator,
        Value: row.value,
        Fallback: row.fallback,
      }));
      expect(actual).toEqual(table);
    });
  });

  test('default parameters are collected with their function, parameter and default', ({
    given,
    when,
    then,
  }) => {
    given(/^a TypeScript file "(.*)" containing:$/, (fileName: string, source: string) => {
      writeFixture(fileName, source);
    });

    when('default parameters are scanned', () => {
      defaults = scanDefaultParameters(files);
    });

    then('the default parameters are:', (table: RawRow[]) => {
      const actual: RawRow[] = defaults.map((row) => ({
        Line: String(row.line),
        Function: row.function,
        Parameter: row.parameter,
        Default: row.default,
      }));
      expect(actual).toEqual(table);
    });
  });

  test('occurrence buckets expose fallbacks and default parameters', ({ given, when, then, and }) => {
    const expectBucket = (key: string, count: string, file: string) => {
      const bucket = bucketNamed(key);
      expect(bucket.occurrences.length).toBe(Number(count));
      expect(bucket.file).toBe(file);
    };
    const bucketRe = /^the "(.*)" bucket has (\d+) occurrences? written to "(.*)"$/;

    given(/^a TypeScript file "(.*)" containing:$/, (fileName: string, source: string) => {
      writeFixture(fileName, source);
    });

    when('occurrences are collected', () => {
      buckets = collectOccurrences(files, workDir);
    });

    then(bucketRe, expectBucket);
    and(bucketRe, expectBucket);
  });
});
