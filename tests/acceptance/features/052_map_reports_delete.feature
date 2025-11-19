# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12820 @TP12820 @mode:serial @technician
Feature: [P&V-REP03] Delete a report

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"

  @precondition
  Scenario: Precondition - Create a report to be deleted
    And I filter data with "AT_Test_map_delete"
    And I open more "AT_Test_map_delete" in table
    And I click "Reports" menu item
    And I click "New report" button
    Then a form to add a new report is displayed
    When I fill general report details:
      | Report Name | Report Description | Report Scope |
      | DEL_Report  | Report to delete   | Full Map     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new report has been added" message is displayed
    And the new report "DEL_Report" is listed in available reports


  @TC12821
  Scenario: P&V-REP03-FTC02 - The system displays a deletion error when trying to delete a report still being used
    And I filter data with "AT_Test_map_delete"
    And I open more "AT_Test_map_delete" in table
    And I click "Reports" menu item
    And I open more "DEL_Report" in table
    When I click "Delete" menu item
    And reports delete is unavailable
    And I click "Yes, Delete" button
    Then error message "Error deleting report" appear


  @TC12822
  Scenario: P&V-REP03-FTC03 - The system does not delete a report when the deletion is cancelled
    And I filter data with "AT_Test_map_delete"
    And I open more "AT_Test_map_delete" in table
    And I click "Reports" menu item
    And I open more "DEL_Report" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "The report has been deleted" message is not displayed


  @TC12820
  Scenario: P&V-REP03-FTC01 - The system successfully deleted the report
    And I filter data with "AT_Test_map_delete"
    And I open more "AT_Test_map_delete" in table
    And I click "Reports" menu item
    And I open more "DEL_Report" in table
    When I click "Delete" menu item
    And I click "Yes, Delete" button
    Then "Report deleted successfully" message is displayed
