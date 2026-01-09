# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TP12611 @TS12624 @mode:serial @technician @webGL
Feature: [P&V-REP02] Modify the configuration of an existing report for a map

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"


  Scenario: Precondition - Create a map for reports - modify
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name    | Description | Scope Type | Map Style Information |
      | Map_report_modify | test        | Public     | BaseLayer             |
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
  Scenario Outline: Precondition - Create a report to be modified
    And I open more "Map_report_modify" in maps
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
      | Start Date | Tomorrow    |
      | Time       | Now      |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new report has been added" message is displayed
    And the new report "<name>" is listed in available reports

    Examples:
      | name              |
      | Edit_Report       |
      | Duplicated_Report |


  @TC12811
  Scenario Outline: P&V-REP02-FTC02 - The system displays a validation error when attempting to modify a report with missing required fields
    And I open more "Map_report_modify" in maps
    And I click "Reports" menu item
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    And I wait for name to have value "Edit_Report" in maps
    When I fill general report details:
      | Name         | Description         |
      | <reportName> | <reportDescription> |
    Then error message "This field is required" appear for required field

    Examples:
      | reportName    | reportDescription |
      |               | Description       |
      | FTC02_no_desc |                   |


  @TC12812
  Scenario: P&V-REP02-FTC03 - The system throws an error when it saves the modified report
    And I open more "Map_report_modify" in maps
    And I click "Reports" menu item
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    And I wait for name to have value "Edit_Report" in maps
    When I fill general report details:
      | Name                 | Description    |
      | UCS_Report_API_error | API Error Test |
    And edit reports are unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Error saving Report" appear for field


  @TC12813
  Scenario: P&V-REP02-FTC04 - The system does not modify a report when the modification is cancelled
    And I open more "Map_report_modify" in maps
    And I click "Reports" menu item
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    And I wait for name to have value "Edit_Report" in maps
    When I fill general report details:
      | Name              | Description |
      | UCS_Report_Cancel | Cancel Test |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "The report has been updated" message is not displayed


  @TC12814
  Scenario: P&V-REP02-FTC05 - The system does not allow modifying a report with an already existing name for that map
    And I open more "Map_report_modify" in maps
    And I click "Reports" menu item
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    And I wait for name to have value "Edit_Report" in maps
    When I fill general report details:
      | Name              |
      | Duplicated_Report |
    And I click "Save" button
    Then error message "Report name already exists" appear for field


  @TC12810
  Scenario: P&V-REP02-FTC01 - The technician successfully modifies an existing report for a map (happy path)
    And I open more "Map_report_modify" in maps
    And I click "Reports" menu item
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    And I wait for name to have value "Edit_Report" in maps
    When I fill general report details:
      | Name              | Description          |
      | UCS_Report_edited | Modified description |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Report updated successfully" message is displayed
    And the new report "UCS_Report_edited" is listed in available reports
