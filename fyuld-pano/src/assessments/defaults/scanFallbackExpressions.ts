import * as fs from 'fs'
import * as ts from 'typescript'
import { FileFormat } from '@fyuld/ldm'
import { parseTypeScript } from '../../languages/typescript/index.js'
import {
  FallbackExpression,
  FallbackOperator,
  TERNARY,
} from '../../datamodel/index.js'

const NULLISH_TEXTS = new Set(['undefined', 'null', 'void 0'])

const LOGICAL_OPERATORS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
])

const EQUALITY_OPERATORS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsToken,
])

const INEQUALITY_OPERATORS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
])

type PresentBranch = 'whenTrue' | 'whenFalse'

type TestedValue = { value: ts.Expression; presentBranch: PresentBranch }

const unwrap = (node: ts.Expression): ts.Expression =>
  ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node

const isLogicalNot = (node: ts.Expression): node is ts.PrefixUnaryExpression =>
  ts.isPrefixUnaryExpression(node) &&
  node.operator === ts.SyntaxKind.ExclamationToken

const isLogicalBinary = (node: ts.Node): node is ts.BinaryExpression =>
  ts.isBinaryExpression(node) && LOGICAL_OPERATORS.has(node.operatorToken.kind)

const isConditionSlot = (node: ts.Expression): boolean => {
  const parent = node.parent
  const isLoopOrIfCondition =
    (ts.isIfStatement(parent) ||
      ts.isWhileStatement(parent) ||
      ts.isDoStatement(parent)) &&
    parent.expression === node
  const isForCondition = ts.isForStatement(parent) && parent.condition === node
  const isTernaryCondition =
    ts.isConditionalExpression(parent) && parent.condition === node
  const isInsideLogic =
    isLogicalNot(parent as ts.Expression) || isLogicalBinary(parent)
  if (ts.isParenthesizedExpression(parent)) return isConditionSlot(parent)
  return (
    isLoopOrIfCondition || isForCondition || isTernaryCondition || isInsideLogic
  )
}

const testedValueOf = (
  condition: ts.Expression,
  sourceFile: ts.SourceFile
): TestedValue | undefined => {
  const node = unwrap(condition)
  if (isLogicalNot(node)) {
    return { value: node.operand, presentBranch: 'whenFalse' }
  }
  if (ts.isBinaryExpression(node)) {
    const operator = node.operatorToken.kind
    const isEquality = EQUALITY_OPERATORS.has(operator)
    const isInequality = INEQUALITY_OPERATORS.has(operator)
    const isNullishComparison = isEquality || isInequality
    if (!isNullishComparison) return undefined
    const leftIsNullish = NULLISH_TEXTS.has(node.left.getText(sourceFile))
    const rightIsNullish = NULLISH_TEXTS.has(node.right.getText(sourceFile))
    if (leftIsNullish === rightIsNullish) return undefined
    return {
      value: leftIsNullish ? node.right : node.left,
      presentBranch: isEquality ? 'whenFalse' : 'whenTrue',
    }
  }
  return { value: node, presentBranch: 'whenTrue' }
}

const ternaryFallbackOf = (
  node: ts.ConditionalExpression,
  sourceFile: ts.SourceFile
): { value: ts.Expression; fallback: ts.Expression } | undefined => {
  const tested = testedValueOf(node.condition, sourceFile)
  if (!tested) return undefined
  const present = node[tested.presentBranch]
  const absent =
    tested.presentBranch === 'whenTrue' ? node.whenFalse : node.whenTrue
  const isSameValue =
    unwrap(present).getText(sourceFile) === tested.value.getText(sourceFile)
  return isSameValue ? { value: tested.value, fallback: absent } : undefined
}

const binaryOperatorOf = (
  node: ts.BinaryExpression
): FallbackOperator | undefined => {
  if (node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
    return 'nullish'
  }
  if (node.operatorToken.kind === ts.SyntaxKind.BarBarToken) return 'or'
  return undefined
}

export const scanFallbackExpressions = (
  files: string[]
): FallbackExpression[] => {
  const occurrences: FallbackExpression[] = []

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
      operator: FallbackOperator,
      node: ts.Node,
      value: ts.Expression,
      fallback: ts.Expression
    ): void => {
      const line = lineOf(node)
      occurrences.push({
        operator,
        value: value.getText(sourceFile),
        fallback: fallback.getText(sourceFile),
        file,
        line,
        code: codeAt(line),
      })
    }

    const visit = (node: ts.Node): void => {
      if (ts.isBinaryExpression(node)) {
        const operator = binaryOperatorOf(node)
        const isValueFallback = operator !== undefined && !isConditionSlot(node)
        if (isValueFallback) {
          push(operator as FallbackOperator, node, node.left, node.right)
        }
      } else if (ts.isConditionalExpression(node)) {
        const found = ternaryFallbackOf(node, sourceFile)
        if (found) push(TERNARY, node, found.value, found.fallback)
      }
      ts.forEachChild(node, visit)
    }

    visit(sourceFile)
  }

  return occurrences
}
