@TS12647 @TP12518 @mode:serial
Feature: [P&V-LAY02] Modify the configuration of a data layer (ID: 12659)

  @admin @preconditions
  Scenario: Prepare data for data layer tests
    Given I am logged in as admin
    And I navigate to "Data Sources"
    And I create data source "AT_DL_DS_m"
    Then "A new Data Source has been added as an asset" message is displayed
    And I navigate to "Municipalities"
    And I create municipality "AT_DL_MUN_m" connected to "AT_DL_DS_m"
    Then "A new Municipality has been added" message is displayed

  @TC12660 @TC12661 @TC12662 @TC12663 @TC12664 @technician
  Scenario Outline: P&V-LAY02-<Test> - The system successfully modified a base data layer with valid data
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    When I click "New data layer" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name   | Data Layer Type |
      | <Test> | <layerType>     |
    And I click "Save" button
    Then "Data layer updated successfully" message is displayed

    Examples:
      | Test  | layerType |
      | FTC01 | Static    |
      | FTC02 | Scheduled |
      | FTC03 | Scenario  |
      | FTC04 | Real time |
      | FTC05 | Base      |

#  @TC12653 @technician
#  Scenario Outline: P&V-LAY01-FTC06 - (AA) The system displays a validation error when attempting to create a data layer with missing required fields
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    And I navigate to maps "Data Layers"
#    When I click "New data layer" button
#    Then a form to add a new data layer is displayed
#    When I fill required fields for data layer:
#      | Name   | Data Layer Type | Data Source   | Municipality   | Scope type |
#      | <name> | Base            | <dataSources> | <municipality> | Universal  |
#    And I click "Save" button
#    Then error message "This field is required" appear for required field
#
#
#    Examples:
#      | name    | dataSources | municipality |
#      |         | AT_DL_DS    | AT_DL_MUN    |
#      | FTC06_1 |             | AT_DL_MUN    |
#      | FTC06_2 | AT_DL_DS    |              |
#
#  @TC12655 @technician
#  Scenario: P&V-LAY01-FTC08 - The system handles a data source error during the data layer creation process
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    And I navigate to maps "Data Layers"
#    When I click "New data layer" button
#    Then a form to add a new data layer is displayed
#    When I fill required fields for data layer:
#      | Name  | Data Layer Type | Data Source | Scope Type | Municipality |
#      | FTC08 | Base            | AT_DL_DS    | Universal  | AT_DL_MUN    |
#    And maps data layer is unavailable
#    And I click "Save" button
#    Then error message "An API error occurred. Please try again later." appear for field
#
#  @TC12656 @technician
#  Scenario: P&V-LAY01-FTC09 - The system does not create a new data layer when the creation is cancelled
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    And I navigate to maps "Data Layers"
#    When I click "New data layer" button
#    Then a form to add a new data layer is displayed
#    When I fill required fields for data layer:
#      | Name  | Data Layer Type | Data Source | Scope Type | Municipality |
#      | FTC09 | Base            | AT_DL_DS    | Universal  | AT_DL_MUN    |
#    And data source is unavailable
#    And I click "Cancel" button
#    Then "A new Data layer has been added" message is not displayed
#
#  @TC12657 @technician
#  Scenario: P&V-LAY01-FTC10 - The system does not allow creating a data layer with an already existing name
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    And I navigate to maps "Data Layers"
#    When I click "New data layer" button
#    Then a form to add a new data layer is displayed
#    When I fill required fields for data layer:
#      | Name  | Data Layer Type | Data Source | Scope Type | Municipality |
#      | FTC01 | Base            | AT_DL_DS    | Universal  | AT_DL_MUN    |
#    And I click "Save" button
#    Then error message "Data Layer name already exists" appear for field
