import * as fs from 'fs'
import * as ts from 'typescript'
import { FileFormat } from '@fyuld/ldm'
import { ScannedRow } from '../../datamodel/entities/scanned-row.js'
import { parseTypeScript } from '../../languages/typescript/index.js'
import { parseTerraformDeclarations } from '../../languages/terraform/index.js'

type DeclarationKind =
  'constant' | 'variable' | 'function' | 'class' | 'type' | 'interface' | 'enum'

export const CLASS_DECLARATION_KIND: DeclarationKind = 'class'

const PASCAL_CASE = /^([A-Z][a-z0-9]+)+$/

const BEHAVIOUR_INITIALIZER_KINDS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.ArrowFunction,
  ts.SyntaxKind.FunctionExpression,
  ts.SyntaxKind.ClassExpression,
])

const isBehaviourInitializer = (
  initializer: ts.Expression | undefined
): boolean =>
  initializer !== undefined && BEHAVIOUR_INITIALIZER_KINDS.has(initializer.kind)

const lineOf = (node: ts.Node, sourceFile: ts.SourceFile): number =>
  sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1

const codeAt = (line: number, lines: string[]): string =>
  (lines[line - 1] ?? '').trim()

const isAnonymousDeclaration = (
  declaration: ts.FunctionDeclaration | ts.ClassDeclaration
): boolean => declaration.name === undefined

const isExported = (statement: ts.Statement): boolean =>
  ts.canHaveModifiers(statement) &&
  (ts.getModifiers(statement) ?? []).some(
    (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
  )

export const scanDeclarations = (files: string[]): ScannedRow[] => {
  const occurrences: ScannedRow[] = []

  for (const file of files) {
    const source = fs.readFileSync(file, FileFormat.Utf8)

    if (file.endsWith('.tf')) {
      for (const decl of parseTerraformDeclarations(source)) {
        occurrences.push({
          name: decl.name,
          kind: decl.kind,
          isPascalCase: PASCAL_CASE.test(decl.name),
          isBehaviour: false,
          file,
          line: decl.line,
          code: decl.code,
        })
      }
      continue
    }

    const sourceFile = parseTypeScript(source, file)
    const lines = source.split('\n')

    for (const declaration of sourceFile.statements) {
      const exported = isExported(declaration)
      const push = (
        name: string,
        kind: DeclarationKind,
        node: ts.Node,
        isBehaviour: boolean
      ): void => {
        const line = lineOf(node, sourceFile)
        occurrences.push({
          name,
          kind,
          exported,
          isPascalCase: PASCAL_CASE.test(name),
          isBehaviour,
          file,
          line,
          code: codeAt(line, lines),
        })
      }

      const isNamedFunctionDeclaration =
        ts.isFunctionDeclaration(declaration) &&
        !isAnonymousDeclaration(declaration)
      const isNamedClassDeclaration =
        ts.isClassDeclaration(declaration) &&
        !isAnonymousDeclaration(declaration)
      if (ts.isVariableStatement(declaration)) {
        const isConst =
          (declaration.declarationList.flags & ts.NodeFlags.Const) !== 0
        for (const decl of declaration.declarationList.declarations) {
          if (ts.isIdentifier(decl.name)) {
            push(
              decl.name.text,
              isConst ? 'constant' : 'variable',
              decl,
              isBehaviourInitializer(decl.initializer)
            )
          }
        }
      } else if (isNamedFunctionDeclaration) {
        push(declaration.name!.text, 'function', declaration, true)
      } else if (isNamedClassDeclaration) {
        push(declaration.name!.text, CLASS_DECLARATION_KIND, declaration, true)
      } else if (ts.isTypeAliasDeclaration(declaration)) {
        push(declaration.name.text, 'type', declaration, false)
      } else if (ts.isInterfaceDeclaration(declaration)) {
        push(declaration.name.text, 'interface', declaration, false)
      } else if (ts.isEnumDeclaration(declaration)) {
        push(declaration.name.text, 'enum', declaration, false)
      }
    }
  }

  return occurrences
}
