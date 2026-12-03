Feature: Module exports are collected per file
  As a pano principle author
  I want every exported name of a file collected into one row per file
  So that a principle can check that a file is named after what it exports

  Scenario: a file exporting one class is a single export named after the class
    Given a TypeScript file "Person.ts" containing:
      """
      export class Person {}
      """
    When module exports are scanned
    Then the module export row is:
      | Field               | Value  |
      | fileStem            | Person |
      | exportCount         | 1      |
      | firstExport         | Person |
      | singleExport        | true   |
      | multipleExports     | false  |
      | hasClassOrInterface | true   |
      | hasDefaultExport    | false  |
      | isKebabCase         | false  |
      | isPascalCase        | true   |
    And the exports are:
      | Line | Name   | Kind  |
      | 1    | Person | class |

  Scenario: a file exporting two constants has multiple exports and a kebab-case name
    Given a TypeScript file "math-ops.ts" containing:
      """
      export const addNumber = (a: number, b: number) => a + b
      export const divideNumber = (a: number, b: number) => a / b
      """
    When module exports are scanned
    Then the module export row is:
      | Field               | Value     |
      | fileStem            | math-ops  |
      | exportCount         | 2         |
      | firstExport         | addNumber |
      | singleExport        | false     |
      | multipleExports     | true      |
      | hasClassOrInterface | false     |
      | isKebabCase         | true      |
      | isPascalCase        | false     |
    And the exports are:
      | Line | Name         | Kind     |
      | 1    | addNumber    | constant |
      | 2    | divideNumber | constant |

  Scenario: a class exported together with a type alias is a class among multiple exports
    Given a TypeScript file "Person.ts" containing:
      """
      export type PersonId = string
      export class Person {}
      """
    When module exports are scanned
    Then the module export row is:
      | Field               | Value    |
      | exportCount         | 2        |
      | firstExport         | PersonId |
      | multipleExports     | true     |
      | hasClassOrInterface | true     |
    And the exports are:
      | Line | Name     | Kind  |
      | 1    | PersonId | type  |
      | 2    | Person   | class |

  Scenario: re-exports, namespace re-exports and default exports are recorded by kind
    Given a TypeScript file "shapes.ts" containing:
      """
      export { a, b } from './ab'
      export * from './c'
      export default class X {}
      export = X
      """
    When module exports are scanned
    Then the module export row is:
      | Field            | Value |
      | exportCount      | 2     |
      | firstExport      | a     |
      | hasDefaultExport | true  |
    And the exports are:
      | Line | Name | Kind                |
      | 1    | a    | re-export           |
      | 1    | b    | re-export           |
      | 2    |      | namespace-re-export |
      | 3    | X    | default             |
      | 4    | X    | assignment          |

  Scenario: index files and files without exports produce no rows
    Given a TypeScript file "index.ts" containing:
      """
      export * from './Person'
      """
    And a TypeScript file "helpers.ts" containing:
      """
      const helper = () => 1
      """
    When module exports are scanned
    Then no module exports are recorded

  Scenario: occurrence bucket exposes module exports
    Given a TypeScript file "Person.ts" containing:
      """
      export class Person {}
      """
    When occurrences are collected
    Then the "moduleExports" bucket has 1 occurrence written to "module-exports"
