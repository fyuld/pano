Feature: Declarations that carry behaviour are collected
  As a pano principle author
  I want every declaration marked as behaviour when it is a function or a class
  So that a principle can keep behaviour out of the datamodel

  Scenario: functions, classes and function-valued variables are behaviour, data is not
    Given a TypeScript file "mixed.ts" containing:
      """
      export type User = { id: string }
      export interface Runner { run(): void }
      export enum Mode { Fast, Slow }
      export const SUFFIXES = ['Error', 'Exception']
      export const LIMIT = 10
      export function scan(): void {}
      export const parse = (source: string): string => source
      const compile = function (): void {}
      export const Registry = class {}
      export class UserService {}
      """
    When declarations are scanned
    Then the scanned declarations carry behaviour:
      | Name        | Kind      | IsBehaviour |
      | User        | type      | false       |
      | Runner      | interface | false       |
      | Mode        | enum      | false       |
      | SUFFIXES    | constant  | false       |
      | LIMIT       | constant  | false       |
      | scan        | function  | true        |
      | parse       | constant  | true        |
      | compile     | constant  | true        |
      | Registry    | constant  | true        |
      | UserService | class     | true        |

  Scenario: occurrence bucket exposes behaviour declarations
    Given a TypeScript file "mixed.ts" containing:
      """
      export type User = { id: string }
      export function scan(): void {}
      export const parse = (source: string): string => source
      """
    When occurrences are collected
    Then the "behaviourDeclarations" bucket contains "scan, parse"
    And the "behaviourDeclarations" bucket is written to "behaviour-declarations"
