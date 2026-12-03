# File Name As Export Summary

## Preferences

- Points: 10
- Quality Criteria:
  - Readability
  - Auditability
  - AgentIntelligibility

## Description

A file name must tell what the file exports. A file that exports one thing is named exactly after it. A file that exports several things is named like an npm module, in kebab-case. A class or interface is always the only export of its file.

## Purpose

Anyone, human or AI, should get an idea of what is in a file by glancing at its name, without opening it. A directory listing then reads as a summary of the module's exports.

## Implementation

Three rules, checked per file. `index.ts` files are exempt, they are governed by Barrel Files Are Re-Exports Only. Files with no exports are not checked.

1. One export: the file is named exactly after it, same casing. `export class Person` lives in `Person.ts`, `export const convertNumber` in `convertNumber.ts`.
2. Several exports: the file is named like an npm module, kebab-case. `export const addNumber` and `export const divideNumber` live in `math-ops.ts`.
3. A class or interface is the only export of its file, so rule 1 names the file after it. Type aliases, enums, functions and constants may share a file under rule 2.

Consider bad code:

```
// src/person.ts
export type PersonId = string
export class Person {}
```

Replace with one file per class and a kebab-case file for the rest:

```
// src/Person.ts
export class Person {}

// src/person-types.ts
export type PersonId = string
export type PersonName = string
```

### Constraints

- $.moduleExports[?(@.hasClassOrInterface && @.multipleExports)]
- $.moduleExports[?(@.singleExport && @.fileStem != @.firstExport)]
- $.moduleExports[?(@.multipleExports && !@.isKebabCase)]

### Default Agent Recommendation

For each remark, decide which rule the file breaks.

If a class or interface shares the file with other exports, move the class or interface into a file named after it and leave the rest where they are. If a single export does not match the file name, rename the file to the export's name, keeping its casing, and update every import. If a multi-export file is not kebab-case, rename it to a kebab-case name that summarises its exports.

Present user with table that contains following columns:
- Remark id
- Link to file
- Exports (name and kind)
- Recommended action (split, rename to export, or rename to kebab-case)
