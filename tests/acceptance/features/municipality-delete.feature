@TS12643 @TP12512 @skip
Feature: [P&V-MUN06] Delete a municipality (ID: 12643)

  Background:
    Given I am logged in as admin
    And I navigate to "Municipality"

  @TC12644 @admin
  Scenario: P&V-MUN06-FTC01 - The system successfully deleted the municipality and its associated data
    When I open more "AT_Mun_D" municipality
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Yes, Delete" button
    Then "Municipality successfully" message is displayed


  @TC12645 @admin
  Scenario: P&V-MUN06-FTC02 - The system displays a deletion error when the process fails to delete a municipality and its associated data
    When I open more "AT_External" municipality
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Yes, Delete" button
    Then warning dialog "Cannot delete municipality" appear

  @TC12646 @admin
  Scenario: P&V-MUN06-FTC03 - The system does not delete a municipality or its associated data when the deletion is cancelled
    When I open more "AT_External" municipality
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Cancel" button
    Then "AT_External" municipality is not removed from list
