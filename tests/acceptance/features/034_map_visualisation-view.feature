# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
#   Fernando Navarro Páez
@TS127541 @TP12613 @mode:serial @webGL
Feature: [P&V-VIZ01] Select map to display


  @precondition
  Scenario Outline: Add maps to visual testing
    Given I am logged in as <user>
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description   | Scope       | Map Style Information |
      | <name> | <description> | <scopeType> | <mapStyleInformation> |
    And I wait for zoom to not change
    And I add layer in map with:
      | Name       | DataLayers | Type | Color  | Opacity |
      | VIS_Pinkie | Rivers     | Line | ffc0cb | 100     |
    And I wait for zoom to start change
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then I should see success message

    Examples:
      | user       | name           | description | scopeType  | mapStyleInformation |
      | admin      | MAP_admin_priv | test        | Private    | BaseLayer           |
      | admin      | MAP_admin_pub  | test        | Public     | BaseLayer           |
      | admin      | MAP_admin_res  | test        | Restricted | BaseLayer           |
      | technician | MAP_tech_priv  | test        | Private    | BaseLayer           |
      | technician | MAP_tech_pub   | test        | Public     | BaseLayer           |
      | technician | MAP_tech_res   | test        | Restricted | BaseLayer           |


  @TC12824 @tech
  Scenario: P&V-VIZ01-FTC01 - The system successfully displays map when selected from the gallery.
    Given I am logged in as technician
    When I navigate to "Maps"
    And I set filter with "MAP_admin" 
    Then I can see maps:
      | MAP_admin_pub |
      | MAP_admin_priv |
    When I set filter with "MAP_tech" 
    Then I can see maps:
      | MAP_tech_priv |
      | MAP_tech_pub  |
      | MAP_tech_res  |
    When I set filter with "MAP_admin_pub" 
    And I click Open on "MAP_admin_pub" map
    And I click "Map Settings" button
    Then Map is displayed in view mode

  @TC12827 @tech @errorCase
  Scenario: P&V-VIZ01-FTC02 - The system displays an error when map cannot be found or fails to load.
    Given I am logged in as technician
    And I navigate to "Maps"
    And maps are unavailable
    When I set filter with "MAP_admin_pub" 
    Then error message "Error processing the request on the server. Please try again later. Error loading the map" appear


  @TC12858 @tech @slow
  Scenario: P&V-VIZ07-FTC01 - The system successfully hides a visible layer.
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_admin_pub" 
    And I click Open on "MAP_admin_pub" map
    And I click "Map Settings" button
    And I open Layers information
    And visibility icon display show value for "VIS_Pinkie" layer
    When I click visibility on "VIS_Pinkie" layer
    Then the map visualization should have changed
    And visibility icon display hidden value for "VIS_Pinkie" layer

  @TC12868 @tech
  Scenario: P&V-VIZ07-FTC03 - The system does not display hidden layers in the 2D mode.
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_tech_pub" 
    And I open more "MAP_tech_pub" in maps
    And I click "Edit" menu item
    Then a form to add a new map visualisation is displayed
    When I open Layers information
    And visibility icon display show value for "VIS_Pinkie" layer
    And I click visibility on "VIS_Pinkie" layer
    Then the map visualization should have changed
    And visibility icon display hidden value for "VIS_Pinkie" layer
    And I click visibility on "VIS_Pinkie" layer
    Then visibility icon display show value for "VIS_Pinkie" layer
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Map updated successfully" message is displayed


  @TC12865 @tech
  Scenario: P&V-VIZ08-FTC01 - The system successfully shows a hidden layer.
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_admin_pub" 
    And I click Open on "MAP_admin_pub" map
    And I click "Map Settings" button
    And I open Layers information
    And visibility icon display show value for "VIS_Pinkie" layer
    When I click visibility on "VIS_Pinkie" layer
    Then the map visualization should have changed
    And visibility icon display hidden value for "VIS_Pinkie" layer


  @TC12830 @tech
  Scenario: P&V-VIZ02-FTC01 - The system successfully displays the map in 2D when the option is enabled.
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_admin_pub" 
    When I click Open on "MAP_admin_pub" map
    Then I see button "2D view" is enabled in maps actions
    And I see button "Compare" is enabled in maps actions

  @TC12899 @tech @axe @webGL
  Scenario: P&V-VIZ02-FTC03 - The system displays an error when the map cannot be displayed in 2D due to the data being incomplete or invalid.
    Given I am logged in as technician
    And I navigate to "Maps"
    And requests for "tiles.openfreemap.org/planet" are blocked
    And I set filter with "MAP_admin_pub" 
    When I click Open on "MAP_admin_pub" map
    Then map error message "Map loading error (tiles.openfreemap.org)Retry" appear

    #3D view
  @TC13053 @TC12875 @tech @webGL
  Scenario: P&V-VIZ07-FTC04 P&V-VIZ08-FTC04 - The system does and does not display hidden layers in the 3D mode.
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_admin_pub" 
    And I click Open on "MAP_admin_pub" map
    When I click "2D view" button
    And I click "3D view" menu item
    And I click "Map Settings" button
    And I open Layers information
    And visibility icon display show value for "VIS_Pinkie" layer
    When I click visibility on "VIS_Pinkie" layer
    Then the map visualization should have changed
    And visibility icon display hidden value for "VIS_Pinkie" layer
    And I see button "3D view" is enabled in maps actions

  @TC12919 @tech
  Scenario: P&V-NAV05-FTC01 - The system successfully enables auto-tracking and the map start following the device position and orientation
  P&V-NAV06-FTC01 - The system successfully disables auto-tracking and map stop following the device position and orientation
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_admin_pub" 
    And I click Open on "MAP_admin_pub" map
    And capture map image
    When I click "Location" button
    Then the map visualization should have changed
    When capture map image
    And I update coordinates with "39.47750" latitude and "-0.37650" longitude
    Then the map visualization should have changed
    When capture map image
    And I click "Location" button
    Then the map visualization should have changed

  @TC12921 @tech
  Scenario: P&V-NAV05-FTC04 - The system displays an error when the technician attempts to enable auto-tracking, and the technician has not given GPS permissions to the tool
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_admin_pub" 
    And I click Open on "MAP_admin_pub" map
    And there are no permissions to geoLocation
    When I click "Location" button
    Then error alert message "Permission to access location was denied" appear

  @webGL @slow
  Scenario: P&V-VIZ10-FTC01 - The system successfully enables the side-by-side mode from the maps’ representation menu. - 3D view compare
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_tech_pub" 
    And I click Open on "MAP_tech_pub" map
    When I click "Compare" button
    And I see button "Exit Compare" is enabled in maps actions
    Then I should see maps in compare view
    When I click on "3D view" in left map
    When I click on "3D view" in right map
    And maps should be same
    When I click on "Layers" in left map
    And I hide 1 layer
    Then maps should not be same
    When I click on "Layers" in right map
    And I hide 1 layer
    Then maps should be same

  @TC12888 @TC12889 @tech @axe @slow @webGL
  Scenario: P&V-VIZ10-FTC01 - The system successfully enables the side-by-side mode from the maps’ representation menu.
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_tech_pub" 
    And I click Open on "MAP_tech_pub" map
    When I click "Compare" button
    Then I see button "2D view" is disabled in maps actions
    And I see button "Exit Compare" is enabled in maps actions
    Then I should see maps in compare view
    And maps should be same
    When I click on "Layers" in left map
    And I hide 1 layer
    Then maps should not be same
    When I click on "Layers" in right map
    And I hide 1 layer
    Then maps should be same

  @TC12897 @tech @webGL
  Scenario: P&V-VIZ11-FTC01 - The system successfully switches from side-by-side mode to standard mode.
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "MAP_tech_pub" 
    And I click Open on "MAP_tech_pub" map
    When I click "Compare" button
    Then I should see maps in compare view
    And I see button "Exit Compare" is enabled in maps actions
    When I click "Exit Compare" button
    Then I should see maps in 2D view
