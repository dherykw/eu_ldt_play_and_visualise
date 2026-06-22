# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Paez
Feature: UCS batch map visualisation

  Scenario: Visualize UCS batch scenarios
    Given I am logged in as technician
    And UCS batch response is mocked
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name          | Description | Scope   | Map Style Information |
      | MAP_UCS_Batch | test        | Private | BaseLayer             |
    And I add layer in map with:
      | Name      | DataLayers     | Type   | Color  | Opacity |
      | UCS Batch | UCS_Batch_Test | Circle | ff0000 | 100     |
    Then UCS batch layer shows batch icon
    And UCS batch layer controls are displayed
    When I select the "optimistic" UCS batch scenario
    Then the "optimistic" UCS batch scenario is displayed
