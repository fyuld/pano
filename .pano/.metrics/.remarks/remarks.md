# Principle — Architecture Visibility Through Datamodel: 19 Remarks

Types should be located in auditable place, where they can be reviewed, and logic, contracts, flow, and functionality can be derived and reasoned about.

.pano/principles/ArchitectureVisibilityThroughDatamodel.md

## Remarks

- #1 `export type ParsedSource = { file: string; ast: ts.SourceFile }` fyuld-pano/src/assessments/class-constructors/class-constructors.ts:3
- #2 `export type ClassConstructorAccessor =` fyuld-pano/src/assessments/class-constructors/class-constructors.ts:5
- #3 `export type ClassConstructorCategory = 'Object' | 'Error' | 'Other'` fyuld-pano/src/assessments/class-constructors/class-constructors.ts:8
- #4 `export type ClassConstructorDeclaration = {` fyuld-pano/src/assessments/class-constructors/class-constructors.ts:10
- #5 `export type ErrorReason = 'extends-error' | 'error-postfix' | 'thrown'` fyuld-pano/src/assessments/errors/error-declarations.ts:3
- #6 `export type ErrorDeclaration = {` fyuld-pano/src/assessments/errors/error-declarations.ts:5
- #7 `export type ErrorLocation = {` fyuld-pano/src/assessments/errors/errors.ts:5
- #8 `export type ThrowStatement = ErrorLocation & {` fyuld-pano/src/assessments/errors/errors.ts:10
- #9 `export type ErrorEntry = {` fyuld-pano/src/assessments/errors/errors.ts:14
- #10 `export type ErrorsReport = {` fyuld-pano/src/assessments/errors/errors.ts:22
- #11 `export type PrincipleValidation = {` fyuld-pano/src/cli/principles-verify.ts:7
- #12 `export type FindingBucket = { key: string; file: string; findings: Finding[] }` fyuld-pano/src/collectors/collect-findings.ts:6
- #13 `export type OccurrenceBucket = {` fyuld-pano/src/collectors/collect-occurrences.ts:23
- #14 `export type TerraformDeclaration = {` fyuld-pano/src/languages/terraform/parser.ts:1
- #15 `export type TerraformStringLiteral = {` fyuld-pano/src/languages/terraform/parser.ts:8
- #16 `export type CommentLexeme = {` fyuld-pano/src/languages/typescript/comments.ts:3
- #17 `export type LoadedPrinciple = {` fyuld-pano/src/principles/load-principles.ts:7
- #18 `export type PrincipleVerdict = {` fyuld-pano/src/principles/run-principles.ts:5
- #19 `export type ViolationRow = Finding` fyuld-pano/src/principles/violation-to-be-renamed-to-remark.ts:3

---

# Principle — Avoid Redeclaring Same String Literals: All Clean

.pano/principles/AvoidRedeclaringSameStringLiterals..md

---

# Principle — Barrel Files Are Re-Exports Only: All Clean

.pano/principles/BarrelFilesAreReExportsOnly.md

---

# Principle — Clear Conditional Purpose: All Clean

.pano/principles/ClearConditionalPurpose.md

---

# Principle — Compliant Throws: All Clean

.pano/principles/CompliantThrows.md

---

# Principle — File Name As Export Summary: 32 Remarks

A file name must tell what the file exports. A file that exports one thing is named exactly after it. A file that exports several things is named like an npm module, in kebab-case. A class or interface is always the only export of its file.

.pano/principles/FileNameAsExportSummary.md

## Remarks

- #20 fyuld-pano/src/assessments/conditional-expressions/find-complex-conditional-expressions.ts
- #21 fyuld-pano/src/assessments/conditional-expressions/scan-conditional-expressions.ts
- #22 fyuld-pano/src/assessments/defaults/scan-default-parameters.ts
- #23 fyuld-pano/src/assessments/defaults/scan-fallback-expressions.ts
- #24 fyuld-pano/src/assessments/duplicate-declarations/find-duplicate-declarations.ts
- #25 fyuld-pano/src/assessments/fixture-files/scan-fixture-files.ts
- #26 fyuld-pano/src/assessments/index-files/scan-index-files.ts
- #27 fyuld-pano/src/assessments/module-exports/scan-module-exports.ts
- #28 fyuld-pano/src/assessments/string-literals/find-duplicate-string-literals.ts
- #29 fyuld-pano/src/assessments/string-literals/scan-string-literals.ts
- #30 fyuld-pano/src/bdd/generate-bdd-steps-for-ux.ts
- #31 fyuld-pano/src/cli/compile-principle.ts
- #32 fyuld-pano/src/cli/config-error.ts
- #33 fyuld-pano/src/cli/finding-error.ts
- #34 fyuld-pano/src/cli/render-markdown-ansi.ts
- #35 fyuld-pano/src/cli/render-run-report.ts
- #36 fyuld-pano/src/cli/safely-overwrite-file.ts
- #37 fyuld-pano/src/cli/write-findings.ts
- #38 fyuld-pano/src/cli/write-remarks.ts
- #39 fyuld-pano/src/datamodel/entities/default-parameter-declaration.ts
- #40 fyuld-pano/src/datamodel/entities/file-extension.ts
- #41 fyuld-pano/src/datamodel/entities/scanned-row.ts
- #42 fyuld-pano/src/datamodel/errors/pano-error.ts
- #43 fyuld-pano/src/languages/gherkin/parser.ts
- #44 fyuld-pano/src/pano.ts
- #45 fyuld-pano/src/principles/evaluate-constraint.ts
- #46 fyuld-pano/src/principles/render-remarks.ts
- #47 fyuld-pano/src/principles/violation-to-be-renamed-to-remark.ts
- #48 fyuld-pano/src/render/render-csv.ts
- #49 fyuld-pano/src/render/render-json.ts
- #50 fyuld-pano/src/render/render-md.ts
- #51 fyuld-pano/src/datamodel/config/PanOpticumConfig.ts

---

# Principle — Useful and Detailed Errors: All Clean

.pano/principles/UsefulAndDetailedErrors.md

---

# Scores

## Per quality criteria

- Readability: 510pt
- Auditability: 510pt
- Modifiability: 190pt
- AgentIntelligibility: 510pt

## Per principle

- Architecture Visibility Through Datamodel: 190pt
- File Name As Export Summary: 320pt
- Total: 510pt
