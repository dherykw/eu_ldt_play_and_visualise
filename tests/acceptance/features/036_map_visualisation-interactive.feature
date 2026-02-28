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
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name                   | Description | Scope | Map Style Information | Municipalities |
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
    Then I see button "Summary" is enabled in maps actions
    When I click "Summary" button
    Then I see Map summary details:
      | Map Name      | Map Scope | Map Style     |
      | UCS_test_true | Public   | Liberty_layer |
    Then I see Map summary - Municipalities details:
      | Name     | Coordinates                                     |
      | Valencia | [39.398071, -0.485719] - [39.523174, -0.296465] |
    Then I see Map summary - DataLayers details:
      | Name          | Type   | Data Source         |
      | Pinkie        | Static | AT_Populated_places |
      | Liberty_layer | Base   | AT_DS_Liberty       |
    Then I see Map summary - Layers details:
      | Name Sort | Type   | Data Layer | Property | Interactive |
      | Pinkie    | Circle | Pinkie     | N/A      | Yes         |

  @TC12845
  Scenario: P&V-VIZ05-FTC01 - The system successfully displays the map element details for a selected element without associated element-type plots.
    And I click Open on "UCS_test_true" map
    When I click on map positon x:851 y:261
    Then I should see map details


  Scenario: P&V-VIZ05-FTC0x - The system does not displays the map element details for a selected element.
    And I click Open on "UCS_test_false" map
    When I click on map positon x:851 y:261
    Then I should not see map details


  @TC12845
  Scenario: P&V-VIZ05-FTC01 - The system successfully displays the map element details for a selected element without associated element-type plots. - 3D view
    And I click Open on "UCS_test_true" map
    When I click "2D view" button
    And I click "3D view" menu item
#    Then I should see maps in 3D view
    When I click on map positon x:859 y:367
    Then I should see map details


  Scenario: P&V-VIZ05-FTC0x - The system does not displays the map element details for a selected element - 3D view
    And I click Open on "UCS_test_false" map
    When I click "2D view" button
    And I click "3D view" menu item
#    Then I should see maps in 3D view
    When I click on map positon x:859 y:367
    Then I should not see map details
