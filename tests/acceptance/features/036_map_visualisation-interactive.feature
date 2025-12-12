# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12844 @TP12613 @mode:serial @tech @webGL
Feature: [P&V-VIZ05] Display map element details (ID: 12844)

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"

  @precondition
  Scenario Outline: Create Map for details interactions
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name                   | Description | Scope Type | Map Style Information | Municipalities |
      | UCS_test_<interactive> | test        | Public     | Liberty_layer         | Valencia       |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity | interactive   |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     | <interactive> |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then I should see success message
    Examples:
      | interactive |
      | true        |
      | false       |

  @TC12851
  Scenario: P&V-VIZ06-FTC01 - The system successfully displays the map summary details for a map without associated plots.
    When I click Open on "UCS_test_true" map
    Then I see button "Map summary" is enabled in maps actions
    When I click "Map summary" button
    Then I see Map summary details:
    |



  @TC12845
  Scenario: P&V-VIZ05-FTC01 - The system successfully displays the map element details for a selected element without associated element-type plots.
    And I click Open on "UCS_test_true" map
    When I click on map positon x:848 y:265
    Then I should see element details


  Scenario: P&V-VIZ05-FTC0x - The system does not displays the map element details for a selected element.
    And I click Open on "UCS_test_false" map
    When I click on map positon x:848 y:265
    Then I should not see element details


  @TC12845
  Scenario: P&V-VIZ05-FTC01 - The system successfully displays the map element details for a selected element without associated element-type plots. - 3D view
    And I click Open on "UCS_test_true" map
    And I click "3D View" button
    When I click on map positon x:856 y:377
    Then I should see element details


  Scenario: P&V-VIZ05-FTC0x - The system does not displays the map element details for a selected element - 3D view
    And I click Open on "UCS_test_false" map
    And I click "3D View" button
    When I click on map positon x:856 y:377
    Then I should not see element details
