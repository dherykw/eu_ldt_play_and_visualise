@TS12605 @TP12512 @skip @mode:serial
Feature: [P&V-MUN02] Modify the configuration of a municipality

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"
    And I open more "AT_Edit_P" municipality
    And I click "Edit" menu item
    Then a form to edit municipality is displayed

  @TC12606
  Scenario: P&V-MUN02-FTC01 - The system successfully saves the updated municipality with valid data
    When I fill required fields for municipality "AT_Mun_edited"
    And I click "Save" button
    Then "AT_Mun_edited" municipality is displayed in list

  @TC12607
  Scenario Outline: P&V-MUN02-FTC02 - The system displays a validation error when attempting to modify a municipality with missing required fields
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


  @TC12608
  Scenario Outline: P&V-MUN02-FTC03 - The system displays a validation error when attempting to modify a municipality with invalid fields
    When I fill municipality with "<invalidField>" invalid value
    And I click "Save" button
    Then error message "<ErrorMessage>" appear

    Examples:
      | invalidField      |
      | Name              |
      | Region            |
      | Minimum Latitude  |
      | Maximum Latitude  |
      | Minimum Longitude |
      | Maximum Longitude |

  @TC12609
  Scenario: P&V-MUN02-FTC04 - The system handles a database error during the municipality modification process
    When I fill required fields for municipality "AT_Mun_edited"
    And municipality connection to database is unavailable
    And I click "Save" button
    Then error message "Error" appear

  @TC12610
  Scenario: P&V-MUN02-FTC05 - The system does not save the municipality changes when the modification is cancelled
    When I fill required fields for municipality "AT_Mun_edited"
    And I click "Cancel" button
    Then I can see Cancel dialog

  @TC12611
  Scenario: P&V-MUN02-FTC06 - The system does not allow modifying a municipality name to match an already existing name
    When I fill required fields for municipality "AT_Mun_edited"
    And I click "Save" button
    Then error message "The municipality already exists." appear

