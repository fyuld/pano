import * as fs from 'fs'
import * as ts from 'typescript'
import { FileFormat } from '@fyuld/ldm'
import { parseTypeScript } from '../../languages/typescript/index.js'
import { DefaultParameterDeclaration } from '../../datamodel/index.js'

const ANONYMOUS_FUNCTION = 'anonymous'
const CONSTRUCTOR_NAME = 'constructor'

const ownerNameOf = (fn: ts.SignatureDeclaration): string | undefined => {
  const parent = fn.parent
  const isNamedClass =
    parent !== undefined &&
    (ts.isClassDeclaration(parent) || ts.isClassExpression(parent)) &&
    parent.name !== undefined
  return isNamedClass ? parent.name!.text : undefined
}

const qualify = (owner: string | undefined, name: string): string =>
  owner ? `${owner}.${name}` : name

const functionNameOf = (fn: ts.SignatureDeclaration): string => {
  const owner = ownerNameOf(fn)
  if (ts.isConstructorDeclaration(fn)) return qualify(owner, CONSTRUCTOR_NAME)
  const hasIdentifierName = fn.name !== undefined && ts.isIdentifier(fn.name)
  if (hasIdentifierName) {
    return qualify(owner, (fn.name as ts.Identifier).text)
  }
  const parent = fn.parent
  const isAssignedToName =
    parent !== undefined &&
    (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent)) &&
    ts.isIdentifier(parent.name)
  if (isAssignedToName) return (parent.name as ts.Identifier).text
  return ANONYMOUS_FUNCTION
}

export const scanDefaultParameters = (
  files: string[]
): DefaultParameterDeclaration[] => {
  const occurrences: DefaultParameterDeclaration[] = []

  for (const file of files) {
    if (!file.endsWith('.ts')) continue
    const source = fs.readFileSync(file, FileFormat.Utf8)
    const sourceFile = parseTypeScript(source, file)
    const lines = source.split('\n')

    const lineOf = (node: ts.Node): number =>
      sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line +
      1

    const codeAt = (line: number): string => (lines[line - 1] ?? '').trim()

    const push = (
      functionName: string,
      node: ts.Node,
      name: ts.BindingName | ts.PropertyName,
      initializer: ts.Expression
    ): void => {
      const line = lineOf(node)
      occurrences.push({
        function: functionName,
        parameter: ts.isIdentifier(name) ? name.text : name.getText(sourceFile),
        default: initializer.getText(sourceFile),
        file,
        line,
        code: codeAt(line),
      })
    }

    const visitBinding = (name: ts.BindingName, functionName: string): void => {
      if (ts.isIdentifier(name)) return
      for (const element of name.elements) {
        if (ts.isOmittedExpression(element)) continue
        if (element.initializer) {
          push(functionName, element, element.name, element.initializer)
        }
        visitBinding(element.name, functionName)
      }
    }

    const visit = (node: ts.Node): void => {
      if (ts.isFunctionLike(node)) {
        const functionName = functionNameOf(node)
        for (const parameter of node.parameters) {
          if (parameter.initializer) {
            push(functionName, parameter, parameter.name, parameter.initializer)
          }
          visitBinding(parameter.name, functionName)
        }
      }
      ts.forEachChild(node, visit)
    }

    visit(sourceFile)
  }

  return occurrences
}
