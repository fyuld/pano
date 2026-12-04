Feature: Declarations built from errors are collected with their naming
  As a pano principle author
  I want every class, interface and type alias that extends or unites errors collected
  So that a principle can demand that it is named as an error too

  Scenario: unions and classes built only from errors compose errors, by name or through another composition
    Given a TypeScript file "failures.ts" containing:
      """
      export type BusinessFailure = SyrenkaApiError | SyrenkaReferenceError
      export type SourceFailure = BusinessFailure | SyrenkaParseError
      export type Outcome = BusinessFailure
      class HttpFailure extends Error {}
      export class TimeoutException extends HttpFailure {}
      interface Problem extends Error {
        code: string
      }
      """
    When error compositions are scanned
    Then the error compositions are:
      | Name             | Kind      | Members                                | ErrorMembers                           | ComposesErrors | IsNamedError |
      | BusinessFailure  | type      | SyrenkaApiError, SyrenkaReferenceError | SyrenkaApiError, SyrenkaReferenceError | true           | false        |
      | SourceFailure    | type      | BusinessFailure, SyrenkaParseError     | BusinessFailure, SyrenkaParseError     | true           | false        |
      | Outcome          | type      | BusinessFailure                        | BusinessFailure                        | true           | false        |
      | HttpFailure      | class     | Error                                  | Error                                  | true           | false        |
      | TimeoutException | class     | HttpFailure                            | HttpFailure                            | true           | true         |
      | Problem          | interface | Error                                  | Error                                  | true           | false        |

  Scenario: a declaration mixing errors with other types, or built from no error, does not compose errors
    Given a TypeScript file "results.ts" containing:
      """
      export type SaveResult = User | NotFoundError
      export type UserId = string
      export class UserService {}
      export type Shape = { kind: string } | ParseError
      """
    When error compositions are scanned
    Then the error compositions are:
      | Name        | Kind  | Members                  | ErrorMembers  | ComposesErrors | IsNamedError |
      | SaveResult  | type  | User, NotFoundError      | NotFoundError | false          | false        |
      | UserId      | type  | string                   |               | false          | false        |
      | UserService | class |                          |               | false          | false        |
      | Shape       | type  | { kind: string }, ParseError | ParseError | false          | false        |

  Scenario: Exception is an error suffix as well
    Given a TypeScript file "faults.ts" containing:
      """
      export type Fault = IoException | NetworkError
      export type AppException = IoException
      """
    When error compositions are scanned
    Then the error compositions are:
      | Name         | Kind | Members                  | ErrorMembers             | ComposesErrors | IsNamedError |
      | Fault        | type | IoException, NetworkError | IoException, NetworkError | true          | false        |
      | AppException | type | IoException              | IoException              | true           | true         |

  Scenario: occurrence bucket exposes error compositions
    Given a TypeScript file "failures.ts" containing:
      """
      export type BusinessFailure = SyrenkaApiError | SyrenkaReferenceError
      """
    When occurrences are collected
    Then the "errorCompositions" bucket has 1 occurrence written to "error-compositions"
