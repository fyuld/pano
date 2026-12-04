import * as fs from 'fs'
import * as ts from 'typescript'
import { FileFormat } from '@fyuld/ldm'
import { parseTypeScript } from '../../languages/typescript/index.js'
import {
  ErrorComposition,
  ErrorCompositionKind,
  ERROR_NAME_SUFFIXES,
} from '../../datamodel/index.js'

type Composition = Omit<ErrorComposition, 'errorMembers' | 'composesErrors'>

type CompositionsByName = Map<string, Composition[]>

type Declaration =
  ts.ClassDeclaration | ts.InterfaceDeclaration | ts.TypeAliasDeclaration

const COMPOSITE_TYPE_KINDS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.UnionType,
  ts.SyntaxKind.IntersectionType,
])

const isNamedError = (name: string): boolean =>
  ERROR_NAME_SUFFIXES.some((suffix) => name.endsWith(suffix))

const isExported = (declaration: Declaration): boolean =>
  (ts.getModifiers(declaration) ?? []).some(
    (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
  )

const entityNameText = (name: ts.EntityName): string =>
  ts.isIdentifier(name) ? name.text : name.right.text

const heritageNameOf = (
  parent: ts.ExpressionWithTypeArguments,
  sourceFile: ts.SourceFile
): string => {
  const expression = parent.expression
  if (ts.isIdentifier(expression)) return expression.text
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text
  return expression.getText(sourceFile)
}

const extendedNamesOf = (
  declaration: ts.ClassDeclaration | ts.InterfaceDeclaration,
  sourceFile: ts.SourceFile
): string[] =>
  (declaration.heritageClauses ?? [])
    .filter((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)
    .flatMap((clause) =>
      clause.types.map((parent) => heritageNameOf(parent, sourceFile))
    )

const typeMembersOf = (
  type: ts.TypeNode,
  sourceFile: ts.SourceFile
): string[] => {
  if (ts.isParenthesizedTypeNode(type))
    return typeMembersOf(type.type, sourceFile)
  if (COMPOSITE_TYPE_KINDS.has(type.kind)) {
    return (type as ts.UnionOrIntersectionTypeNode).types.flatMap((member) =>
      typeMembersOf(member, sourceFile)
    )
  }
  if (ts.isTypeReferenceNode(type)) return [entityNameText(type.typeName)]
  return [type.getText(sourceFile)]
}

const kindOf = (declaration: Declaration): ErrorCompositionKind => {
  if (ts.isClassDeclaration(declaration)) return 'class'
  if (ts.isInterfaceDeclaration(declaration)) return 'interface'
  return 'type'
}

const membersOf = (
  declaration: Declaration,
  sourceFile: ts.SourceFile
): string[] =>
  ts.isTypeAliasDeclaration(declaration)
    ? typeMembersOf(declaration.type, sourceFile)
    : extendedNamesOf(declaration, sourceFile)

const isDeclaration = (node: ts.Node): node is Declaration =>
  ts.isClassDeclaration(node) ||
  ts.isInterfaceDeclaration(node) ||
  ts.isTypeAliasDeclaration(node)

const scanFile = (file: string): Composition[] => {
  const source = fs.readFileSync(file, FileFormat.Utf8)
  const sourceFile = parseTypeScript(source, file)
  const lines = source.split('\n')
  const found: Composition[] = []

  const visit = (node: ts.Node): void => {
    const isNamedDeclaration = isDeclaration(node) && node.name !== undefined
    if (isNamedDeclaration) {
      const declaration = node as Declaration
      const name = declaration.name!.text
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1
      found.push({
        file,
        line,
        code: (lines[line - 1] ?? '').trim(),
        name,
        kind: kindOf(declaration),
        exported: isExported(declaration),
        members: membersOf(declaration, sourceFile),
        isNamedError: isNamedError(name),
      })
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
  return found
}

const groupByName = (scanned: Composition[]): CompositionsByName => {
  const byName: CompositionsByName = new Map()
  for (const composition of scanned) {
    byName.set(composition.name, [
      ...(byName.get(composition.name) ?? []),
      composition,
    ])
  }
  return byName
}

const isErrorMember = (
  name: string,
  byName: CompositionsByName,
  visited: Set<string>
): boolean => {
  if (isNamedError(name)) return true
  if (visited.has(name)) return false
  visited.add(name)
  return (byName.get(name) ?? []).some((candidate) =>
    composesErrors(candidate, byName, visited)
  )
}

const composesErrors = (
  composition: Composition,
  byName: CompositionsByName,
  visited: Set<string>
): boolean =>
  composition.members.length > 0 &&
  composition.members.every((member) => isErrorMember(member, byName, visited))

const toRow = (
  composition: Composition,
  byName: CompositionsByName
): ErrorComposition => ({
  ...composition,
  errorMembers: composition.members.filter((member) =>
    isErrorMember(member, byName, new Set())
  ),
  composesErrors: composesErrors(composition, byName, new Set()),
})

export const scanErrorCompositions = (files: string[]): ErrorComposition[] => {
  const scanned = files.filter((file) => file.endsWith('.ts')).flatMap(scanFile)
  const byName = groupByName(scanned)
  return scanned.map((composition) => toRow(composition, byName))
}
