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
      | Name         | Description | Scope Type | Map Style Information | Municipalities       |
      | LAY_01-FTC01 | test        | Public     | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color type | Opacity |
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
      | Name         | Description | Scope Type | Map Style Information | Municipalities       |
      | LAY_01-FTC01 | test        | Public     | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type By Vaule
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope Type | Map Style Information | Municipalities       |
      | LAY_01-FTC01 | test        | Public     | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed
