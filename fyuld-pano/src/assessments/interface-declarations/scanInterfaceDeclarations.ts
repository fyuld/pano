import * as fs from 'fs'
import * as ts from 'typescript'
import { FileFormat } from '@fyuld/ldm'
import { parseTypeScript } from '../../languages/typescript/index.js'
import { InterfaceDeclaration } from '../../datamodel/index.js'

const FUNCTION_TYPE_KINDS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.FunctionType,
  ts.SyntaxKind.ConstructorType,
])

const COMPOSITE_TYPE_KINDS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.UnionType,
  ts.SyntaxKind.IntersectionType,
])

const SIGNATURE_MEMBER_KINDS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.MethodSignature,
  ts.SyntaxKind.CallSignature,
  ts.SyntaxKind.ConstructSignature,
])

const isExported = (declaration: ts.InterfaceDeclaration): boolean =>
  (ts.getModifiers(declaration) ?? []).some(
    (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
  )

const isFunctionType = (type: ts.TypeNode | undefined): boolean => {
  if (type === undefined) return false
  if (FUNCTION_TYPE_KINDS.has(type.kind)) return true
  if (ts.isParenthesizedTypeNode(type)) return isFunctionType(type.type)
  if (COMPOSITE_TYPE_KINDS.has(type.kind)) {
    return (type as ts.UnionOrIntersectionTypeNode).types.some(isFunctionType)
  }
  return false
}

const isMethod = (member: ts.TypeElement): boolean => {
  if (SIGNATURE_MEMBER_KINDS.has(member.kind)) return true
  if (ts.isPropertySignature(member)) return isFunctionType(member.type)
  if (ts.isIndexSignatureDeclaration(member)) return isFunctionType(member.type)
  return false
}

const parentNameOf = (
  parent: ts.ExpressionWithTypeArguments,
  sourceFile: ts.SourceFile
): string => {
  const expression = parent.expression
  if (ts.isIdentifier(expression)) return expression.text
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text
  return expression.getText(sourceFile)
}

const parentsOf = (
  declaration: ts.InterfaceDeclaration,
  sourceFile: ts.SourceFile
): string[] =>
  (declaration.heritageClauses ?? []).flatMap((clause) =>
    clause.types.map((parent) => parentNameOf(parent, sourceFile))
  )

const scanFile = (file: string): InterfaceDeclaration[] => {
  const source = fs.readFileSync(file, FileFormat.Utf8)
  const sourceFile = parseTypeScript(source, file)
  const lines = source.split('\n')
  const found: InterfaceDeclaration[] = []

  const visit = (node: ts.Node): void => {
    if (ts.isInterfaceDeclaration(node)) {
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1
      const methodCount = node.members.filter(isMethod).length
      const parents = parentsOf(node, sourceFile)
      found.push({
        file,
        line,
        code: (lines[line - 1] ?? '').trim(),
        name: node.name.text,
        exported: isExported(node),
        memberCount: node.members.length,
        methodCount,
        parents,
        hasMethods: methodCount > 0,
        extendsInterface: parents.length > 0,
      })
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
  return found
}

export const scanInterfaceDeclarations = (
  files: string[]
): InterfaceDeclaration[] =>
  files.filter((file) => file.endsWith('.ts')).flatMap(scanFile)
