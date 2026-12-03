import { Remark } from '../datamodel/index.js'
import { PrincipleVerdict } from './run-principles.js'

export const remarksOf = (verdicts: PrincipleVerdict[]): Remark[] =>
  verdicts.flatMap((verdict) =>
    verdict.violations.map((row) => ({
      remarkId: row.remarkId,
      principle: verdict.principle.name,
      points: verdict.principle.preferences.points,
      ...row,
    }))
  )
