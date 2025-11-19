# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12800 @TP12800 @mode:serial @technician @only
Feature: [P&V-REP01] Create and configure a new report for a map

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"

  @TC12801
  Scenario: P&V-REP01-FTC01 - The technician creates a new report for a map
    And I filter data with "AT_Test_map"
    And I open more "AT_Test_map" in table
    And I click "Reports" menu item
    And I click "New report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Report Name     | Report Description           | Report Scope |
      | UCS_Test_Report | Test report for map analysis | Full Map     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new report has been added" message is displayed
    And the new report "UCS_Test_Report" is listed in available reports


  @TC12802
  Scenario Outline: P&V-REP01-FTC02 - The system displays a validation error when attempting to create a report with missing required fields
    And I filter data with "AT_Test_map"
    And I open more "AT_Test_map" in table
    And I click "Reports" menu item
    And I click "New report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Report Name   | Report Description   | Report Scope   |
      | <reportName>  | <reportDescription>  | <reportScope>  |
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | reportName      | reportDescription | reportScope |
      |                 | Description       | Full Map    |
      | FTC02_no_desc   |                   | Full Map    |
      | FTC02_no_scope  | Description       |             |


  @TC12803
  Scenario: P&V-REP01-FTC03 - The system throws an error when it saves the changes
    And I filter data with "AT_Test_map"
    And I open more "AT_Test_map" in table
    And I click "Reports" menu item
    And I click "New report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Report Name         | Report Description | Report Scope |
      | FTC03_API_error     | API Error Test     | Full Map     |
    And reports are unavailable
    And I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field


  @TC12804
  Scenario: P&V-REP01-FTC04 - The system does not create a new report when the creation is cancelled
    And I filter data with "AT_Test_map"
    And I open more "AT_Test_map" in table
    And I click "Reports" menu item
    And I click "New report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Report Name | Report Description | Report Scope |
      | FTC04_Cancel| Cancel Test        | Full Map     |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "A new report has been added" message is not displayed


  @TC12805
  Scenario: P&V-REP01-FTC05 - The system does not allow creating a report with an already existing name for that map
    And I filter data with "AT_Test_map"
    And I open more "AT_Test_map" in table
    And I click "Reports" menu item
    And I click "New report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Report Name     | Report Description | Report Scope |
      | UCS_Test_Report | Duplicate Test     | Full Map     |
    And I click "Save" button
    Then error message "Report name already exists" appear for field
