# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12905 @TS12833 @TP12615 @mode:serial @webGL
Feature:  [P&V-NAV01] Zoom on the view of a map (ID: 12833)
  [P&V-NAV02] Move on the view of a map (ID: 12905)

  @TC12900 @tech
  Scenario: P&V-NAV01-FTC01 - The system successfully zooms in/out on the map
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "testMap2" 
    And I click Open on "testMap2" map
    Then zoom is displaying "Zoom: 3"
    When I click zoom in button in map
    Then zoom is displaying "Zoom: 4"
    When I click zoom in button in map
    Then zoom is displaying "Zoom: 5"
    When I click zoom out button in map
    Then zoom is displaying "Zoom: 4"
    When I click zoom out button in map
    Then zoom is displaying "Zoom: 3"


  @TC12902 @tech
  Scenario: P&V-NAV01-FTC03 - The system cannot zoom out beyond the maximum level
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "testMap2" 
    And I click Open on "testMap2" map
    When I click zoom in button in map to maximum
    Then zoom is displaying "Zoom: 22.00"

  @TC12904 @tech
  Scenario: P&V-NAV01-FTC04 - The system cannot zoom in beyond the minimum level
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "testMap2" 
    And I click Open on "testMap2" map
    When I click zoom out button in map to maximum
    Then zoom is displaying "Zoom: 1."


  @TC12904 @tech @slow
  Scenario: P&V-NAV02-FTC01 - The system successfully pans the map to a new area
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "testMap2" 
    And I click Open on "testMap2" map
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

  @TC12910 @tech
  Scenario: P&V-NAV03-FTC01 - The system successfully rotates the map to a new area
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "testMap2" 
    And I click Open on "testMap2" map
    And capture map image
    When I rotate map to the left
    Then the map visualization should have changed
    And capture map image
    When I rotate map to the right
    Then the map visualization should have changed

  @TC12904 @tech @slow
  Scenario: P&V-NAV04-FTC01 - The system successfully pitches in on the map (3D view)
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "testMap2" 
    And I click Open on "testMap2" map
    When I click "2D view" button
    And I click "3D view" menu item
    And I should see maps in 3D view
    And capture map image
    When I pitch the map up
    Then the map visualization should have changed
    And capture map image
    When I pitch the map down
    Then the map visualization should have changed

