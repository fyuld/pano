import { Finding } from '../datamodel/index.js'

export const renderJson = (rows: Finding[]): string =>
  JSON.stringify(rows, null, 2) + '\n'
