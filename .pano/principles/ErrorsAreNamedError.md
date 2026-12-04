# Errors Are Named Error

## Preferences

- Points: 10
- Quality Criteria:
  - Readability
  - AgentIntelligibility

## Description

Anything built only from errors is an error and its name must say so. A class extending an error, an interface extending an error, or a type alias uniting errors ends with `Error` or `Exception`.

## Purpose

A reader should know a declaration is an error from its name, without opening it. `BusinessFailure` hides that it is a union of errors; `BusinessError` does not. One vocabulary for errors also keeps error handling searchable: everything that can be thrown or returned as a failure is found by its suffix.

## Implementation

Every class, interface and type alias is checked, exported or not. Its members are the names it extends, or for a type alias every member of its union or intersection. A member is an error when its name ends with `Error` or `Exception`, or when it is itself a declaration in the scanned code that is built only from errors. A declaration whose members are all errors must itself end with `Error` or `Exception`.

A declaration that mixes errors with other types, such as `type SaveResult = User | NotFoundError`, is a result, not an error, and is not checked.

Consider bad code:

```
export type BusinessFailure = SyrenkaApiError | SyrenkaReferenceError
export type SourceFailure = BusinessFailure | SyrenkaParseError
class HttpFailure extends Error {}
```

Replace with names that say what they are:

```
export type SyrenkaBusinessError = SyrenkaApiError | SyrenkaReferenceError
export type SyrenkaSourceError = SyrenkaBusinessError | SyrenkaParseError
class HttpError extends Error {}
```

### Constraints

- $.errorCompositions[?(@.composesErrors && !@.isNamedError)]

### Default Agent Recommendation

For each remark, rename the declaration so it ends with `Error`, or `Exception` where the codebase already uses that suffix for the same family, and update every reference. Keep the rest of the name: `BusinessFailure` becomes `BusinessError`.

Present user with table that contains following columns:
- Remark id
- Link to file (name:line)
- Current name
- Members
- Recommended name
