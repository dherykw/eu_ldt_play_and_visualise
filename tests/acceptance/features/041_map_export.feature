# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12933 @TP12617 @webGL @mode:serial
Feature: [P&V-EXP01] Export a map as an image (ID: 12933)

  @preconditions
  Scenario Outline: Map exporting preparation
    Given I am logged in as <user>
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description   | Scope Type  | Map Style Information | Municipalities |
      | <name> | <description> | <scopeType> | <mapStyleInformation> | Valencia       |
    And I add layer in map with:
      | Name       | DataLayers | Type   | Color  | Opacity |
      | VIS_Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

    Examples:
      | user  | name       | description | scopeType | mapStyleInformation |
      | admin | MAP_export | test        | Public    | BaseLayer           |

  @TC12934 @TC12935 @TC12936 @TC12937 @tech
  Scenario Outline: P&V-EXP01 - The system successfully exports a map as a image files
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_export" map
    And I click "Map Settings" button
    When I click "Export map" button
    Then a form to export map is displayed
    When I export "<format>" Map
    Then I should get map downloaded in "<format>" format

    Examples:
      | format |
      | PNG    |
      | JPEG   |
      | GIF    |
      | SVG    |

  @TC12938 @tech @errorCase
  Scenario: P&V-EXP01-FTC05 - The system displays an error when the generation of the file fails
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_export" map
    And I click "Map Settings" button
    When I click "Export map" button
    Then a form to export map is displayed
    And export is unavailable
    When I export "PNG" Map
    Then error message "We encountered an issue attempting to export the file" appear for field

  Scenario Outline: P&V-EXP01-X - The system successfully exports a map as a image files with different settings
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_export" map
    And I click "Map Settings" button
    When I click "Export map" button
    Then a form to export map is displayed
    When I set export details with:
      | scale   | ratio   | legend       |
      | <scale> | <ratio> | <withLegend> |
    And I export "PNG" Map
    Then I should get map downloaded in "PNG" format

    Examples:
      | scale | ratio           | withLegend |
      | 1x    | Original Screen | no         |
      | 1x    | Original Screen | yes        |
      | 1x    | 4:3             |            |
      | 1x    | 16:9            |            |
      | 1x    | Free 100        |            |
      | 2x    | Original Screen | no         |

  @TC12940
  Scenario: P&V-EXP02-FTC01 - The system successfully exports a map as a GeoJSON file
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_export" map
    And I click "Map Settings" button
    When I click "Export map" button
    And I click "As a data file" button
    Then a form to export map as data file is displayed
    And I export "GeoJSON" Map
    Then I should get map downloaded in "GeoJSON" format

  @TC12941 @tech @errorCase
  Scenario: P&V-EXP02-FTC02 - The system displays an error when the generation of the data file fails
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_export" map
    And I click "Map Settings" button
    When I click "Export map" button
    And I click "As a data file" button
    Then a form to export map as data file is displayed
    And export data file is unavailable
    When I export "GeoJSON" Map
    Then error message "We encountered an issue attempting to export the file" appear for field
