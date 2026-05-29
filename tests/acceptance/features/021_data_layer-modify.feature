# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12647 @TP12518 @mode:serial
Feature: [P&V-LAY02] Modify the configuration of a data layer (ID: 12659)

  @TC12648 @TC12649 @TC12650 @TC12651 @TC12652 @technician
  Scenario Outline: P&V-LAY01-<Test> - (AA)  The system successfully creates a new base data layer with valid data
    Given I am logged in as technician
    And I navigate to "Data Layers"
    When I click "Create" button
    Then a form to add a new data layer is displayed
    When I fill required fields for data layer:
      | Name   | Data Layer Type | Data Source  | Interval   |
      | <Test> | <layerType>     | AT_DS_layers | <interval> |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new data layer has been added" message is displayed

    Examples:
      | Test  | layerType | interval |
      | FTC01 | Base      |          |
      | FTC02 | Static    |          |
      | FTC03 | Scheduled | 1        |
      | FTC05 | Real time |          |

  @TC12660 @TC12661 @TC12662 @TC12663 @TC12664 @technician
  Scenario Outline: P&V-LAY02-<Test> - The system successfully modified a base data layer with valid data
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I filter data with "<Test>"
    And I wait for 1 seconds
    And I open more "<Test>" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name   | Data Layer Type | Interval   |
      | <Test> | <layerType>     | <interval> |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Data layer updated successfully" message is displayed

    Examples:
      | Test  | layerType | interval |
      | FTC01 | Static    |          |
      | FTC02 | Scheduled | 1        |
      | FTC03 | Real time |          |
      | FTC05 | Base      |          |

  @TC12665 @technician
  Scenario Outline: P&V-LAY02-FTC06 - The system displays a validation error when attempting to modify a data layer with missing required fields
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I filter data with "FTC01"
    And I open more "FTC01" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name   | Data Source   | Data Layer Type | Interval   |
      | <name> | <dataSources> | Scheduled       | <interval> |
    Then error message "This field is required" appear for required field

    Examples:
      | name    | dataSources    | interval |
      |         | AT_DS_layers_m | 1        |
      | FTC06_1 |                | 1        |
      | FTC06_1 | AT_DS_layers_m |          |

  @TC12667 @technician
  Scenario: P&V-LAY02-FTC08 - The system handles a data source error during the data layer modification process
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I filter data with "FTC01"
    And I open more "FTC01" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name  | Data Layer Type |
      | FTC08 | Base            |
    And maps data layer is unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Error processing the request on the server. Please try again later" appear for field

  @TC12656 @technician
  Scenario: P&V-LAY02-FTC09 - The system does not modify a new data layer when the modification is cancelled
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I filter data with "FTC01"
    And I open more "FTC01" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name  | Data Layer Type |
      | FTC08 | Base            |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "Data layer updated successfully" message is not displayed

  @TC12657 @technician
  Scenario: P&V-LAY02-FTC10 - The system displays a validation error when trying to modify a data layer into one that already exists
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I filter data with "FTC01"
    And I open more "FTC01" in table
    And I click "Edit" menu item
    When I fill required fields for data layer:
      | Name  | Data Layer Type |
      | FTC02 | Base            |
    Then error message "Data Layer name already exists" appear for field


