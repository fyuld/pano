import { NotApplicable } from './common.js'
import { Occurrence } from './occurrence.js'

export type Finding = {
  file: string | NotApplicable
  package: string
  language: string
  line: number | NotApplicable
  [key: string]: unknown
}

export type BehaviorScanner = (occurrences: Occurrence[]) => Finding[]
