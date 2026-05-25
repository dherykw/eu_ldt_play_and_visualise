# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
#   Fernando Navarro Páez
@TS12747 @TP12714 @mode:serial
Feature: [P&V-MAP08] Delete a map (ID: 12747)

  Background:
    Given I am logged in as admin
    And I navigate to "Maps"

  @TC12751
  Scenario: P&V-MAP11-FTC04 - The system throws an error when saves the changes
    And I set filter with "testMap1" 
    And I open more "testMap1" in maps
    When I click "Delete" menu item
    And maps are unavailable
    And I click "Yes, delete" button
    And error message "Error processing the request on the server. Please try again later" appear

  @TC12750
  Scenario: P&V-MAP11-FTC03 - The system does not delete a map when the deletion is cancelled
    And I set filter with "testMap1" 
    And I open more "testMap1" in maps
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "Map deleted successfully" message is not displayed

  @TC12749 @axe
  Scenario: P&V-MAP11-FTC02 - The system displays a Delete Map dialog when trying to delete a map still being used by a report
    And I set filter with "testMap2" 
    And I open more "testMap2" in maps
    When I click "Delete" menu item
    Then A "Delete Map" dialog appears with "Report" and "Remove"

  @TC12748
  Scenario: P&V-MAP11-FTC01 - The system successfully deleted the map
    And I set filter with "testMap1" 
    And I open more "testMap1" in maps
    When I click "Delete" menu item
    And I click "Yes, delete" button
    Then "Map deleted successfully" message is displayed
