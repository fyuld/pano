# Pascal Case Type Names

## Preferences

- Points: 10
- Quality Criteria:
  - Readability
  - AgentIntelligibility

## Description

Every exported type, interface, enum and class is named in strict PascalCase. Each word starts with one capital letter followed by lowercase letters or digits. Acronyms are words too: `HtmlParser`, not `HTMLParser`.

## Purpose

One casing rule for every type name means a reader never has to guess where one word ends and the next begins, and a name can be split into its words mechanically. `HTMLParser` hides the boundary between `HTML` and `Parser`; `HtmlParser` does not.

## Implementation

Every exported `type`, `interface`, `enum` and `class` declaration is checked. The name must match `^([A-Z][a-z0-9]+)+$`: every word is one capital followed by at least one lowercase letter or digit, so no underscores, no leading lowercase letter and no run of capitals. Declarations that are not exported are not checked.

Consider bad code:

```
export type HTMLParser = { parse(html: string): Document }
export interface URL { href: string }
export class Scanned_Row {}
```

Replace with strict PascalCase:

```
export type HtmlParser = { parse(html: string): Document }
export interface Url { href: string }
export class ScannedRow {}
```

### Constraints

- $.exportedTypeDeclarations[?(!@.isPascalCase)]

### Default Agent Recommendation

For each remark, rewrite the name in strict PascalCase: lowercase every letter of an acronym except the first, remove underscores and capitalise the letter that followed each one, and capitalise a leading lowercase letter. Rename the declaration and update every reference.

Present user with table that contains following columns:
- Remark id
- Link to file (name:line)
- Current name
- Recommended name
