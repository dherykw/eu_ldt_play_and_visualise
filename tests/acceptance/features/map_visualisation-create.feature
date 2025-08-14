@TS12716 @TP12714 @mode:serial @tech
Feature: [P&V-MAP01] Create and configure a new map (ID: 12716)


  Background:
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed


  @TC12717 @axe
  Scenario: P&V-MAP01-FTC01 - (AA) The system successfully creates a new map
    When I fill maps visualisation form with:
      | Name  | Description | Scope Type | Map Style Information | Layers | Plots |
      | FTC01 | test        | Private    | Liberty               | xxx    | xxx   |
    And I click "Save" button
    Then "A new map has been added" message is displayed


  @TC12717 @skip
    #TODO add layers information is not implemented
  Scenario: P&V-MAP01-FTC02 - The system displays an error when attempting to create a new map without selecting a base layer
    When I fill maps visualisation form with:
      | Name  | Description | Scope Type | Map Style Information | Layers | Plots |
      | FTC02 | test        | Private    | Liberty               |        | xxx   |
    And I click "Save" button
    Then "A new map has been added" message is displayed


  @TC12719
  Scenario Outline: P&V-MAP01-FTC03 - The system displays a validation error when attempting to create a map with missing required fields
    When I fill maps visualisation form with:
      | Name   | Description   | Scope Type   | Map Style Information   | Layers | Plots |
      | <Name> | <Description> | <Scope Type> | <Map Style Information> | Layers | Plots |
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | Name    | Description | Scope Type | Map Style Information |
      |         | test        | Private    | Liberty               |
      | FTC03_1 |             | Private    | Liberty               |
      | FTC03_2 | test        |            | Liberty               |
      | FTC03_3 | test        | Private    |                       |

  @TC12720
  Scenario Outline: P&V-MAP01-FTC04 - The system displays a validation error when attempting to create a map with invalid fields
    When I fill maps visualisation form with:
      | Name   | Description   |
      | <Name> | <Description> |
    And I click "Save" button
    Then error message "<errorMessage>" appear for required field

    Examples:
      | Name                    | Description              | errorMessage                     |
      | REGEX-^[a-zA-Z0-9]{51}$ | test                     | Maximum length is 50 characters  |
      | FTC04                   | REGEX-^[a-zA-Z0-9]{161}$ | Maximum length is 160 characters |

  @TC12721
  Scenario: P&V-MAP01-FTC05 - The system does not allow creating a map with an already existing name
    When I fill maps visualisation form with:
      | Name  | Description |
      | FTC01 | test        |
    And I click "Save" button
    Then error message "The map name already exists" appear for field

  @TC12722
  Scenario: P&V-MAP01-FTC06 - The system display and error when the map hasn’t been saved
    When I fill maps visualisation form with:
      | Name  | Description |
      | FTC06 | test        |
    And maps visualisation is unavailable
    And I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field
