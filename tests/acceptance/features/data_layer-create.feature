@TS12647 @TP12518 @mode:serial
Feature: [P&V-LAY01] Create and configure a new data layer

  @admin @preconditions
  Scenario: Prepare data for data layer tests
    Given I am logged in as admin
    And I navigate to "Data Sources"
    And I create data source "AT_DL_DS"
    Then "A new Data Source has been added as an asset" message is displayed
    And I navigate to "Municipalities"
    And I create municipality "AT_DL_MUN" connected to "AT_DL_DS"
    Then "A new Municipality has been added" message is displayed

  @TC12648 @TC12649 @TC12650 @TC12651 @TC12652 @technician @axe  @only
  Scenario Outline: P&V-LAY01-<Test> - (AA)  The system successfully creates a new base data layer with valid data
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    When I click "New data layer" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name   | Data Layer Type | Data Sources | Municipality | Scope type |
      | <Test> | <layerType>     | AT_DL_DS     | test         | test       |
    And I click "Save" button
    Then "A new Data layer has been added" message is displayed

    Examples:
      | Test  | layerType |
      | FTC01 | Base      |
      | FTC02 | Static    |
      | FTC03 | Scheduled |
      | FTC04 | Scenario  |
      | FTC05 | Real-time |
#
#  @TC12653 @technician
#  Scenario Outline: P&V-LAY01-FTC06 - The system displays a validation error when attempting to create a data layer with missing required fields
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    And I navigate to "Data Layers"
#    When I click "New data layer" button
#    Then a form to add a new data layer is displayed
#    When I fill required fields for data layer:
#
#      | Name   | Data Layer Type  | Data Sources | Municipality | Scope type |
#      | <name> | <layerType>     | <dataSources> | Universal  | <municipality> |
#    Then error message "This field is required" appear for required field
#
#
#    Examples:
#      | name  | layerType | dataSources | municipality |
#      |       | Base      | AT_DL_DS    | AT_DL_MUN    |
#      | FTC06 |           | AT_DL_DS    | AT_DL_MUN    |
#      | FTC06 | Base      |             | AT_DL_MUN    |
#      | FTC06 | Base      | AT_DL_DS    | AT_DL_MUN    |
#      | FTC06 | Base      | AT_DL_DS    |              |
#
#  Scenario: P&V-LAY01-FTC08 - The system handles a data source error during the data layer creation process
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    And I navigate to "Data Layers"
#    When I click "New data layer" button
#    Then a form to add a new data layer is displayed
#    When I fill required fields for data layer:
#      | Name  | Data Layer Type | Data Sources | Scope Type | Municipality |
#      | FTC01 | Base            | AT_DL_DS     | Universal  | AT_DL_MUN    |
#    And data source is unavailable
#    And I click "Save" button
#    Then "A new Data layer has been added" message is displayed
#
#  Scenario: P&V-LAY01-FTC09 - The system does not create a new data layer when the creation is cancelled
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    And I navigate to "Data Layers"
#    When I click "New data layer" button
#    Then a form to add a new data layer is displayed
#    When I fill required fields for data layer:
#      | Name  | Data Layer Type | Data Sources | Scope Type | Municipality |
#      | FTC01 | Base            | AT_DL_DS     | Universal  | AT_DL_MUN    |
#    And data source is unavailable
#    And I click "Cancel" button
#    Then "A new Data layer has been added" message is not displayed
#
#  Scenario: P&V-LAY01-FTC10 - The system does not allow creating a data layer with an already existing name
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    And I navigate to "Data Layers"
#    When I click "New data layer" button
#    Then a form to add a new data layer is displayed
#    When I fill required fields for data layer:
#      | Name  | Data Layer Type | Data Sources | Scope Type | Municipality |
#      | FTC01 | Base            | AT_DL_DS     | Universal  | AT_DL_MUN    |
#    And I click "Save" button
#    Then error message "Data Layer name already exists" appear for field
