@TS12690 @TP12521 @mode:serial @technician
Feature: [P&V-PLO02] Modify the configuration of an existing plot for a data layer (ID: 12690)

  Background:
    Given I am logged in as technician
    And I navigate to "Data Layers"

  @precondition
  Scenario: Precondition - Create a plot to be modify
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Edit" menu item
    And I click "Create new plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar diagram" in "Plot type"
    Then specific configuration options for "Bar diagram" are displayed
    When I fill general plot details:
      | Plot Name | Association Type | Associated With |
      | Edit_Plot  | Layer            | UCS_Test        |
    And I configure plot options:
      | Option          | Value       |
      | Example setting | Example val |
    And I click "Save" button
    Then the plot form is valid
    And "A new plot has been added" message is displayed
    And I am redirected to "Plots"
    And the new plot "DEL_Plot" is listed in available plots

  @TC12694
  Scenario: P&V-PLO02-FTC01 - The technician successfully modifies an existing plot for a data layer (happy path)
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Edit" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    Then a form to edit a plot is displayed
    When I fill general plot details:
      | Plot Name  | Association Type | Associated With |
      | UCS_Bar_plot_edited | Layer | UCS_Test |
    And I configure plot options:
      | Option          | Value           |
      | Example setting | New example val |
    And I click "Save" button
    Then the plot form is valid
    And "The plot has been updated" message is displayed
    And the new plot "UCS_Bar_plot_edited" is listed in available plots


  @TC12695
  Scenario Outline: P&V-PLO02-FTC02 - The system displays a validation error when attempting to modify a plot with missing required fields
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Edit" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    Then a form to edit a plot is displayed
    When I fill general plot details:
      | Plot Name  | Association Type | Associated With |
      | <newName>  | <association>    | <associatedTo>  |
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | newName | association | associatedTo |
      |         | Layer       | UCS_Test     |
      | Edit_1  |             | UCS_Test     |
      | Edit_2  | Layer       |              |


  @TC12696
  Scenario: P&V-PLO02-FTC03 - The system throws an error when it saves the modified plot
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Edit" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    Then a form to edit a plot is displayed
    When I fill general plot details:
      | Plot Name  | Association Type | Associated With |
      | UCS_Bar_plot_API | Layer | UCS_Test |
    And plots are unavailable
    And I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field



  @TC12697
  Scenario: P&V-PLO02-FTC04 - The system does not modify a plot when the modification is cancelled
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Edit" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    Then a form to edit a plot is displayed
    When I fill general plot details:
      | Plot Name            | Association Type | Associated With |
      | UCS_Bar_plot_Cancel | Layer            | UCS_Test        |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "The plot has been updated" message is not displayed


  @TC12698
  Scenario: P&V-PLO02-FTC05 - The system does not allow modifying a plot with an already existing name for that data layer
    And I filter data with "AT_Test_plots_edit"
    And I open more "AT_Test_plots_edit" in table
    And I click "Edit" menu item
    And I open more "Edit_Plot" in table
    And I click "Edit" menu item
    Then a form to edit a plot is displayed
    When I fill general plot details:
      | Plot Name           | Association Type | Associated With |
      | UCS_Bar_plot_edited | Layer            | UCS_Test        |
    And I click "Save" button
    Then error message "Plot name already exists" appear for field
