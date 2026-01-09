# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TP12611 @TS12624 @mode:serial @technician @webGL
Feature: [P&V-REP03] Delete a report

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"

  Scenario: Precondition - Create a map for reports - delete
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name              | Description | Scope Type | Map Style Information |
      | Map_report_delete | test        | Public     | BaseLayer             |
    And I add plots in map with:
      | DataLayers  | Plot         |
      | AT_Test_bar | Map_test_bar |
      | AT_Test_pie | Map_test_pie |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And plot icon is visible on map
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  @precondition
  Scenario Outline: Precondition - Create a report to be deleted
    And I open more "Map_report_delete" in maps
    And I click "Reports" menu item
    And I click "Create Report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Name   | Description                  | Scope  |
      | <name> | Test report for map analysis | Public |
    And I add layers in report with:
      | Name   |
      | Pinkie |
    And I add plots in report with:
      | Name         |
      | Map_test_bar |
      | Map_test_pie |
    And I set frequency to:
      | Frequency  | One Time |
      | Start Date | Tomorrow |
      | Time       | Now      |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new report has been added" message is displayed
    And the new report "<name>" is listed in available reports

    Examples:
      | name       |
      | DEL_Report |


  @TC12821
  Scenario: P&V-REP03-FTC02 - The system displays a deletion error when trying to delete a report still being used
    And I open more "Map_report_delete" in maps
    And I click "Reports" menu item
    And I open more "DEL_Report" in table
    When I click "Delete" menu item
    And reports are unavailable
    And I click "Yes, Delete" button
    Then error message "Error deleting report" appear


  @TC12822
  Scenario: P&V-REP03-FTC03 - The system does not delete a report when the deletion is cancelled
    And I open more "Map_report_delete" in maps
    And I click "Reports" menu item
    And I open more "DEL_Report" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "The report has been deleted" message is not displayed


  @TC12820
  Scenario: P&V-REP03-FTC01 - The system successfully deleted the report
    And I open more "Map_report_delete" in maps
    And I click "Reports" menu item
    And I open more "DEL_Report" in table
    When I click "Delete" menu item
    And I click "Yes, Delete" button
    Then "Report deleted successfully" message is displayed
