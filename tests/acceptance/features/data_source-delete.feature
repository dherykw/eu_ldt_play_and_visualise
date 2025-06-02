@TS12585 @TP12536
Feature: [P&V-DAT03] Delete a data source

  Background:
    Given I am logged in as admin
    And I navigate to "Data Source"
#    And I set data source mock

  @TC12586 @admin
  Scenario: P&V-DAT03-FTC01 - The system successfully deleted the data source
    When I open more "AT_Platform" data source
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Yes, Delete" button
    Then "Data Source deleted successfully" message is displayed
    And "AT_Platform" data source is removed from list

  @TC12587 @admin @skip
  Scenario: P&V-DAT03-FTC02 - The system displays a deletion error when trying to delete a data source still being used by a data layer
    When I open more "withLayer" data source
    And I click "Delete" menu item
    Then warning dialog "Cannot delete Data Source" appear
#    And "withLayer" data source is not removed from list


  @TC12588 @admin
  Scenario: P&V-DAT03-FTC03 - The system does not delete a data source when the deletion is cancelled
    When I open more "AT_External" data source
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Cancel" button
    Then "AT_External" data source is not removed from list

  @TC12589 @admin
  Scenario: P&V-DAT03-FTC04 - The system does not save the changes while error appear
    When I open more "AT_External" data source
    And I click "Delete" menu item
    Then I can see delete dialog
    When data source is unavailable
    And I click "Delete" button
    Then "AT_External" data source is not removed from list
    And error message "Error deleting Data Source" appear
#    Then error message "Try again later" appear


