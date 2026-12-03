import * as fs from 'fs'
import * as path from 'path'
import * as ts from 'typescript'
import { FileFormat } from '@fyuld/ldm'
import { parseTypeScript } from '../../languages/typescript/index.js'
import {
  ExportKind,
  ModuleExport,
  ModuleExports,
  NotApplicable,
} from '../../datamodel/index.js'

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/

const UNNAMED_EXPORT_KINDS = new Set<ExportKind>([
  'namespace-re-export',
  'default',
  'assignment',
])

const DEFAULT_EXPORT_KINDS = new Set<ExportKind>(['default', 'assignment'])

const CLASS_OR_INTERFACE_KINDS = new Set<ExportKind>(['class', 'interface'])

type LineOf = (node: ts.Node) => number

const hasModifier = (statement: ts.Statement, kind: ts.SyntaxKind): boolean =>
  ts.canHaveModifiers(statement) &&
  (ts.getModifiers(statement) ?? []).some((modifier) => modifier.kind === kind)

const identifierText = (name: ts.Node | undefined): string => {
  const isIdentifier = name !== undefined && ts.isIdentifier(name)
  return isIdentifier ? (name as ts.Identifier).text : ''
}

const declarationNameOf = (statement: ts.Statement): string =>
  identifierText((statement as ts.DeclarationStatement).name)

const declarationKindOf = (statement: ts.Statement): ExportKind | undefined => {
  if (ts.isClassDeclaration(statement)) return 'class'
  if (ts.isInterfaceDeclaration(statement)) return 'interface'
  if (ts.isFunctionDeclaration(statement)) return 'function'
  if (ts.isTypeAliasDeclaration(statement)) return 'type'
  if (ts.isEnumDeclaration(statement)) return 'enum'
  return undefined
}

const variableExportsOf = (
  statement: ts.VariableStatement,
  lineOf: LineOf
): ModuleExport[] => {
  const isConst = (statement.declarationList.flags & ts.NodeFlags.Const) !== 0
  const kind: ExportKind = isConst ? 'constant' : 'variable'
  return statement.declarationList.declarations
    .filter((declaration) => ts.isIdentifier(declaration.name))
    .map((declaration) => ({
      name: identifierText(declaration.name),
      kind,
      line: lineOf(declaration),
    }))
}

const reExportsOf = (
  statement: ts.ExportDeclaration,
  lineOf: LineOf
): ModuleExport[] => {
  const line = lineOf(statement)
  const clause = statement.exportClause
  const isNamedExports = clause !== undefined && ts.isNamedExports(clause)
  if (isNamedExports) {
    return (clause as ts.NamedExports).elements.map((element) => ({
      name: element.name.text,
      kind: 're-export',
      line,
    }))
  }
  return [
    {
      name: clause !== undefined ? clause.name.text : '',
      kind: 'namespace-re-export',
      line,
    },
  ]
}

const exportsOf = (statement: ts.Statement, lineOf: LineOf): ModuleExport[] => {
  if (ts.isExportDeclaration(statement)) return reExportsOf(statement, lineOf)
  if (ts.isExportAssignment(statement)) {
    return [
      {
        name: identifierText(statement.expression),
        kind: 'assignment',
        line: lineOf(statement),
      },
    ]
  }
  if (!hasModifier(statement, ts.SyntaxKind.ExportKeyword)) return []
  if (hasModifier(statement, ts.SyntaxKind.DefaultKeyword)) {
    return [
      {
        name: declarationNameOf(statement),
        kind: 'default',
        line: lineOf(statement),
      },
    ]
  }
  if (ts.isVariableStatement(statement)) {
    return variableExportsOf(statement, lineOf)
  }
  const kind = declarationKindOf(statement)
  if (kind === undefined) return []
  return [{ name: declarationNameOf(statement), kind, line: lineOf(statement) }]
}

const toRow = (file: string, exports: ModuleExport[]): ModuleExports => {
  const named = exports.filter((entry) => !UNNAMED_EXPORT_KINDS.has(entry.kind))
  const fileStem = path.basename(file, path.extname(file))
  return {
    file,
    line: NotApplicable,
    fileStem,
    exports,
    exportCount: named.length,
    firstExport: named.length > 0 ? named[0].name : '',
    singleExport: named.length === 1,
    multipleExports: named.length > 1,
    hasClassOrInterface: named.some((entry) =>
      CLASS_OR_INTERFACE_KINDS.has(entry.kind)
    ),
    hasDefaultExport: exports.some((entry) =>
      DEFAULT_EXPORT_KINDS.has(entry.kind)
    ),
    isKebabCase: KEBAB_CASE.test(fileStem),
    isPascalCase: PASCAL_CASE.test(fileStem),
  }
}

export const scanModuleExports = (files: string[]): ModuleExports[] => {
  const rows: ModuleExports[] = []

  for (const file of files) {
    if (!file.endsWith('.ts')) continue
    if (path.basename(file) === 'index.ts') continue
    const source = fs.readFileSync(file, FileFormat.Utf8)
    const sourceFile = parseTypeScript(source, file)

    const lineOf: LineOf = (node) =>
      sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line +
      1

    const exports = sourceFile.statements.flatMap((statement) =>
      exportsOf(statement, lineOf)
    )
    if (exports.length === 0) continue
    rows.push(toRow(file, exports))
  }

  return rows
}
