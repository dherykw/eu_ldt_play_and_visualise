# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12585 @TP12536 @mode:serial
Feature: [P&V-DAT03] Delete a data source

  Background:
    Given I am logged in as admin
    And I navigate to "Data Source"

  @TC12586 @admin
  Scenario: P&V-DAT03-FTC01 - The system successfully deleted the data source
    And I create data source for deletion tests
    And I filter data source with "AT_del"
    When I open more "AT_del" data source
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Yes, delete" button
    Then "Data Source deleted successfully" message is displayed
    And "AT_del" data source is removed from list

  @TC12588 @admin
  Scenario: P&V-DAT03-FTC03 - The system does not delete a data source when the deletion is cancelled
    And I create data source for deletion tests
    And I filter data source with "AT_del"
    When I open more "AT_del" data source
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Cancel" button
    Then "AT_del" data source is not removed from list

  @TC12589 @admin
  Scenario: P&V-DAT03-FTC04 - The system does not save the changes while error appear
    And I create data source for deletion tests
    And I filter data source with "AT_del"
    When I open more "AT_del" data source
    And I click "Delete" menu item
    Then I can see delete dialog
    When data source is unavailable
    And I click "Yes, delete" button
    Then error alert message "Error deleting Data Source" appear

  @TODO
  Scenario: P&V-DATxx-FTCxx- The system successfully deleted the data source with associated elements
    And I filter data source with "Data Platform Building"
    When I open more "Data Platform Building" data source
    And I click "Delete" menu item
    Then I can see delete Data Source with associated elements
    When I click "Yes, delete" button
    Then "Data Source deleted successfully" message is displayed

  @TODO
  Scenario: P&V-DATxx-FTCxx- The system display information about all associated elements
    And I filter data source with "AT_Populated_places"
    When I open more "AT_Populated_places" data source
    And I click "Delete" menu item
    Then I can see delete Data Source with associated elements
    And I can see rows with details of associated elements types:
      | Type        | Action       |
      | Data Source | Remove       |
      | Data Layer  | Remove       |
      | Plot        | Remove       |
      | Map         | Disassociate |
      | Report      | Disassociate |

