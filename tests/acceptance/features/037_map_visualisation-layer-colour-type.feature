# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
Feature: Adding layer with different colour types

  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type Fixed
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name               | Description | Scope Type | Map Style Information |
      | LAY_01-color_fixed | test        | Public     | BaseLayer             |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type By Category
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name                  | Description | Scope Type | Map Style Information |
      | LAY_01-color_category | test        | Public     | BaseLayer             |
    And I add layer in map with:
      | Name     | DataLayers | Type | Field Name | Font             | Color Type  | Color Field Name | Category                          |
      | Airports | Airports   | Text | name       | Noto Sans Italic | By category | location         | {"ramp":"green", "runway":"blue"} |
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type By Category - missing colour field name
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name                  | Description | Scope Type | Map Style Information |
      | LAY_02-color_category | test        | Public     | BaseLayer             |
    And I add layer in map with:
      | Name     | DataLayers | Type | Field Name | Font             | Color Type  | Color Field Name |
      | Airports | Airports   | Text | name       | Noto Sans Italic | By category |                  |
    And I wait for zoom to not change
    Then error message "This field is required" appear for required field


  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type By Value
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name                  | Description | Scope Type | Map Style Information |
      | LAY_01-Color_by_value | test        | Public     | BaseLayer             |
    And I add layer in map with:
      | Name     | DataLayers | Type   | Color Type | Color Field Name | Min | Min Color | Max | Max Color |
      | Airports | Airports   | Circle | By value   | scalerank        | 1   | EEE7E7    | 8   | FF0000    |
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  Scenario Outline: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type By Value - missing fields
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name                  | Description | Scope Type | Map Style Information |
      | LAY_02-Color_by_value | test        | Public     | BaseLayer             |
    And I add layer in map with:
      | Name     | DataLayers | Type   | Color Type | Color Field Name   | Min   | Min Color | Max   | Max Color |
      | Airports | Airports   | Circle | By value   | <Color Field Name> | <Min> | EEE7E7    | <Max> | FF0000    |
    And I wait for zoom to not change
    Then error message "This field is required" appear for required field

    Examples:
      | Color Field Name | Min | Max |
      |                  | 1   | 2   |
      | scalerank        |     | 2   |
      | scalerank        | 1   |     |

  @only
  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type By Value - invalid fields
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name                  | Description | Scope Type | Map Style Information |
      | LAY_02-Color_by_value | test        | Public     | BaseLayer             |
    And I add layer in map with:
      | Name     | DataLayers | Type   | Color Type | Color Field Name | Min | Min Color | Max | Max Color |
      | Airports | Airports   | Circle | By value   | scalerank        | 2   | EEE7E7    | 1   | FF0000    |
    And I wait for zoom to not change
    Then error message "Maximum must be greater than minimum" appear for required field
