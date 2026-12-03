# Compliant Throws

## Preferences

- Points: 15
- Quality Criteria:
  - Readability

## Description

Errors must never be instantiated with constructor. This is error prone. Use pre-built factories, that pre-fill name, description, status codes, and i18n information, to reduce error-surface.

## Purpose

A factory function names the failure, owns the status code, and fills the RFC 7807 fields in one place. Callers cannot pass a wrong status, mistype a title, or forget a required field. The set of factories on a class is the complete list of ways that error can occur, which keeps the error surface small and easy to audit.

## Implementation

Keep the constructor of every `FyuldError` subclass protected, and add one static factory per distinct failure.

Consider bad code:

```
throw new HttpError('Not Found', 404, { resource: 'user', id })
throw new HttpError('Not Implemented', 501, { operation: 'export' })
```

Replace with factories that encode the failure:

```
throw HttpError.notFound({ resource: 'user', id })
throw HttpError.notImplemented({ operation: 'export' })
```

Latter example makes the failure the name of the call. The status, title, and type URI live inside `HttpError`, and the caller only supplies what differs per occurrence.

### Constraints

- $.errorThrowStatements[?(@.instantiation == 'constructor')]

### Default Agent Recommendation

Special recommendation not required.