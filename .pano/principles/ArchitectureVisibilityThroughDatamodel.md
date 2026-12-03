# Architecture Visibility Through Datamodel

## Preferences

- Points: 10
- Quality Criteria:
  - Readability
  - Auditability
  - Modifiability
  - AgentIntelligibility


## Description

Types should be located in auditable place, where they can be reviewed, and logic, contracts, flow, and functionality can be derived and reasoned about.

## Purpose

Anyone, human or AI should be able to infer the data flows, contracts, and functionality of the application by looking at its type definitions.

## Implementation

The datamodel is a location, either a directory such as `src/datamodel` or a dedicated package such as `@something/something-dm`. Declare every exported `type`, `interface`, and `enum` there and import it from there.

Two exceptions are allowed:

- Internal types that are not exported may stay local to the file that uses them.
- Development-only types prefixed with `TEMP_`, `DEBUG_`, or `DEV_` may stay local. The prefix marks them as not part of the model and due for removal.

Consider bad code:

```
// src/services/user-service.ts
export type User = { id: string; email: string }
```

Replace with a declaration in the datamodel and an import:

```
// src/datamodel/user.ts
export type User = { id: string; email: string }

// src/services/user-service.ts
import { User } from '../datamodel'
```

### Constraints

- $.exportedTypeDeclarationsExceptClasses[?(!@.file.includes('src/datamodel') && !@.name.match(/^(TEMP_|DEBUG_|DEV_)/))]

### Default Agent Recommendation

For each remark, decide whether the type belongs to the datamodel or is genuinely private to its file.

If it belongs to the datamodel, move the declaration there, export it from the datamodel barrel, and update every import. If it is private, remove the `export` keyword. If it is a throwaway for debugging, prefix it with `TEMP_`, `DEBUG_`, or `DEV_`.

Present user with table that contains following columns:
- Remark id
- Link to file (name:line)
- Type name
- Recommended action (move, unexport, or prefix)
