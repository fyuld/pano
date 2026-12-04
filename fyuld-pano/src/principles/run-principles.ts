import { evaluateConstraint } from './evaluate-constraint.js'
import { Principle } from '../datamodel/index.js'
import { ViolationRow } from './violation-to-be-renamed-to-remark.js'

export type PrincipleVerdict = {
  principle: Principle
  violations: ViolationRow[]
  errors: string[]
  mdFile?: string
}

const BUCKET_OF_CONSTRAINT = /^\$\.([A-Za-z_][A-Za-z0-9_]*)/
const FIELDS_OF_CONSTRAINT = /@\.([A-Za-z_][A-Za-z0-9_]*)/g

const bucketOf = (constraint: string): string | undefined =>
  BUCKET_OF_CONSTRAINT.exec(constraint)?.[1]

const fieldsOf = (constraint: string): string[] => [
  ...new Set(
    [...constraint.matchAll(FIELDS_OF_CONSTRAINT)].map((match) => match[1])
  ),
]

const rowsOf = (
  doc: Record<string, unknown>,
  bucket: string | undefined
): Record<string, unknown>[] => {
  const rows = bucket !== undefined ? doc[bucket] : undefined
  return Array.isArray(rows) ? (rows as Record<string, unknown>[]) : []
}

const missingFieldErrors = (
  constraint: string,
  doc: Record<string, unknown>
): string[] => {
  const bucket = bucketOf(constraint)
  const rows = rowsOf(doc, bucket)
  if (rows.length === 0) return []
  return fieldsOf(constraint)
    .filter((field) => !rows.some((row) => field in row))
    .map(
      (field) =>
        `Constraint ${constraint} refers to field ${field}, which no row of ${bucket} has`
    )
}

export const runPrinciples = (
  principles: Principle[],
  doc: Record<string, unknown>
): PrincipleVerdict[] => {
  const verdicts: PrincipleVerdict[] = []
  for (const principle of principles) {
    const violations: ViolationRow[] = []
    const errors: string[] = []
    for (const constraint of principle.constraints) {
      const constraintErrors = missingFieldErrors(constraint, doc)
      if (constraintErrors.length > 0) {
        errors.push(...constraintErrors)
        continue
      }
      for (const node of evaluateConstraint(doc, constraint)) {
        violations.push(node as ViolationRow)
      }
    }
    verdicts.push({
      principle,
      violations,
      errors,
    })
  }
  return verdicts
}
