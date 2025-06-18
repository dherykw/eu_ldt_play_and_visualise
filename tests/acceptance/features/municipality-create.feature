@TS12598 @TP12512 @skip
Feature: [P&V-MUN01] Create and configure a new municipality


  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"
    When I click "Create Municipality" button
    Then a form to add a new municipality is displayed

  @TC12599 @admin
  Scenario: P&V-MUN01-FTC01 - The system successfully creates a new municipality with valid data
    When I fill required fields for municipality "AT_Mun"
    And I click "Save" button
    Then "A new Municipality has been added as an asset" message is displayed
    And new "AT_Mun" municipality is displayed in list

  @TC12600 @admin
  Scenario Outline: P&V-MUN01-FTC02 - The system displays a validation error when attempting to create a municipality with missing required fields
    When I fill municipality without "<missingField>" value
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | missingField      |
      | Name              |
      | Region            |
      | Data Source       |
      | Minimum Latitude  |
      | Maximum Latitude  |
      | Minimum Longitude |
      | Maximum Longitude |


  @TC12601 @admin
  Scenario Outline: P&V-MUN01-FTC03 - The system displays a validation error when attempting to create a municipality with invalid fields
    When I fill municipality with "<invalidField>" invalid value
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | invalidField      |
      | Name              |
      | Region            |
      | Data Source       |
      | Minimum Latitude  |
      | Maximum Latitude  |
      | Minimum Longitude |
      | Maximum Longitude |

  @TC12602 @admin
  Scenario: P&V-MUN01-FTC04 - The system handles a database error during the municipality creation process
    When I fill required fields for municipality "AT_Mun"
    And municipality connection to database is unavailable
    And I click "Save" button
    Then error message "Error" appear

  @TC12603 @admin
  Scenario: P&V-MUN01-FTC05 - The system does not create a new municipality when the creation is cancelled
    When I fill required fields for municipality "AT_Mun"
    And I click "Cancel" button
    Then "A new Municipality has been added as an asset" message is not displayed


  @TC12604 @admin
  Scenario: P&V-MUN01-FTC06 - The system does not allow creating a municipality with an already existing name
    When I fill required fields for municipality "AT_Mun"
    And I click "Save" button
    Then "The municipality already exists." message is displayed

