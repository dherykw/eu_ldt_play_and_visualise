@TS12716 @TP12714 @mode:serial @tech
Feature: [P&V-MAP01] Create and configure a new map (ID: 12716)

  @admin @preconditions
  Scenario Outline: Prepare data for data layer tests
    Given I am logged in as admin
    And I navigate to "Data Sources"
    And I create data source "<dataSource>"
    Then "A new Data Source has been added as an asset" message is displayed
    And I navigate to "Municipalities"
    And I create municipality "<mun>" connected to "<dataSource>"
    Then "A new Municipality has been added" message is displayed
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    When I click "New data layer" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name    | Data Layer Type | Data Source  | Municipality | Scope type |
      | <layer> | <dataLayerType> | <dataSource> | <mun>        | Universal  |
    And I click "Save" button
    Then "A new data layer has been added" message is displayed

    Examples:
      | dataSource    | mun            | layer         | dataLayerType |
      | AT_DS_Liberty | AT_MUN_Liberty | Liberty_layer | Base          |


  @TC12717 @axe
  Scenario: P&V-MAP01-FTC01 - (AA) The system successfully creates a new map
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name  | Description | Scope Type | Map Style Information |
      | FTC01 | test        | Private    | Liberty_layer         |
    And I click "Save" button
    Then "A new map has been added" message is displayed

  @TC12719
  Scenario Outline: P&V-MAP01-FTC03 - The system displays a validation error when attempting to create a map with missing required fields
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description   | Scope Type   | Map Style Information   |
      | <Name> | <Description> | <Scope Type> | <Map Style Information> |
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | Name    | Description | Scope Type | Map Style Information |
      |         | test        | Private    | Liberty_layer         |
      | FTC03_1 |             | Private    | Liberty_layer         |
      | FTC03_2 | test        |            | Liberty_layer         |
      | FTC03_3 | test        | Private    |                       |

  @TC12720
  Scenario Outline: P&V-MAP01-FTC04 - The system displays a validation error when attempting to create a map with invalid fields
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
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
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name  | Description | Map Style Information |
      | FTC01 | test        | Liberty_layer         |
    And I click "Save" button
    Then error message "The map name already exists" appear for field

  @TC12722
  Scenario: P&V-MAP01-FTC06 - The system display and error when the map hasn’t been saved
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name  | Description | Map Style Information |
      | FTC06 | test        | Liberty_layer         |
    And maps visualisation is unavailable
    And I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field
