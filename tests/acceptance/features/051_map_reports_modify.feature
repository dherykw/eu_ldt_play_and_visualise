# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12810 @TP12810 @mode:serial @technician
Feature: [P&V-REP02] Modify the configuration of an existing report for a map

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"
    And I open more "PLOT_01" in maps
    And I click "Reports" menu item

  @precondition
  Scenario Outline: Precondition - Create a report to be modified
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
      | Start Date | Today    |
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
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    When I fill general report details:
      | Report Name  | Report Description  | Report Scope  |
      | <reportName> | <reportDescription> | <reportScope> |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | reportName     | reportDescription |
      |                | Description       |
      | FTC02_no_desc  |                   |


  @TC12812
  Scenario: P&V-REP02-FTC03 - The system throws an error when it saves the modified report
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    When I fill general report details:
      | Report Name          | Report Description | Report Scope |
      | UCS_Report_API_error | API Error Test     | Full Map     |
    And reports are unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field


  @TC12813
  Scenario: P&V-REP02-FTC04 - The system does not modify a report when the modification is cancelled
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    When I fill general report details:
      | Report Name       | Report Description |
      | UCS_Report_Cancel | Cancel Test        |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "The report has been updated" message is not displayed


  @TC12814
  Scenario: P&V-REP02-FTC05 - The system does not allow modifying a report with an already existing name for that map
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    When I fill general report details:
      | Report Name       |
      | Duplicated_Report |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Report name already exists" appear for field


  @TC12810
  Scenario: P&V-REP02-FTC01 - The technician successfully modifies an existing report for a map (happy path)
    And I open more "Edit_Report" in table
    And I click "Edit" menu item
    When I fill general report details:
      | Report Name       | Report Description   | Report Scope  |
      | UCS_Report_edited | Modified description | Selected Area |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Report updated successfully" message is displayed
    And the new report "UCS_Report_edited" is listed in available reports
