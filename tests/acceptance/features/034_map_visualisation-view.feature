@TS127541 @TP12613 @mode:serial
Feature: [P&V-VIZ01] Select map to display


  @preconditions
  Scenario Outline:
    Given I am logged in as <user>
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description   | Scope Type  | Map Style Information |
      | <name> | <description> | <scopeType> | <mapStyleInformation> |
    And I add layer in map with:
      | Name       | DataLayers | Type   | Color   | Opacity |
      | VIS_Pinkie | Pinkie     | Circle | #ffc0cb | 100     |
    And I click "Save" button
    Then "A new map has been added" message is displayed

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
    Then I can see maps:
      | mapName       |
      | MAP_admin_pub |
      | MAP_admin_res |
      | MAP_tech_priv |
      | MAP_tech_pub  |
      | MAP_tech_res  |
      | MAP_tech_res  |
    Then I can not see maps:
      | mapName        |
      | MAP_admin_priv |
    When I click Open on "MAP_admin_pub" map
    Then Map is displayed in view mode

  @TC12827 @tech
  Scenario: P&V-VIZ01-FTC02 - The system displays an error when map cannot be found or fails to load.
    Given I am logged in as technician
    And I navigate to "Maps"
    And maps are unavailable
    When I click Open on "MAP_admin_pub" map
    Then error message "Error loading the map" appear


  @TC12858 @tech
  Scenario: P&V-VIZ07-FTC01 - The system successfully hides a visible layer.
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "MAP_admin_pub" map
    When I click hide on "VIS_Pinkie" layer
    Then the map visualization should have changed

