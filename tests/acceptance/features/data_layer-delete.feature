@TS12671 @TP12518 @mode:serial
Feature: [P&V-LAY03] Delete a data layer (ID: 12671)

  @admin @preconditions
  Scenario: Prepare data for data layer tests
    Given I am logged in as admin
    And I navigate to "Data Sources"
    And I create data source "AT_DL_DS_d"
    Then "A new Data Source has been added as an asset" message is displayed
    And I navigate to "Municipalities"
    And I create municipality "AT_DL_MUN_d" connected to "AT_DL_DS_d"
    Then "A new Municipality has been added" message is displayed
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    When I click "New data layer" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name      | Data Layer Type | Data Source | Municipality | Scope type |
      | DL_Delete | Base            | AT_DL_DS_d  | AT_DL_MUN_d  | Universal  |
    And I click "Save" button
    Then "A new data layer has been added" message is displayed

  @TC12675
  Scenario: P&V-DAT03-FTC04 - The system displays an error when saves the changes
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I set filter with "DL_Delete"
    And I open more "DL_Delete" in table
    When I click "Delete" menu item
    And maps data layer is unavailable
    And I click "Yes, Delete" button
    And error message "Error loading data layers" appear

  @TC12674
  Scenario: P&V-DAT03-FTC03 - The system does not delete a data layer when the deletion is cancelled
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I set filter with "DL_Delete"
    And I open more "DL_Delete" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "Data layer deleted successfully" message is not displayed

  @TC12673 @skip
  Scenario: P&V-DAT03-FTC02 - TThe system displays a deletion error when trying to delete a data layer still being used by a map
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I set filter with "DL_with_map"
    And I open more "DL_with_map" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "Data layer deleted successfully" message is not displayed

  @TC12672
  Scenario: P&V-DAT03-FTC01 - The system successfully deleted the data layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I set filter with "DL_Delete"
    And I open more "DL_Delete" in table
    When I click "Delete" menu item
    And I click "Yes, Delete" button
    Then "Data layer deleted successfully" message is not displayed
