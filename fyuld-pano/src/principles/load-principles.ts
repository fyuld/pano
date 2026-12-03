import * as fs from 'fs'
import * as path from 'path'
import { FileFormat } from '@fyuld/ldm'
import { compilePrinciple } from '../cli/compilePrinciple.js'
import { Principle, FileExtension } from '../datamodel/index.js'

export type LoadedPrinciple = {
  principle: Principle
  mdFile: string
}

export const loadPrinciples = (principlesDir: string): LoadedPrinciple[] =>
  fs
    .readdirSync(principlesDir)
    .filter((file) => file.endsWith(FileExtension.Md))
    .map((file) => {
      const mdFile = path.join(principlesDir, file)
      return {
        principle: compilePrinciple(fs.readFileSync(mdFile, FileFormat.Utf8)),
        mdFile,
      }
    })
