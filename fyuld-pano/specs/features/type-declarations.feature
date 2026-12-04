Feature: Type declarations are collected with their export status
  As a pano principle author
  I want every type alias, interface, enum and class collected into one bucket, with the exported ones in a second bucket, and the exported ones without classes in a third
  So that a constraint can target exported data shapes by location and name, while classes, which carry behaviour, can be governed separately

  Scenario: scanner records type aliases, interfaces, enums and classes with their export status
    Given a TypeScript file "shapes.ts" containing:
      """
      export type User = { id: string }
      interface Step { kind: string }
      export enum Mode { Fast, Slow }
      export class UserService {}
      const COUNT = 1
      """
    When declarations are scanned
    Then the scanned declarations are:
      | Name        | Kind      | Exported |
      | User        | type      | true     |
      | Step        | interface | false    |
      | Mode        | enum      | true     |
      | UserService | class     | true     |
      | COUNT       | constant  | false    |

  Scenario: scanner records whether a declaration name is strict PascalCase
    Given a TypeScript file "names.ts" containing:
      """
      export type HtmlParser = string
      export type HTMLParser = string
      export interface URL { href: string }
      export enum Mode2 { Fast, Slow }
      export class Scanned_Row {}
      export class row {}
      export const SCAN_LIMIT = 1
      """
    When declarations are scanned
    Then the scanned declaration names are:
      | Name        | IsPascalCase |
      | HtmlParser  | true         |
      | HTMLParser  | false        |
      | URL         | false        |
      | Mode2       | true         |
      | Scanned_Row | false        |
      | row         | false        |
      | SCAN_LIMIT  | false        |

  Scenario: occurrence buckets separate all type declarations, the exported ones, and the exported ones without classes
    Given a TypeScript file "shapes.ts" containing:
      """
      export type User = { id: string }
      interface Step { kind: string }
      export enum Mode { Fast, Slow }
      export class UserService {}
      const COUNT = 1
      """
    When occurrences are collected
    Then the "typeDeclarations" bucket contains "User, Step, Mode, UserService"
    And the "exportedTypeDeclarations" bucket contains "User, Mode, UserService"
    And the "exportedTypeDeclarationsExceptClasses" bucket contains "User, Mode"
    And the "typeDeclarations" bucket is written to "type-declarations"
    And the "exportedTypeDeclarations" bucket is written to "exported-type-declarations"
    And the "exportedTypeDeclarationsExceptClasses" bucket is written to "exported-type-declarations-except-classes"
