# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12905 @TS12833 @TP12615 @mode:serial @webGL
Feature:  [P&V-NAV01] Zoom on the view of a map (ID: 12833)
  [P&V-NAV02] Move on the view of a map (ID: 12905)

  @precondition
  Scenario Outline: Map navigation preparation
    Given I am logged in as <user>
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description   | Scope Type  | Map Style Information | Municipalities       |
      | <name> | <description> | <scopeType> | <mapStyleInformation> |MUN_Populated_places |
    And I wait for zoom to start change
    And I wait for zoom to not change
    And I add layer in map with:
      | Name       | DataLayers | Type   | Color  | Opacity |
      | VIS_Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then I should see success message

    Examples:
      | user  | name    | description | scopeType | mapStyleInformation |
      | admin | MAP_nav | test        | Public    | BaseLayer           |

  @TC12900 @tech
  Scenario: P&V-NAV01-FTC01 - The system successfully zooms in/out on the map
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_nav" map
    Then zoom is displaying "Zoom: 8"
    When I click zoom in button in map
    Then zoom is displaying "Zoom: 9"
    When I click zoom in button in map
    Then zoom is displaying "Zoom: 10"
    When I click zoom out button in map
    Then zoom is displaying "Zoom: 9"
    When I click zoom out button in map
    Then zoom is displaying "Zoom: 8"


  @TC12902 @tech
  Scenario: P&V-NAV01-FTC03 - The system cannot zoom out beyond the maximum level
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_nav" map
    When I click zoom in button in map to maximum
    Then zoom is displaying "Zoom: 22.00"

  @TC12904 @tech
  Scenario: P&V-NAV01-FTC04 - The system cannot zoom in beyond the minimum level
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_nav" map
    When I click zoom out button in map to maximum
    Then zoom is displaying "Zoom: 1."


  @TC12904 @tech @slow
  Scenario: P&V-NAV02-FTC01 - The system successfully pans the map to a new area
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_nav" map
    And I wait for zoom to start change
    And I wait for zoom to not change
    And capture map image
    When I move map to the left
    Then the map visualization should have changed
    And capture map image
    When I move the map up
    Then the map visualization should have changed
    And capture map image
    When I move map to the right
    Then the map visualization should have changed
    And capture map image
    When I move the map down
    Then the map visualization should have changed

  @TC12910 @tech @fail
  Scenario: P&V-NAV03-FTC01 - The system successfully rotates the map to a new area
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_nav" map
    And capture map image
    When I rotate map to the left
    Then the map visualization should have changed
    And capture map image
    When I rotate map to the right
    Then the map visualization should have changed

  @TC12904 @tech @slow
  Scenario: P&V-NAV04-FTC01 - The system successfully pitches in on the map (3D View)
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_nav" map
    And I click "3D View" button
    And I should see maps in 3D view
    And capture map image
    When I pitch the map up
    Then the map visualization should have changed
    And capture map image
    When I pitch the map down
    Then the map visualization should have changed

