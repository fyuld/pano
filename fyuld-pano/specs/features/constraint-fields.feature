Feature: Constraints are checked against the fields their bucket has
  As a pano user
  I want a constraint that names a field no row has to be reported as an error
  So that a stale scanner never shows up as every row being a remark, or as a silent All Clean

  Scenario: a constraint on a field no row has is an error, not a remark per row
    Given a metrics document with bucket "exportedTypeDeclarations" containing:
      | name          | exported |
      | Configuration | true     |
      | EffectKind    | true     |
    And a principle "Pascal Case Type Names" with constraint "$.exportedTypeDeclarations[?(!@.isPascalCase)]"
    When the principles are run
    Then the principle has 0 remarks
    And the principle reports the error "Constraint $.exportedTypeDeclarations[?(!@.isPascalCase)] refers to field isPascalCase, which no row of exportedTypeDeclarations has"

  Scenario: a constraint on a field the rows have produces remarks and no error
    Given a metrics document with bucket "exportedTypeDeclarations" containing:
      | name          | isPascalCase |
      | Configuration | true         |
      | HTMLParser    | false        |
    And a principle "Pascal Case Type Names" with constraint "$.exportedTypeDeclarations[?(!@.isPascalCase)]"
    When the principles are run
    Then the principle has 1 remark
    And the principle reports no error

  Scenario: an empty bucket is neither a remark nor an error
    Given a metrics document with an empty bucket "exportedTypeDeclarations"
    And a principle "Pascal Case Type Names" with constraint "$.exportedTypeDeclarations[?(!@.isPascalCase)]"
    When the principles are run
    Then the principle has 0 remarks
    And the principle reports no error
