Feature: Defaults are collected
  As a pano principle author
  I want every fallback expression and every default parameter collected
  So that a principle can judge which defaults quietly stand in for missing values

  Scenario: fallback expressions are collected with the value they guard and the default they supply
    Given a TypeScript file "defaults.ts" containing:
      """
      const a = input ?? 1
      const b = input || 'x'
      const c = input ? input : 2
      const d = input === undefined ? 3 : input
      const e = !input ? 4 : input
      const f = input !== undefined && input > 0
      if (a || b) {
        console.log(a)
      }
      const g = isReady ? 'yes' : 'no'
      """
    When fallback expressions are scanned
    Then the fallback expressions are:
      | Line | Operator | Value | Fallback |
      | 1    | nullish  | input | 1        |
      | 2    | or       | input | 'x'      |
      | 3    | ternary  | input | 2        |
      | 4    | ternary  | input | 3        |
      | 5    | ternary  | input | 4        |

  Scenario: default parameters are collected with their function, parameter and default
    Given a TypeScript file "defaults.ts" containing:
      """
      export const greet = (name = 'world', { loud = false }: Options) => name
      function retry(times = 3) {}
      class Client {
        constructor(private timeout = 1000) {}
        send(payload: string, attempts = retryCount) {}
      }
      """
    When default parameters are scanned
    Then the default parameters are:
      | Line | Function           | Parameter | Default    |
      | 1    | greet              | name      | 'world'    |
      | 1    | greet              | loud      | false      |
      | 2    | retry              | times     | 3          |
      | 4    | Client.constructor | timeout   | 1000       |
      | 5    | Client.send        | attempts  | retryCount |

  Scenario: occurrence buckets expose fallbacks and default parameters
    Given a TypeScript file "defaults.ts" containing:
      """
      const a = input ?? 1
      function retry(times = 3) {}
      """
    When occurrences are collected
    Then the "fallbackExpressions" bucket has 1 occurrence written to "fallback-expressions"
    And the "defaultParameters" bucket has 1 occurrence written to "default-parameters"
