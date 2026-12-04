export type ErrorCompositionKind = 'class' | 'interface' | 'type'

export const ERROR_NAME_SUFFIXES = ['Error', 'Exception']

export type ErrorComposition = {
  file: string
  line: number
  code: string
  name: string
  kind: ErrorCompositionKind
  exported: boolean
  members: string[]
  errorMembers: string[]
  composesErrors: boolean
  isNamedError: boolean
}
