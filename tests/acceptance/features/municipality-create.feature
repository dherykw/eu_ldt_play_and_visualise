@TS12598 @TP12512 @mode:serial
Feature: [P&V-MUN01] Create and configure a new municipality

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"

  Scenario: Add Data Source for MUN tests
    And I navigate to "Data Sources"
    When I click "New data source" button
    Then a form to add a new data source is displayed
    When I fill required fields for data source:
      | Name     | Source Configuration Type | Source Configuration Url | Security Configuration Type |
      | MUN_test | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed


  @TC12599 @admin @axe
  Scenario: P&V-MUN01-FTC01 - (AA) The system successfully creates a new municipality with valid data
    When I click "New Municipality" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_Mun-FTC01"
    And I click "Save" button
    Then "A new Municipality has been added" message is displayed
    And new "AT_Mun-FTC01" municipality is displayed in list

  @preconditions
  Scenario: Create municipality for P&V-MUN02 & P&V-MUN03 tests
    When I click "New Municipality" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "MUN_test"
    And I click "Save" button
    Then "A new Municipality has been added" message is displayed
    And I close displayed dialog
    And I click "New Municipality" button
    When I fill required fields for municipality "MUN_modify"
    And I click "Save" button
    Then "A new Municipality has been added" message is displayed
    And I close displayed dialog
    And I click "New Municipality" button
    When I fill required fields for municipality "MUN_data"
    And I click "Save" button
    Then "A new Municipality has been added" message is displayed
    And I close displayed dialog

  @TC12600 @admin @axe
  Scenario Outline: P&V-MUN01-FTC02 - (AA) The system displays a validation error when attempting to create a municipality with missing required fields
    When I click "New Municipality" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_Mun_test"
    When I fill municipality without "<missingField>" value
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | missingField  |
      | Name          |
      | Region        |
      | Min Latitude  |
      | Max Latitude  |
      | Min Longitude |
      | Max Longitude |


  @TC12601 @admin
  Scenario Outline: P&V-MUN01-FTC03 - The system displays a validation error when attempting to create a municipality with invalid fields
    When I click "New Municipality" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "MUN_test"
    When I fill invalid boundary information for municipality field "<invalidField>"
    Then error message "Invalid value" appear for field

    Examples:
      | invalidField  |
      | Min Latitude  |
      | Max Latitude  |
      | Min Longitude |
      | Max Longitude |

  @TC12602 @admin
  Scenario: P&V-MUN01-FTC04 - The system handles a database error during the municipality creation process
    When I click "New Municipality" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_Mun"
    And municipality connection to database is unavailable
    And I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field

  @TC12603 @admin
  Scenario: P&V-MUN01-FTC05 - The system does not create a new municipality when the creation is cancelled
    When I click "New Municipality" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_Mun1"
    And I click "Cancel" button
    Then "A new Municipality has been added" message is not displayed


  @TC12604 @admin
  Scenario: P&V-MUN01-FTC06 - The system does not allow creating a municipality with an already existing name
    When I click "New Municipality" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_duplicate"
    And I click "Save" button
    When I click "New Municipality" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_duplicate"
    Then error message "Municipality name already exists" appear for field


