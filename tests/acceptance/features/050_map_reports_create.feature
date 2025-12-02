# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12800 @TP12800 @mode:serial @technician @only
Feature: [P&V-REP01] Create and configure a new report for a map

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"
    And I open more "PLOT_01" in maps
    And I click "Reports" menu item

  @TC12801 @axe
  Scenario: P&V-REP01-FTC01 - The technician creates a new report for a map
    And I click "Create Report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Name        | Description                  | Scope  |
      | Test_Report | Test report for map analysis | Public |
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
#      | Day Of Week  | Monday    |
#      | End Date     | Next Year |
#      | Day Of Month | 1         |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new report has been added" message is displayed
    And the new report "Test_Report" is listed in available reports


  @TC12802
  Scenario Outline: P&V-REP01-FTC02 - The system displays a validation error when attempting to create a report with missing required fields
    And I click "Create Report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Name         | Description         |
      | <reportName> | <reportDescription> |
    And I add layers in report with:
      | Name     |
      | <layers> |
    And I add plots in report with:
      | Name    |
      | <plots> |
    And I set frequency to:
      | Frequency  | One Time |
      | Start Date | <date>   |
      | Time       | <time>   |
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | reportName     | reportDescription | layers | plots        | date  | time |
      |                | Description       | Pinkie | Map_test_bar | Today | now  |
      | FTC02_no_desc  |                   | Pinkie | Map_test_bar | Today | now  |
      | FTC02_no_layer | Description       |        | Map_test_bar | Today | now  |
      | FTC02_no_plot  | Description       | Pinkie |              | Today | now  |
      | FTC02_no_date  | Description       | Pinkie | Map_test_bar |       | now  |
      | FTC02_no_time  | Description       | Pinkie | Map_test_bar | Today |      |


  @TC12803 @only
  Scenario: P&V-REP01-FTC03 - The system throws an error when it saves the changes
    And I click "Create Report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Name            | Description                  | Scope  |
      | FTC03_API_error | Test report for map analysis | Public |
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
    And reports are unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Error saving Report" appear for field


  @TC12804
  Scenario: P&V-REP01-FTC04 - The system does not create a new report when the creation is cancelled
    And I click "Create Report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Name             | Description                  | Scope  |
      | FTC04_API_Cancel | Test report for map analysis | Public |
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
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "A new report has been added" message is not displayed


  @TC12805
  Scenario: P&V-REP01-FTC05 - The system does not allow creating a report with an already existing name for that map
    And I click "Create Report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Name        | Description                  | Scope  |
      | Test_Report | Test report for map analysis | Public |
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
    Then error message "Report name already exists" appear for field
