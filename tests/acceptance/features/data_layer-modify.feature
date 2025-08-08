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

  @TC12660 @TC12661 @TC12662 @TC12663 @TC12664 @technician @only
  Scenario Outline: P&V-LAY02-<Test> - The system successfully modified a base data layer with valid data
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I open more "<Test>" in table
    And I click "Edit" menu item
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

  @TC12665 @technician
  Scenario Outline: P&V-LAY02-FTC06 - The system displays a validation error when attempting to modify a data layer with missing required fields
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I open more "FTC01" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name   | Data Source   | Municipality   |
      | <name> | <dataSources> | <municipality> |
    And I click "Save" button
    Then error message "This field is required" appear for required field


    Examples:
      | name    | dataSources | municipality |
      |         | AT_DL_DS_m  | AT_DL_MUN_m  |
      | FTC06_1 |             | AT_DL_MUN_m  |
      | FTC06_2 | AT_DL_DS_m  |              |

  @TC12667 @technician
  Scenario: P&V-LAY02-FTC08 - The system handles a data source error during the data layer modification process
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I open more "FTC01" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name  | Data Layer Type |
      | FTC08 | Base            |
    And maps data layer is unavailable
    And I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field

  @TC12656 @technician
  Scenario: P&V-LAY02-FTC09 - The system does not modify a new data layer when the modification is cancelled
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I open more "FTC01" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name  | Data Layer Type |
      | FTC08 | Base            |
    And I click "Cancel" button
    Then "Data layer updated successfully" message is not displayed

  @TC12657 @technician
  Scenario: P&V-LAY02-FTC10 - The system displays a validation error when trying to modify a data layer into one that already exists
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Data Layers"
    And I open more "FTC01" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name  | Data Layer Type |
      | FTC02 | Base            |
    And I click "Save" button
    Then error message "Data Layer name already exists" appear for field


