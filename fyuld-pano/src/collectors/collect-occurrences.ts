import * as fs from 'fs'
import * as path from 'path'
import { Occurrence, NotApplicable } from '../datamodel/index.js'
import { FileFormat } from '@fyuld/ldm'
import {
  aggregateErrors,
  aggregateThrows,
} from '../assessments/errors/index.js'
import { collectClassConstructors } from '../assessments/class-constructors/class-constructors.js'
import { parseTypeScript } from '../languages/typescript/index.js'
import { scanIndexFiles } from '../assessments/index-files/index.js'
import { scanStringLiterals } from '../assessments/string-literals/index.js'
import {
  scanDeclarations,
  CLASS_DECLARATION_KIND,
} from '../assessments/duplicate-declarations/index.js'
import { scanConditionalExpressions } from '../assessments/conditional-expressions/index.js'
import { scanFixtureFiles } from '../assessments/fixture-files/index.js'
import {
  scanFallbackExpressions,
  scanDefaultParameters,
} from '../assessments/defaults/index.js'
import { scanModuleExports } from '../assessments/module-exports/index.js'
import { scanInterfaceDeclarations } from '../assessments/interface-declarations/index.js'
import { scanErrorCompositions } from '../assessments/error-compositions/index.js'
import { ScannedRow } from '../datamodel/entities/scanned-row.js'

export type OccurrenceBucket = {
  key: string
  file: string
  occurrences: Occurrence[]
}

const LANGUAGE_BY_EXT: Record<string, string> = {
  '.ts': 'typescript',
  '.tf': 'terraform',
  '.js': 'javascript',
  '.json': 'json',
}

const enrich = (rows: ScannedRow[], repoRoot: string): Occurrence[] =>
  rows.map((row) => {
    const abs = typeof row.file === 'string' ? row.file : undefined
    const rel = abs ? path.relative(repoRoot, abs) : NotApplicable
    const pkg = typeof rel === 'string' ? (rel.split('/')[0] ?? '') : ''
    const language = abs
      ? (LANGUAGE_BY_EXT[path.extname(abs)] ?? 'unknown')
      : 'unknown'
    return {
      ...row,
      file: rel,
      package: pkg,
      language,
      line: row.line ?? NotApplicable,
    }
  })

const TYPE_DECLARATION_KINDS = [
  'type',
  'interface',
  'enum',
  CLASS_DECLARATION_KIND,
]

const DECLARATION_BUCKETS = [
  { key: 'declaredTypes', file: 'declared-types', kind: 'type' },
  { key: 'declaredFunctions', file: 'declared-functions', kind: 'function' },
  { key: 'declaredClasses', file: 'declared-classes', kind: 'class' },
  { key: 'declaredInterfaces', file: 'declared-interfaces', kind: 'interface' },
  { key: 'declaredConstants', file: 'declared-constants', kind: 'constant' },
  { key: 'declaredVariables', file: 'declared-variables', kind: 'variable' },
]

export const collectOccurrences = (
  files: string[],
  repoRoot: string
): OccurrenceBucket[] => {
  const sources = files
    .filter((file) => file.endsWith('.ts'))
    .map((file) => ({
      file,
      ast: parseTypeScript(fs.readFileSync(file, FileFormat.Utf8), file),
    }))
  const declarations = scanDeclarations(files)
  const declarationBuckets = DECLARATION_BUCKETS.map((b) => ({
    key: b.key,
    file: b.file,
    occurrences: enrich(
      declarations.filter((d) => d.kind === b.kind),
      repoRoot
    ),
  }))
  const typeDeclarations = declarations.filter((d) =>
    TYPE_DECLARATION_KINDS.includes(d.kind as string)
  )
  const exportedTypeDeclarations = typeDeclarations.filter(
    (d) => d.exported === true
  )
  const typeDeclarationBuckets = [
    {
      key: 'behaviourDeclarations',
      file: 'behaviour-declarations',
      occurrences: enrich(
        declarations.filter((d) => d.isBehaviour === true),
        repoRoot
      ),
    },
    {
      key: 'typeDeclarations',
      file: 'type-declarations',
      occurrences: enrich(typeDeclarations, repoRoot),
    },
    {
      key: 'exportedTypeDeclarations',
      file: 'exported-type-declarations',
      occurrences: enrich(exportedTypeDeclarations, repoRoot),
    },
    {
      key: 'exportedTypeDeclarationsExceptClasses',
      file: 'exported-type-declarations-except-classes',
      occurrences: enrich(
        exportedTypeDeclarations.filter(
          (d) => d.kind !== CLASS_DECLARATION_KIND
        ),
        repoRoot
      ),
    },
  ]
  return [
    {
      key: 'errorDeclarations',
      file: 'error-declarations',
      occurrences: enrich(aggregateErrors(files), repoRoot),
    },
    {
      key: 'errorThrowStatements',
      file: 'error-throw-statements',
      occurrences: enrich(aggregateThrows(files), repoRoot),
    },
    {
      key: 'classConstructors',
      file: 'class-constructors',
      occurrences: enrich(collectClassConstructors(sources), repoRoot),
    },
    {
      key: 'indexFiles',
      file: 'index-files',
      occurrences: enrich(scanIndexFiles(files), repoRoot),
    },
    {
      key: 'stringLiterals',
      file: 'string-literals',
      occurrences: enrich(scanStringLiterals(files), repoRoot),
    },
    {
      key: 'conditionalExpressions',
      file: 'conditional-expressions',
      occurrences: enrich(scanConditionalExpressions(files), repoRoot),
    },
    {
      key: 'fixtureFiles',
      file: 'fixture-files',
      occurrences: enrich(scanFixtureFiles(files), repoRoot),
    },
    {
      key: 'fallbackExpressions',
      file: 'fallback-expressions',
      occurrences: enrich(scanFallbackExpressions(files), repoRoot),
    },
    {
      key: 'defaultParameters',
      file: 'default-parameters',
      occurrences: enrich(scanDefaultParameters(files), repoRoot),
    },
    {
      key: 'moduleExports',
      file: 'module-exports',
      occurrences: enrich(scanModuleExports(files), repoRoot),
    },
    {
      key: 'interfaceDeclarations',
      file: 'interface-declarations',
      occurrences: enrich(scanInterfaceDeclarations(files), repoRoot),
    },
    {
      key: 'errorCompositions',
      file: 'error-compositions',
      occurrences: enrich(scanErrorCompositions(files), repoRoot),
    },
    ...declarationBuckets,
    ...typeDeclarationBuckets,
  ]
}
