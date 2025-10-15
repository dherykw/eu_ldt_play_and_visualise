@TS12709 @TP12520 @mode:serial @technician
Feature: [P&V-PLO03] Delete a plot (ID: 12709)

  Background:
    Given I am logged in as technician
    And I navigate to "Data Layers"

  @precondition
  Scenario: Precondition - Create a plot to be deleted
    And I filter data with "AT_Test_plots_delete"
    And I open more "AT_Test_plots_delete" in table
    And I click "Edit" menu item
    And I click "Create new plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar diagram" in "Plot type"
    Then specific configuration options for "Bar diagram" are displayed
    When I fill general plot details:
      | Plot Name | Association Type | Associated With |
      | DEL_Plot  | Layer            | UCS_Test        |
    And I configure plot options:
      | Option          | Value       |
      | Example setting | Example val |
    And I click "Save" button
    Then the plot form is valid
    And "A new plot has been added" message is displayed
    And I am redirected to "Plots"
    And the new plot "DEL_Plot" is listed in available plots


  @TC12711
  Scenario: P&V-DAT03-FTC02 - The system displays a deletion error when trying to delete a plot still being used by a map or a report
    And I filter data with "AT_Test_plots_delete"
    And I open more "AT_Test_plots_delete" in table
    And I click "Edit" menu item
    And I open more "DEL_Plot" in table
    When I click "Delete" menu item
    And plots are unavailable
    And I click "Yes, Delete" button
    Then error message "An API error occurred. Please try again later." appear


  @TC12712
  Scenario: P&V-DAT03-FTC03 - The system does not delete a plot when the deletion is cancelled
    And I filter data with "AT_Test_plots_delete"
    And I open more "AT_Test_plots_delete" in table
    And I click "Edit" menu item
    And I open more "DEL_Plot" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "The plot has been deleted" message is not displayed


  @TC12710
  Scenario: P&V-DAT03-FTC01 - The system successfully deleted the plot
    And I filter data with "AT_Test_plots_delete"
    And I open more "AT_Test_plots_delete" in table
    And I click "Edit" menu item
    And I open more "DEL_Plot" in table
    When I click "Delete" menu item
    And I click "Yes, Delete" button
    Then "The plot has been deleted" message is displayed
