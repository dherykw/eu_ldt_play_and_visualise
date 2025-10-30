@TS12690 @TP12521 @mode:serial @technician
Feature: [P&V-PLO02] Modify the configuration of an existing plot for a data layer (ID: 12690)

  Background:
    Given I am logged in as technician
    And I navigate to "Data Layers"

  @precondition
  Scenario Outline: Precondition - Create a plot to be modify
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar Diagram" in plot type
    Then specific plot configuration options for "Bar Diagram" are displayed
    When I fill general plot details:
      | Name   | Association Type |
      | <name> | Layer            |
    And I configure plot options:
      | Option       | Value       |
      | X Axis Title | X Title     |
      | Y Axis Title | Y Title     |
      | Categories   | Building Id |
      | Values       | Cost        |
      | Bar style    | Horizontal  |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new plot has been added" message is displayed
    And the new plot "Edit_Plot" is listed in available plots

    Examples:
      | name            |
      | Edit_Plot       |
      | Duplicated_Plot |


  @TC12695
  Scenario Outline: P&V-PLO02-FTC02 - The system displays a validation error when attempting to modify a plot with missing required fields
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Plots" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    When I fill general plot details:
      | Name      | Association Type |
      | <newName> | <association>    |
    And I configure plot options:
      | Option       | Value        |
      | X Axis Title | <XAxisTitle> |
      | Y Axis Title | <YAxisTitle> |
      | Categories   | <Categories> |
      | Values       | <Values>     |
      | Bar style    | <BarType>    |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | newName | association | XAxisTitle | YAxisTitle | Categories  | Values      | BarType    |
      |         | Layer       | XAxisTitle | YAxisTitle | Building Id | Initial Co2 | Horizontal |
      | Edit_1  |             | XAxisTitle | YAxisTitle | Building Id | Initial Co2 | Horizontal |
      | Edit_1  | Layer       |            | YAxisTitle | Building Id | Initial Co2 | Horizontal |
      | Edit_1  | Layer       | XAxisTitle |            | Building Id | Initial Co2 | Horizontal |
      | Edit_1  | Layer       | XAxisTitle | YAxisTitle |             | Initial Co2 | Horizontal |
      | Edit_1  | Layer       | XAxisTitle | YAxisTitle | Building Id | Cost        | Horizontal |
      | Edit_1  | Layer       | XAxisTitle | YAxisTitle | Building Id | Initial Co2 |            |


  @TC12696
  Scenario: P&V-PLO02-FTC03 - The system throws an error when it saves the modified plot
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Plots" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    When I fill general plot details:
      | Name             | Association Type |
      | UCS_Bar_plot_API | Layer            |
    And I configure plot options:
      | Option       | Value       |
      | X Axis Title | X Title     |
      | Y Axis Title | Y Title     |
      | Categories   | Building Id |
      | Values       | Cost        |
      | Bar style    | Horizontal  |
    And plots are unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field


  @TC12697
  Scenario: P&V-PLO02-FTC04 - The system does not modify a plot when the modification is cancelled
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Plots" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    When I fill general plot details:
      | Name                | Association Type |
      | UCS_Bar_plot_Cancel | Layer            |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "The plot has been updated" message is not displayed


  @TC12698
  Scenario: P&V-PLO02-FTC05 - The system does not allow modifying a plot with an already existing name for that data layer
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Plots" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    When I fill general plot details:
      | Name            |
      | Duplicated_Plot |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Plot name already exists" appear for field


  @TC12694
  Scenario: P&V-PLO02-FTC01 - The technician successfully modifies an existing plot for a data layer (happy path)
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Plots" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    When I fill general plot details:
      | Name                | Association Type |
      | UCS_Bar_plot_edited | Layer            |
    And I configure plot options:
      | Option       | Value          |
      | X Axis Title | X Title Edited |
      | Y Axis Title | Y Title Edited |
      | Categories   | Quadkey        |
      | Values       | Building Id    |
      | Bar style    | Horizontal     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Plot updated successfully" message is displayed
    And the new plot "UCS_Bar_plot_edited" is listed in available plots
