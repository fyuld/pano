import { NotApplicable } from './common.js'

export type ExportKind =
  | 'class'
  | 'interface'
  | 'function'
  | 'constant'
  | 'variable'
  | 'type'
  | 'enum'
  | 're-export'
  | 'namespace-re-export'
  | 'default'
  | 'assignment'

export type ModuleExport = {
  name: string
  kind: ExportKind
  line: number
}

export type ModuleExports = {
  file: string
  line: NotApplicable
  fileStem: string
  exports: ModuleExport[]
  exportCount: number
  firstExport: string
  singleExport: boolean
  multipleExports: boolean
  hasClassOrInterface: boolean
  hasDefaultExport: boolean
  isKebabCase: boolean
  isPascalCase: boolean
}
