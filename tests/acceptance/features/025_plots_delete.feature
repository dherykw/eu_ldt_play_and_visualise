# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12709 @TP12520 @mode:serial @technician
Feature: [P&V-PLO03] Delete a plot (ID: 12709)

  Background:
    Given I am logged in as technician
    And I navigate to "Data Layers"

  @precondition
  Scenario: Precondition - Create a plot to be deleted
    And I filter data with "AT_Test_plots_delete"
    And I open more "AT_Test_plots_delete" in table
    And I click "Plots" menu item
    And I click "Create" button
    Then a form to add a new plot is displayed
    When I choose "Bar Diagram" in plot type
    Then specific plot configuration options for "Bar Diagram" are displayed
    When I fill general plot details:
      | Name     | Association Type |
      | DEL_Plot | Layer            |
    And I configure plot options:
      | Option       | Value       |
      | X Axis Title | X Title     |
      | Y Axis Title | Y Title     |
      | Categories   | Capin |
      | Values       | Pop Other        |
      | Bar style    | Horizontal  |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then I should see success message
    And the new plot "DEL_Plot" is listed in available plots


  @TC12711
  Scenario: P&V-DAT03-FTC02 - The system displays a deletion error when trying to delete a plot still being used by a map or a report
    And I filter data with "AT_Test_plots_delete"
    And I open more "AT_Test_plots_delete" in table
    And I click "Plots" menu item
    And I open more "DEL_Plot" in table
    When I click "Delete" menu item
    And plots delete is unavailable
    And I click "Yes, delete" button
    Then error alert message "Error deleting plot" appear


  @TC12712
  Scenario: P&V-DAT03-FTC03 - The system does not delete a plot when the deletion is cancelled
    And I filter data with "AT_Test_plots_delete"
    And I open more "AT_Test_plots_delete" in table
    And I click "Plots" menu item
    And I open more "DEL_Plot" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "The plot has been deleted" message is not displayed


  @TC12710
  Scenario: P&V-DAT03-FTC01 - The system successfully deleted the plot
    And I filter data with "AT_Test_plots_delete"
    And I wait for 2 seconds
    And I open more "AT_Test_plots_delete" in table
    And I click "Plots" menu item
    And I open more "DEL_Plot" in table
    When I click "Delete" menu item
    And I click "Yes, delete" button
    Then "Plot deleted successfully" message is displayed
