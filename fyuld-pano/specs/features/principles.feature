Feature: Principles are loaded from markdown on every run
  As a pano user
  I want principle .md files to be compiled in memory each time pano runs
  So that editing a principle takes effect immediately, with no cache to go stale

  Scenario: principles are compiled straight from their markdown files
    Given a principles directory containing "SampleRule.md" with 10 points
    When the principles are loaded
    Then 1 principle is loaded
    And the loaded principle is named "Sample Rule"
    And the loaded principle has 10 points
    And the loaded principle's mdFile ends with "SampleRule.md"

  Scenario: loading principles writes nothing to disk
    Given a principles directory containing "SampleRule.md" with 10 points
    When the principles are loaded
    Then the principles directory still contains only "SampleRule.md"
