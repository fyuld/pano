import { NotApplicable } from './common.js'

export type ScannedRow = {
  file: string
  line: number | NotApplicable
  [key: string]: unknown
}
