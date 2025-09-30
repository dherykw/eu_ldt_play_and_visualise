@TS12731 @TP12714 @mode:serial
Feature: [P&V-MAP03] Add an additional data layer to a map (ID: 12731)

  @TC12732 @tech
  Scenario: P&V-MAP03-FTC01 - The system successfully adds an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information | Municipalities       |
      | LAY_01 | test        | Public     | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  @tech
  Scenario Outline: P&V-MAP01-FTC0X - The system displays an error when attempting to create a new map without layer required fields
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information | Municipalities       |
      | LAY_02 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers   | Type   | Opacity   |
      | <Name> | <DataLayers> | <Type> | <Opacity> |
    Then error message "This field is required" appear for required field


    Examples:
      | Name   | DataLayers | Type   | Opacity |
      |        | Pinkie     | Circle | 100     |
      | Pinkie |            | Circle | 100     |
      | Pinkie | Pinkie     |        | 100     |
      | Pinkie | Pinkie     | Circle |         |

  @TC12733 @tech
  Scenario: P&V-MAP03-FTC02 - The system displays an error when there isn't any layer available
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information | Municipalities       |
      | LAY_02 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And maps data layer is empty
    And I open Layers information
    When I add new Layer
    And I open "DataLayers" combo box
    Then I can see "No additional data layers available" information

  @TC12734 @tech
  Scenario: P&V-MAP03-FTC03 - The system displays an error when attempting to add an incompatible layer
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information | Municipalities       |
      | LAY_02 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name | DataLayers | Type   | Color  | Opacity |
      | Fake | Fake       | Circle | d81313 | 100     |
    Then error message "Layer cannot be displayed" appear for required field

  @TC12737 @tech
  Scenario: P&V-MAP04-FTC02 - Successfully cancel the deletion an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I open more "LAY_01" in maps
    And I click "Edit" menu item
    And I open Layers information
    And I click more in layer with name "Pinkie"
    When I click "Delete" menu item
    And I click "Cancel" button
    Then layer with name "Pinkie" is visible in map layers list

  @TC12736 @tech
  Scenario: P&V-MAP04-FTC01 - Successfully delete an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I open more "LAY_01" in maps
    And I click "Edit" menu item
    And I open Layers information
    And I click more in layer with name "Pinkie"
    When I click "Delete" menu item
    And I click "Yes, Delete" button
    Then layer with name "Pinkie" is not visible in map layers list
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Map updated successfully" message is displayed


  @TC12739 @tech
  Scenario: P&V-MAP05-FTC01 - Successfully change the layer order
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click "New map" button
    And a form to add a new map visualisation is displayed
    And I fill maps visualisation form with:
      | Name         | Description | Scope Type | Map Style Information | Municipalities       |
      | MAP05-LAY_01 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers | Type | Color  | Opacity |
      | Lakes  | Lakes      | Fill | ffc0cb | 100     |
      | Rivers | Rivers     | Line | d81313 | 100     |
    Then layers in map are sorted as below:
      | layerName |
      | Rivers    |
      | Lakes     |
    When I move "Lakes" layer on top
    Then layers in map are sorted as below:
      | layerName |
      | Lakes     |
      | Rivers    |

  @TC12741 @tech
  Scenario: P&V-MAP06-FTC01 - The system successfully changes the visuals
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope Type | Map Style Information | Municipalities       |
      | MAP06-LAY_01 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed
    And I open more "MAP06-LAY_01" in maps
    And I click "Edit" menu item
    And I open Layers information
    And I click more in layer with name "Pinkie"
    And I click "Edit" menu item
    And I update layer in map with:
      | Name    | DataLayers | Type   | Color  | Opacity |
      | RedNeck | Pinkie     | Circle | d81313 | 100     |
    And I click "OK" button
    Then layer with name "RedNeck" is visible in map layers list
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Map updated successfully" message is displayed

  @TC12741 @tech
  Scenario: P&V-MAP06-FTC02 - The system does not change the visuals when the modification is cancelled
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope Type | Map Style Information | Municipalities       |
      | MAP06-LAY_02 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed
    And I open more "MAP06-LAY_02" in maps
    And I click "Edit" menu item
    And I open Layers information
    And I click more in layer with name "Pinkie"
    And I click "Edit" menu item
    And I update layer in map with:
      | Name    | DataLayers | Type   | Color  | Opacity |
      | RedNeck | Pinkie     | Circle | d81313 | 100     |
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then layer with name "Pinkie" is visible in map layers list

  @TC12673 @tech
  Scenario: P&V-DAT03-FTC02 - TThe system displays a deletion error when trying to delete a data layer still being used by a map
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I set filter with "Pinkie"
    And I open more "Pinkie" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "Data layer deleted successfully" message is not displayed

  @TC12645 @admin
  Scenario: P&V-MUN06-FTC02 - The system displays a deletion error when the process fails to delete a municipality and its associated data
    Given I am logged in as admin
    And I navigate to "Municipalities"
    And I set filter with "MUN_Populated_places"
    When I open more "MUN_Populated_places" municipality
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Yes, Delete" button
    Then "Municipality deleted successfully" message is not displayed
