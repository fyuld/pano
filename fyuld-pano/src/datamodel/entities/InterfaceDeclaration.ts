export type InterfaceDeclaration = {
  file: string
  line: number
  code: string
  name: string
  exported: boolean
  memberCount: number
  methodCount: number
  parents: string[]
  hasMethods: boolean
  extendsInterface: boolean
}
