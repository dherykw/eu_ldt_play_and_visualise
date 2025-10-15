@TS12680 @TP12520 @mode:serial @technician
Feature: [P&V-PLO01] Create and configure a new plot for a data layer (ID: 12680)

  Background:
    Given I am logged in as technician
    And I navigate to "Data Layers"

  @TC12684 @TC12685 @TC12686 @TC12687 @TC12688
  Scenario Outline: P&V-PLOT01-FTC04 - The technician creates a new <plotType> plot for a data layer
    And I filter data with "<layerName>"
    And I open more "<layerName>" in table
    And I click "Edit" menu item
    And I click "Create new plot" button
    Then a form to add a new plot is displayed
    When I choose "<plotType>" in "Plot type"
    Then specific configuration options for "<plotType>" are displayed
    When I fill general plot details:
      | Plot Name  | Association Type | Associated With |
      | <plotName> | <association>    | <associatedTo>  |
    And I configure plot options:
      | Option          | Value       |
      | Example setting | Example val |
    And I click "Save" button
    Then the plot form is valid
    And "A new plot has been added" message is displayed
    And I am redirected to "Plots"
    And the new plot "<plotName>" is listed in available plots

    Examples:
      | layerName   | plotName         | association | associatedTo | plotType            |
      | AT_Test_bar | UCS_Bar_plot     | Layer       | UCS_Test     | Bar diagram         |
      | AT_Test_pie | UCS_Pie_plot     | Element     | Element_001  | Pie chart           |
      | AT_Test_his | UCS_Hist_plot    | Scenario    | Scenario_A   | Histogram           |
      | AT_Test_sca | UCS_Scatter_plot | Layer       | UCS_Test     | Scatterplot         |
      | AT_Test_tim | UCS_Time_plot    | Element     | Element_002  | Time-series diagram |


  @TC12689
  Scenario Outline: P&V-PLO01-FTC09 - The system displays a validation error when attempting to create a plot with missing required fields
    And I filter data with "<layerName>"
    And I open more "<layerName>" in table
    And I click "Edit" menu item
    And I click "Create new plot" button
    Then a form to add a new plot is displayed
    When I choose "<plotType>" in "Plot type"
    Then specific configuration options for "<plotType>" are displayed
    When I fill general plot details:
      | Plot Name  | Association Type | Associated With |
      | <plotName> | <association>    | <associatedTo>  |
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | layerName | plotType    | plotName        | association | associatedTo |
      | AT_Test   | Bar diagram |                 | Layer       | UCS_Test     |
      | AT_Test   | Bar diagram | FTC02_no_assoc  |             | UCS_Test     |
      | AT_Test   | Bar diagram | FTC02_no_target | Layer       |              |


  @TC12693
  Scenario: P&V-PLO01-FTC13 - The system throws an error when it saves the changes.
    And I filter data with "AT_Test"
    And I open more "AT_Test" in table
    And I click "Edit" menu item
    And I click "Create new plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar diagram" in "Plot type"
    Then specific configuration options for "Bar diagram" are displayed
    When I fill general plot details:
      | Plot Name       | Association Type | Associated With |
      | FTC03_API_error | Layer            | UCS_Test        |
    And plots are unavailable
    And I click "Save" button
    Then error message "An API error occurred. Please try again later." appear for field


  @TC12691
  Scenario: P&V-PLO01-FTC11 - The system does not create a new plot when the creation is cancelled
    And I filter data with "AT_Test"
    And I open more "AT_Test" in table
    And I click "Edit" menu item
    And I click "Create new plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar diagram" in "Plot type"
    Then specific configuration options for "Bar diagram" are displayed
    When I fill general plot details:
      | Plot Name    | Association Type | Associated With |
      | FTC04_Cancel | Layer            | UCS_Test        |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "A new plot has been added" message is not displayed


  @TC12692
  Scenario: P&V-PLO01-FTC12 - The system does not allow creating a plot with an already existing name for that data layer
    And I filter data with "AT_Test"
    And I open more "AT_Test" in table
    And I click "Edit" menu item
    And I click "Create new plot" button
    Then a form to add a new plot is displayed
    When I choose "Bar diagram" in "Plot type"
    Then specific configuration options for "Bar diagram" are displayed
    When I fill general plot details:
      | Plot Name    | Association Type | Associated With |
      | UCS_Bar_plot | Layer            | UCS_Test        |
    And I click "Save" button
    Then error message "Plot name already exists" appear for field
