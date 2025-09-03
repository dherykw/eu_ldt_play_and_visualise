@TS12731 @TP12714 @mode:serial
Feature: [P&V-MAP03] Add an additional data layer to a map (ID: 12731)

  @TC12732 @tech
  Scenario: P&V-MAP03-FTC01 - The system successfully adds an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information |
      | LAY_01 | test        | Private    | BaseLayer             |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color   | Opacity |
      | Pinkie | Pinkie     | Circle | #ffc0cb | 100     |
    And I click "Save" button
    Then "A new map has been added" message is displayed
#    And verify if "LAY_01" map contain image

  @tech @skip
  Scenario Outline: P&V-MAP01-FTC0X - The system displays an error when attempting to create a new map without layer required fields
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information |
      | LAY_02 | test        | Private    | BaseLayer             |
    And I add layer in map with:
      | Name   | DataLayers   | Type   | Color   | Opacity   |
      | <Name> | <DataLayers> | <Type> | <Color> | <Opacity> |
    Then error message "This field is required" appear for required field
    And I click "Save" button
    Then "A new map has been added" message is not displayed

    Examples:
      | Name   | DataLayers | Type   | Color   | Opacity |
      |        | Pinkie     | Circle | #ffc0cb | 100     |
      | Pinkie |            | Circle | #ffc0cb | 100     |
      | Pinkie | Pinkie     |        | #ffc0cb | 100     |
      | Pinkie | Pinkie     | Circle |         | 100     |
      | Pinkie | Pinkie     | Circle | #ffc0cb |         |

  @TC12733 @tech
  Scenario: P&V-MAP03-FTC02 - The system displays an error when there isn't any layer available
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information |
      | LAY_02 | test        | Private    | BaseLayer             |
    And maps data layer is empty
    When I click "Add layer" button
    And I open "DataLayers" combo box
    Then I can see "No additional data layers available" information

  @TC12734 @tech
  Scenario: P&V-MAP03-FTC03 - The system displays an error when attempting to add an incompatible layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope Type | Map Style Information |
      | LAY_02 | test        | Private    | BaseLayer             |
    And I add layer in map with:
      | Name | DataLayers | Type   | Color  | Opacity |
      | Fake | Fake       | Circle | #d81313 | 100     |
    Then error message "Layer cannot be displayed" appear for required field

  @TC12737 @tech
  Scenario: P&V-MAP04-FTC02 - Successfully cancel the deletion an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I open more "LAY_01" in maps
    And I click "Edit" menu item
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
    And I click more in layer with name "Pinkie"
    When I click "Delete" menu item
    And I click "Yes, Delete" button
    Then layer with name "Pinkie" is not visible in map layers list
    And I click "Save" button
    Then "Map updated successfully" message is displayed


  @TC12739 @tech @skip
  Scenario: P&V-MAP05-FTC01 - Successfully change the layer order
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope Type | Map Style Information |
      | MAP05-LAY_01 | test        | Private    | BaseLayer             |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color   | Opacity |
      | Pinkie | Pinkie     | Circle | #ffc0cb | 100     |
      | Fake   | Fake       | Circle | #d81313 | 10      |
    And I click "Save" button
    Then "A new map has been added" message is displayed
    And I open more "MAP05-LAY_01" in maps
    And I click "Edit" menu item
#    When I move "Fake" up in maps layers list
  #TODO
    And I click "Save" button
    Then "Map updated successfully" message is displayed

  @TC12741 @tech
  Scenario: P&V-MAP06-FTC01 - The system successfully changes the visuals
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope Type | Map Style Information |
      | MAP06-LAY_01 | test        | Private    | BaseLayer             |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color   | Opacity |
      | Pinkie | Pinkie     | Circle | #ffc0cb | 100     |
    And I click "Save" button
    Then "A new map has been added" message is displayed
    And I open more "MAP06-LAY_01" in maps
    And I click "Edit" menu item
    And I click more in layer with name "Pinkie"
    And I click "Edit" menu item
    And I update layer in map with:
      | Name    | DataLayers | Type   | Color   | Opacity |
      | RedNeck | Pinkie     | Circle | #d81313 | 100     |
    And I click "OK" button
    Then layer with name "RedNeck" is visible in map layers list
    And I click "Save" button
    Then "Map updated successfully" message is displayed

  @TC12741 @tech
  Scenario: P&V-MAP06-FTC02 - The system does not change the visuals when the modification is cancelled
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope Type | Map Style Information |
      | MAP06-LAY_02 | test        | Private    | BaseLayer             |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color   | Opacity |
      | Pinkie | Pinkie     | Circle | #ffc0cb | 100     |
    And I click "Save" button
    Then "A new map has been added" message is displayed
    And I open more "MAP06-LAY_02" in maps
    And I click "Edit" menu item
    And I click more in layer with name "Pinkie"
    And I click "Edit" menu item
    And I update layer in map with:
      | Name    | DataLayers | Type   | Color   | Opacity |
      | RedNeck | Pinkie     | Circle | #d81313 | 100     |
    And I click "Cancel" button
    Then layer with name "Pinkie" is visible in map layers list
