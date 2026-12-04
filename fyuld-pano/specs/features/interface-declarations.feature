Feature: Interface declarations are collected with their behaviour
  As a pano principle author
  I want every interface declaration collected with whether it has methods or extends an interface
  So that a principle can require data-only interfaces to be types

  Scenario: an interface with only properties has no methods
    Given a TypeScript file "User.ts" containing:
      """
      export interface User {
        id: string
        name: string
      }
      """
    When interface declarations are scanned
    Then the interface declaration row is:
      | Field            | Value |
      | name             | User  |
      | line             | 1     |
      | exported         | true  |
      | memberCount      | 2     |
      | methodCount      | 0     |
      | hasMethods       | false |
      | extendsInterface | false |

  Scenario: method, call and construct signatures and function-typed properties are methods
    Given a TypeScript file "Handler.ts" containing:
      """
      interface Handler {
        name: string
        run(): void
        (input: string): number
        new (): Handler
        onDone: () => void
        onFail?: ((reason: string) => void) | null
      }
      """
    When interface declarations are scanned
    Then the interface declaration row is:
      | Field       | Value   |
      | name        | Handler |
      | exported    | false   |
      | memberCount | 6       |
      | methodCount | 5       |
      | hasMethods  | true    |

  Scenario: an interface that extends other interfaces records its parents
    Given a TypeScript file "AdminService.ts" containing:
      """
      import { Service } from './Service'
      export interface Named {
        label: string
      }
      export interface AdminService extends Named, Service {
        level: number
      }
      """
    When interface declarations are scanned
    Then the interface declarations are:
      | Name         | HasMethods | ExtendsInterface | Parents        |
      | Named        | false      | false            |                |
      | AdminService | false      | true             | Named, Service |

  Scenario: occurrence bucket exposes interface declarations
    Given a TypeScript file "User.ts" containing:
      """
      export interface User {
        id: string
      }
      """
    When occurrences are collected
    Then the "interfaceDeclarations" bucket has 1 occurrence written to "interface-declarations"
