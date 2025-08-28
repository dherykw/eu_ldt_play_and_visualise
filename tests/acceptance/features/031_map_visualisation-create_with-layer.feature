@TS12731 @TP12714 @mode:serial
Feature: [P&V-MAP03] Add an additional data layer to a map (ID: 12731)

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
      | <layer> | Base            | <dataSource> | <mun>        | Universal  |
    And I click "Save" button
    Then "A new data layer has been added" message is displayed

    Examples:
      | dataSource | mun         | layer  |
      | AT_DS_MAP  | AT_MUN_MAP  | Pinkie |
      | AT_DS_Fake | AT_MUN_Fake | Fake   |

  @TC12732 @tech
  Scenario: P&V-MAP03-FTC01 - The system successfully adds an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information |
      | LAY_01 | test        | Private    | Liberty               |
    And I add layer to map with:
      | Name   | DataLayers | Type   | Color | Opacity |
      | Pinkie | Pinkie     | Circle | Pink  | 100     |
    And I click "OK" button
    And I click "Save" button
    Then "A new map has been added" message is displayed
    And verify if "LAY_01" map contain image

  @tech
  Scenario Outline: P&V-MAP01-FTC02 - The system displays an error when attempting to create a new map without selecting a base layer or else required fields
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information |
      | LAY_02 | test        | Private    | Liberty               |
    And I add layer to map with:
      | Name   | DataLayers   | Type   | Color   | Opacity   |
      | <Name> | <DataLayers> | <Type> | <Color> | <Opacity> |
    And I click "OK" button
    Then error message "This field is required" appear for required field
    And I click "Save" button
    Then "A new map has been added" message is not displayed

    Examples:
      | Name   | DataLayers | Type   | Color | Opacity |
      |        | Pinkie     | Circle | Pink  | 100     |
      | Pinkie |            | Circle | Pink  | 100     |
      | Pinkie | Pinkie     |        | Pink  | 100     |
      | Pinkie | Pinkie     | Circle |       | 100     |
      | Pinkie | Pinkie     | Circle | Pink  |         |

  @TC12733 @tech
  Scenario: P&V-MAP03-FTC02 - The system displays an error when there isn't any layer available
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information |
      | LAY_02 | test        | Private    | Liberty               |
    And maps data layer is empty
    When I click "Add layer" button
    And I open "DataLayers" combo box
    Then I can see "No additional data layers available" information

  @TC12734 @tech
  Scenario: P&V-MAP03-FTC03 - The system displays an error when attempting to add an incompatible layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information |
      | LAY_02 | test        | Private    | Liberty               |
    And I add layer to map with:
      | Name | DataLayers | Type   | Color | Opacity |
      | Fake | Fake       | Circle | Red   | 100     |
    And I click "OK" button
    Then error message "Layer cannot be displayed" appear for required field
