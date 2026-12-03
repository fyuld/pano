import { NotApplicable } from './common.js'
import { Finding } from './finding.js'
import { Principle } from './principle.js'

export type Remark = {
  label?: string
  file: string | NotApplicable
  package: string
  language: string
  line: number | NotApplicable
  [key: string]: unknown
}

export type PrincipleRunner = (
  principle: Principle,
  findings: Finding[]
) => Remark[]
