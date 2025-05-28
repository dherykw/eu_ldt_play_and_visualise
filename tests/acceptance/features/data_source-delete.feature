@TS12585 @TP12536 @skip
Feature: [P&V-DAT03] Delete a data source

  Background:
    Given I am logged in as admin
    And I navigate to "Manage Data Source"

  @TC12586 @admin
  Scenario: P&V-DAT03-FTC01 - The system successfully deleted the data source
    When I open submenu of data "test" data source
    And I click "Delete" button
    Then I can see delete dialog
    When I click "Delete" button
    Then "test" data source is removed from list

  @TC12587 @admin
  Scenario: P&V-DAT03-FTC02 - The system displays a deletion error when trying to delete a data source still being used by a data layer
    When I open submenu of data "withLayer" data source
    And I click "Delete" button
    Then warning message "The data source is being used " appear
    And "withLayer" data source is not removed from list


  @TC12588 @admin
  Scenario: P&V-DAT03-FTC03 - The system does not delete a data source when the deletion is cancelled
    When I open submenu of data "test" data source
    And I click "Delete" button
    Then I can see delete dialog
    When I click "Cancel" button
    Then "test" data source is not removed from list



  @TC12589 @admin
  Scenario: P&V-DAT03-FTC04 - The system does not save the changes
    When I open submenu of data "test" data source
    And I click "Delete" button
    Then I can see delete dialog
    When data source is unavailable
    And I click "Delete" button
    Then "test" data source is not removed from list
    Then error message "Try again later" appear


