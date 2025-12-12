# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12747 @TP12714 @mode:serial @tech
Feature: [P&V-MAP08] Delete a map (ID: 12747)

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"

  @precondition
  Scenario: Create Map for deletion
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name      | Description | Scope Type | Map Style Information |Municipalities       |
      | FTC01-del | test        | Private    | Liberty_layer         |MUN_Populated_places |
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then I should see success message

  @TC12751
  Scenario: P&V-MAP11-FTC04 - The system throws an error when saves the changes
    And I open more "FTC01-del" in maps
    When I click "Delete" menu item
    And maps are unavailable
    And I click "Yes, Delete" button
    And error message "Error loading the map" appear

  @TC12750
  Scenario: P&V-MAP11-FTC03 - The system does not delete a map when the deletion is cancelled
    And I open more "FTC01-del" in maps
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "Map deleted successfully" message is not displayed

  @TC12749 @skip #TODO
  Scenario: P&V-MAP11-FTC02 - The system displays a deletion error when trying to delete a map still being used by a report
    And I open more "FTC01-del-report" in maps
    When I click "Delete" menu item
    And I click "Yes, Delete" button
    Then "Map deleted successfully" message is not displayed

  @TC12748
  Scenario: P&V-MAP11-FTC01 - The system successfully deleted the map
    And I open more "FTC01-del" in maps
    When I click "Delete" menu item
    And I click "Yes, Delete" button
    Then "Map deleted successfully" message is displayed
