export const TERNARY = 'ternary'

export type FallbackOperator = 'nullish' | 'or' | typeof TERNARY

export type FallbackExpression = {
  operator: FallbackOperator
  value: string
  fallback: string
  file: string
  line: number
  code: string
}
