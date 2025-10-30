# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12680 @TP12520 @mode:serial @technician
Feature: [P&V-PLO01] Create and configure a new plot for a data layer (ID: 12680)

  Background:
    Given I am logged in as technician
    And I navigate to "Data Layers"

  @TC12684
  Scenario: P&V-PLOT01-FTC04 - The technician creates a new Bar Diagram plot for a data layer
    And I filter data with "AT_Test_bar"
    And I open more "AT_Test_bar" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar Diagram" in plot type
    Then specific plot configuration options for "Bar Diagram" are displayed
    When I fill general plot details:
      | Name         | Association Type |
      | UCS_Bar_plot | Layer            |
    And I configure plot options:
      | Option       | Value       |
      | X Axis Title | 1           |
      | Y Axis Title | 2           |
      | Categories   | Building Id |
      | Values       | Cost        |
      | Bar style    | Horizontal  |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new plot has been added" message is displayed
    And the new plot "UCS_Bar_plot" is listed in available plots

  @TC12685
  Scenario: P&V-PLOT01-FTC04 - The technician creates a new Pie Chart plot for a data layer
    And I filter data with "AT_Test_pie"
    And I open more "AT_Test_pie" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Pie Chart" in plot type
    Then specific plot configuration options for "Pie Chart" are displayed
    When I fill general plot details:
      | Name         | Association Type |
      | UCS_Pie_plot | Element          |
    And I configure plot options:
      | Option     | Value       |
      | Categories | Building Id |
      | Values     | Cost        |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new plot has been added" message is displayed
    And the new plot "UCS_Pie_plot" is listed in available plots

  @TC12686
  Scenario: P&V-PLOT01-FTC04 - The technician creates a new Histogram plot for a data layer
    And I filter data with "AT_Test_his"
    And I open more "AT_Test_his" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Histogram" in plot type
    Then specific plot configuration options for "Histogram" are displayed
    When I fill general plot details:
      | Name          | Association Type |
      | UCS_Hist_plot | Scenario         |
    And I configure plot options:
      | Option          | Value              |
      | X Axis Title    | 1                  |
      | Y Axis Title    | 2                  |
      | Histogram Style | Vertical           |
      | Histogram Type  | Absolute Frequency |
      | Values          | Cost               |
      | Interval        | 1                  |
      | Min Value       | 7                  |
      | Max Value       | 8                  |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new plot has been added" message is displayed
    And the new plot "UCS_Hist_plot" is listed in available plots

  @TC12687
  Scenario: P&V-PLOT01-FTC04 - The technician creates a new Scatter Plot plot for a data layer
    And I filter data with "AT_Test_sca"
    And I open more "AT_Test_sca" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Scatter Plot" in plot type
    Then specific plot configuration options for "Scatter Plot" are displayed
    When I fill general plot details:
      | Name             | Association Type |
      | UCS_Scatter_plot | Layer            |
    And I configure plot options:
      | Option       | Value       |
      | X Axis Title | 1           |
      | Y Axis Title | 2           |
      | X Axis       | Building Id |
      | Y Axis       | Cost        |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new plot has been added" message is displayed
    And the new plot "UCS_Scatter_plot" is listed in available plots

  @TC12688
  Scenario: P&V-PLOT01-FTC04 - The technician creates a new Time Series Plot plot for a data layer
    And I filter data with "AT_Test_tim"
    And I open more "AT_Test_tim" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Time Series Plot" in plot type
    Then specific plot configuration options for "Time Series Plot" are displayed
    When I fill general plot details:
      | Name          | Association Type |
      | UCS_Time_plot | Element          |
    And I configure plot options:
      | Option       | Value |
      | X Axis Title | 1     |
      | Y Axis Title | 2     |
      | Categories   | Building Id     |
      | Values       | Cost     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new plot has been added" message is displayed
    And the new plot "UCS_Time_plot" is listed in available plots


  @TC12689
  Scenario Outline: P&V-PLO01-FTC09 - The system displays a validation error when attempting to create a plot with missing required fields
    And I filter data with "AT_Test"
    And I open more "AT_Test" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar Diagram" in plot type
    Then specific plot configuration options for "Bar Diagram" are displayed
    When I fill general plot details:
      | Name       | Association Type |
      | <plotName> | Layer            |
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
      | plotName        | XAxisTitle | YAxisTitle | Categories  | Values | BarType    |
      |                 | XAxisTitle | YAxisTitle | Building Id | Cost   | Horizontal |
      | FTC02_no_assoc  |            | YAxisTitle | Building Id | Cost   | Horizontal |
      | FTC02_no_target | XAxisTitle |            | Building Id | Cost   | Horizontal |
      | FTC02_no_target | XAxisTitle | YAxisTitle |             | Cost   | Horizontal |
      | FTC02_no_target | XAxisTitle | YAxisTitle | Building Id |        | Horizontal |
      | FTC02_no_target | XAxisTitle | YAxisTitle | Building Id | Cost   |            |


  @TC12693
  Scenario: P&V-PLO01-FTC13 - The system throws an error when it saves the changes.
    And I filter data with "AT_Test"
    And I open more "AT_Test" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Pie Chart" in plot type
    Then specific plot configuration options for "Pie Chart" are displayed
    When I fill general plot details:
      | Name            | Association Type |
      | FTC03_API_error | Layer            |
    And I configure plot options:
      | Option     | Value       |
      | Categories | Building Id |
      | Values     | Cost        |
    And plots are unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field


  @TC12691
  Scenario: P&V-PLO01-FTC11 - The system does not create a new plot when the creation is cancelled
    And I filter data with "AT_Test"
    And I open more "AT_Test" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar Diagram" in plot type
    Then specific plot configuration options for "Bar Diagram" are displayed
    When I fill general plot details:
      | Name         | Association Type |
      | FTC04_Cancel | Layer            |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "A new plot has been added" message is not displayed


  @TC12692
  Scenario: P&V-PLO01-FTC12 - The system does not allow creating a plot with an already existing name for that data layer
    And I filter data with "AT_Test_bar"
    And I open more "AT_Test_bar" in table
    And I click "Plots" menu item
    And I click "New plot" button
    Then a form to add a new plot is displayed
    When I choose "Pie Chart" in plot type
    Then specific plot configuration options for "Pie Chart" are displayed
    When I fill general plot details:
      | Name         | Association Type |
      | UCS_Bar_plot | Layer            |
    And I configure plot options:
      | Option     | Value       |
      | Categories | Building Id |
      | Values     | Cost        |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Plot name already exists" appear for field
