# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12716 @TP12714 @mode:serial @tech
Feature: [P&V-MAP01] Create and configure a new map (ID: 12716)

  @TC12717 @axe
  Scenario: P&V-MAP01-FTC01 - (AA) The system successfully creates a new map
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name  | Description | Scope Type | Map Style Information | Municipalities       |
      | FTC01 | test        | Private    | Liberty_layer         | MUN_Populated_places |
    And I wait for zoom to start change
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  @TC12719
  Scenario Outline: P&V-MAP01-FTC03 - The system displays a validation error when attempting to create a map with missing required fields
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description   | Scope Type   | Map Style Information   | Municipalities   |
      | <Name> | <Description> | <Scope Type> | <Map Style Information> | MUN_Populated_places |
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | Name    | Description | Scope Type | Map Style Information |
      |         | test        | Private    | Liberty_layer         |
      | FTC03_1 |             | Private    | Liberty_layer         |
      | FTC03_2 | test        |            | Liberty_layer         |
      | FTC03_3 | test        | Private    |                       |

  @TC12720
  Scenario Outline: P&V-MAP01-FTC04 - The system displays a validation error when attempting to create a map with invalid fields
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description   |
      | <Name> | <Description> |
    And I click "Save" button
    Then error message "<errorMessage>" appear for required field

    Examples:
      | Name                    | Description              | errorMessage                     |
      | REGEX-^[a-zA-Z0-9]{51}$ | test                     | Maximum length is 50 characters  |
      | FTC04                   | REGEX-^[a-zA-Z0-9]{161}$ | Maximum length is 160 characters |

  @TC12721
  Scenario: P&V-MAP01-FTC05 - The system does not allow creating a map with an already existing name
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name  | Description | Map Style Information |
      | FTC01 | test        | Liberty_layer         |
    And I click "Save" button
    Then error message "The map name already exists" appear for field

  @TC12722
  Scenario: P&V-MAP01-FTC06 - The system display and error when the map hasn’t been saved
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name  | Description | Map Style Information |
      | FTC06 | test        | Liberty_layer         |
    And maps are unavailable
    And I click "Save" button
    Then error message "An API error has occurred. Please try again later." appear for field
