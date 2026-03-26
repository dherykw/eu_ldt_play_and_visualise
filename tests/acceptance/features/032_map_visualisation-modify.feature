# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12723 @TP12714 @mode:serial @tech
Feature: [P&V-MAP02] Modify the configuration of a map (ID: 12723)

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"

  @TC12730
  Scenario: P&V-MAP02-FTC04 - The system does not modify a map when the modification is cancelled
    And I set filter with "testMap0"
    And I open more "testMap0" in maps
    And I click "Edit" menu item
    Then a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name    | Description     |
      | FTC04-e | newDescription1 |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "Map updated successfully" message is not displayed


  @TC12727
  Scenario: P&V-MAP02-FTC03 - The system displays an error when the map hasn’t been saved
    And I set filter with "testMap0" 
    And I open more "testMap0" in maps
    And I click "Edit" menu item
    Then a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name    | Description     |
      | FTC03-e | newDescription1 |
    And maps are unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Error processing the request on the server. Please try again later" appear for field

  @TC12725
  Scenario: P&V-MAP02-FTC02 - The system displays an error when the base layer isn’t compatible
    And I set filter with "testMap0"
    And I open more "testMap0" in maps
    And I click "Edit" menu item
    Then a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name    | Description | Scope | Map Style Information |
      | FTC01-e | test        | Private    | fake_layer            |
    And I click "Save" button
    Then error message "Layer cannot be displayed" appear for field


  @TC12724
  Scenario: P&V-MAP02-FTC01 - The system successfully updates a map
    And I set filter with "testMap0"
    And I open more "testMap0" in maps
    And I click "Edit" menu item
    Then a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name    | Description    | Scope | Map Style Information |
      | FTC01-e | newDescription | Private    | Liberty_layer         |
    And I wait for zoom to start change
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Map updated successfully" message is displayed

