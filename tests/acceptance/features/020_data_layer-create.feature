@TS12647 @TP12518 @mode:serial
Feature: [P&V-LAY01] Create and configure a new data layer



  @TC12653 @technician
  Scenario Outline: P&V-LAY01-FTC06 - (AA) The system displays a validation error when attempting to create a data layer with missing required fields
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    When I click "New data layer" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name   | Data Layer Type | Data Source   | Municipality   | Scope type |
      | <name> | Base            | <dataSources> | <municipality> | Universal  |
    And I click "Save" button
    Then error message "This field is required" appear for required field


    Examples:
      | name    | dataSources  | municipality  |
      |         | AT_DS_layers | AT_MUN_layers |
      | FTC06_1 |              | AT_MUN_layers |
      | FTC06_2 | AT_DS_layers |               |

  @TC12655 @technician
  Scenario: P&V-LAY01-FTC08 - The system handles a data source error during the data layer creation process
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    When I click "New data layer" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name  | Data Layer Type | Data Source  | Scope Type | Municipality  |
      | FTC08 | Base            | AT_DS_layers | Universal  | AT_MUN_layers |
    And maps data layer is unavailable
    And I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field

  @TC12656 @technician
  Scenario: P&V-LAY01-FTC09 - The system does not create a new data layer when the creation is cancelled
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    When I click "New data layer" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name  | Data Layer Type | Data Source  | Scope Type | Municipality  |
      | FTC09 | Base            | AT_DS_layers | Universal  | AT_MUN_layers |
    And I click "Cancel" button
    Then "A new Data layer has been added" message is not displayed

  @TC12657 @technician
  Scenario: P&V-LAY01-FTC10 - The system does not allow creating a data layer with an already existing name
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    When I click "New data layer" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name | Data Layer Type | Data Source  | Scope Type | Municipality  |
      | Fake | Base            | AT_DS_layers | Universal  | AT_MUN_layers |
    And I click "Save" button
    Then error message "Data Layer name already exists" appear for field
