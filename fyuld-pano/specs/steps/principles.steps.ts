import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defineFeature, loadFeature } from 'jest-cucumber';
import { loadPrinciples, LoadedPrinciple } from '../../src/principles/load-principles.js';

const feature = loadFeature('specs/features/principles.feature');

const samplePrinciple = (points: number): string => `# Sample Rule

## Preferences

- Points: ${points}

## Purpose

Exists only to be loaded by a spec.

## Implementation

Nothing to implement.

### Constraints

- $.nothing[*]
`;

defineFeature(feature, (test) => {
  let principlesDir = '';
  let loaded: LoadedPrinciple[] = [];

  afterEach(() => {
    if (principlesDir) fs.rmSync(principlesDir, { recursive: true, force: true });
    principlesDir = '';
  });

  test('principles are compiled straight from their markdown files', ({ given, when, then, and }) => {
    given(
      /^a principles directory containing "(.*)" with (\d+) points$/,
      (fileName: string, points: string) => {
        principlesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-principles-'));
        fs.writeFileSync(path.join(principlesDir, fileName), samplePrinciple(Number(points)));
      },
    );

    when('the principles are loaded', () => {
      loaded = loadPrinciples(principlesDir);
    });

    then(/^(\d+) principles? (?:is|are) loaded$/, (count: string) => {
      expect(loaded.length).toBe(Number(count));
    });

    and(/^the loaded principle is named "(.*)"$/, (name: string) => {
      expect(loaded[0]?.principle.name).toBe(name);
    });

    and(/^the loaded principle has (\d+) points$/, (points: string) => {
      expect(loaded[0]?.principle.preferences.points).toBe(Number(points));
    });

    and(/^the loaded principle's mdFile ends with "(.*)"$/, (suffix: string) => {
      expect(loaded[0]?.mdFile.endsWith(suffix)).toBe(true);
    });
  });

  test('loading principles writes nothing to disk', ({ given, when, then }) => {
    given(
      /^a principles directory containing "(.*)" with (\d+) points$/,
      (fileName: string, points: string) => {
        principlesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-principles-'));
        fs.writeFileSync(path.join(principlesDir, fileName), samplePrinciple(Number(points)));
      },
    );

    when('the principles are loaded', () => {
      loaded = loadPrinciples(principlesDir);
    });

    then(/^the principles directory still contains only "(.*)"$/, (fileName: string) => {
      expect(fs.readdirSync(principlesDir)).toEqual([fileName]);
    });
  });
});
