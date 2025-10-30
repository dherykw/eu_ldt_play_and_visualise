# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@mode:serial @webGL
Feature: Create map with municipalities

  Scenario: Single municipality - check if map is updating
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    And I fill maps visualisation form with:
      | Name  | Description | Scope Type | Map Style Information |
      | MUN_1 | test        | Private    | Liberty_layer         |
    And capture map image
    When I add municipality "Valencia" to map
    Then the map visualization should have changed
    And capture map image
    When I remove municipality "Valencia" from map
    Then the map visualization should have changed

  Scenario: Multiple municipality - check if map is updating
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    And I fill maps visualisation form with:
      | Name  | Description | Scope Type | Map Style Information |
      | MUN_1 | test        | Private    | Liberty_layer         |
    And capture map image
    When I add municipality "Bilbao" to map
    Then the map visualization should have changed
    And capture map image
    When I add municipality "Madrid" to map
    Then the map visualization should have changed
    And capture map image
    When I remove municipality "Bilbao" from map
    Then the map visualization should have changed

