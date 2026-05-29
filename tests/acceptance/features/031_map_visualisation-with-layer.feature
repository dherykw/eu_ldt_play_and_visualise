# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12731 @TP12714 @mode:serial
Feature: [P&V-MAP03] Add an additional data layer to a map (ID: 12731)

  @TC12732 @tech @precondition
  Scenario: P&V-MAP03-FTC01 - The system successfully adds an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope | Map Style Information | Municipalities       |
      | LAY_01-FTC01 | test        | Public     | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I wait for zoom to not change
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  @tech
  Scenario Outline: P&V-MAP01-FTC0X - The system displays an error when attempting to create a new map without layer required fields
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope | Map Style Information | Municipalities       |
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
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope | Map Style Information | Municipalities       |
      | LAY_02 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And maps data layer is empty
    And I open Layers information
    When I add new Layer
    And I open "Data Layers" combo box
    Then I can see "No additional data layers available" information

  @TC12734 @tech
  Scenario: P&V-MAP03-FTC03 - The system displays an error when attempting to add an incompatible layer
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name   | Description | Scope | Map Style Information | Municipalities       |
      | LAY_02 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And I add layer in map with:
      | Name | DataLayers | Type   | Color  | Opacity |
      | Fake | Fake       | Circle | d81313 | 100     |
    Then error message "Layer cannot be displayed" appear for required field

  @TC12737 @tech
  Scenario: P&V-MAP04-FTC02 - Successfully cancel the deletion an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I open more "LAY_01-FTC01" in maps
    And I click "Edit" menu item
    And I wait for zoom to not change
    And I open Layers information
    And I click more in layer with name "Pinkie"
    When I click "Delete" menu item
    And I click "Cancel" button in dialog
    Then layer with name "Pinkie" is visible in map layers list

  @TC12736 @tech
  Scenario: P&V-MAP04-FTC01 - Successfully delete an additional layer
    Given I am logged in as technician
    And I navigate to "Maps"
    And I open more "LAY_01-FTC01" in maps
    And I click "Edit" menu item
    And I wait for zoom to start change
    And I wait for zoom to not change
    And I open Layers information
    And I click more in layer with name "Pinkie"
    When I click "Delete" menu item
    And I click "Yes, delete" button
    Then layer with name "Pinkie" is not visible in map layers list
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Map updated successfully" message is displayed


  @TC12739 @tech @webGL
  Scenario: P&V-MAP05-FTC01 - Successfully change the layer order
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click "Create" button
    And a form to add a new map visualisation is displayed
    And I fill maps visualisation form with:
      | Name         | Description | Scope | Map Style Information | Municipalities       |
      | MAP05-LAY_01 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And I wait for zoom to start change
    And I wait for zoom to not change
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
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope | Map Style Information | Municipalities       |
      | MAP06-LAY_01 | test        | Private    | BaseLayer             | MUN_Populated_places |
    And I wait for zoom to start change
    And I wait for zoom to not change
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed
    And I open more "MAP06-LAY_01" in maps
    And I click "Edit" menu item
    And I wait for zoom to start change
    And I wait for zoom to not change
    And I open Layers information
    And I click more in layer with name "Pinkie"
    And I click "Edit" menu item
    And I update layer in map with:
      | Name    | DataLayers | Type   | Color  | Opacity |
      | RedNeck | Pinkie     | Circle | d81313 | 100     |
    And I click "Confirm" button
    Then layer with name "RedNeck" is visible in map layers list
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Map updated successfully" message is displayed

  @TC12741 @tech
  Scenario: P&V-MAP06-FTC02 - The system does not change the visuals when the modification is cancelled
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name         | Description | Scope | Map Style Information | Municipalities       |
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
    Then layer with name "Pinkie" is visible in map layers list

  @TC12673 @tech
  Scenario: P&V-DAT03-FTC02 - The system displays a deletion error when trying to delete a data layer still being used by a map
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I set filter with "Pinkie"
    And I open more "Pinkie" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "Data layer deleted successfully" message is not displayed


  @TC12745
  Scenario: P&V-MAP01-FTC01 - Successfully include one or more plots in a map when the user confirms the selection
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click "Create" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name    | Description | Scope | Map Style Information |
      | PLOT_01 | test        | Public     | BaseLayer             |
    And I add plots in map with:
      | DataLayers  | Plot         |
      | AT_Test_bar | Map_test_bar |
      | AT_Test_pie | Map_test_pie |
    And I add layer in map with:
      | Name   | DataLayers | Type   | Color  | Opacity |
      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
    And plot icon is visible on map
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new map has been added" message is displayed

  @tech @webGL
  Scenario: P&V-MAP01-FTC0X - Successfully display plot details
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "PLOT_01" map
    And plot icon is visible on map
    When I click on plot icon
    Then I can see plot details:
      | Plot         |
      | Map_test_bar |
      | Map_test_pie |

  @TC12746 @tech @webGL
  Scenario: P&V-MAP01-FTC02 - Attempt to include plots when no plots are available for the selected layer and verify the error message is displayed
    Given I am logged in as technician
    And I navigate to "Maps"
    And I click Open on "PLOT_01" map
    And plot icon is visible on map
    And plots are unavailable
    When I click on plot icon
    Then I can see "Error loading plots" message
    And I can see "Internal Server Error" message

  @TC13017 @tech @webGL
  Scenario: P&V-VIZ06-FTC07 - The system displays a message when there is no available map information for the summary.
  Map summary is not available
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "LAY_01-FTC01"
    When I click Open on "LAY_01-FTC01" map
    Then I see button "Summary" is disabled in maps actions

  @TC12852
  Scenario: P&V-VIZ06-FTC01 - The system successfully displays the map summary details for a map without associated plots.
    Given I am logged in as technician
    And I navigate to "Maps"
    When I click Open on "PLOT_01" map
    Then I see button "Summary" is enabled in maps actions
    When I click "Summary" button
    Then I see Map summary details:
      | Map Name | Map Scope | Map Style |
      | PLOT_01  | Public    | BaseLayer |
    Then I see Map summary - DataLayers details:
      | Name        | Type   | Data Source         |
      | Pinkie      | Static | AT_Populated_places |
      | AT_Test_bar | Static | AT_Populated_places |
      | AT_Test_pie | Static | AT_Populated_places |
      | BaseLayer   | Base   | AT_DS_Liberty       |
    Then I see Map summary - Layers details:
      | Name Sort | Type   | Data Layer | Property | Interactive |
      | Pinkie    | Circle | Pinkie     | N/A      | No          |
    Then I see Map summary - Plots details:
      | Name Sort    | Type        | Data Layer  |
      | Map_test_bar | Bar Diagram | AT_Test_bar |
      | Map_test_pie | Pie Chart   | AT_Test_pie |

#
#Feature: Adding layer with different colour types
#
#  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type Fixed
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    When I click "Create" button
#    And a form to add a new map visualisation is displayed
#    When I fill maps visualisation form with:
#      | Name         | Description | Scope | Map Style Information | Municipalities       |
#      | LAY_01-FTC01 | test        | Public     | BaseLayer             | MUN_Populated_places |
#    And I add layer in map with:
#      | Name   | DataLayers | Type   | Color type | Opacity |
#      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
#    And I wait for zoom to not change
#    And I click "Save" button
#    Then warning dialog "Save" appear
#    When I click "Save" button
#    Then "A new map has been added" message is displayed
#
#  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type By Category
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    When I click "Create" button
#    And a form to add a new map visualisation is displayed
#    When I fill maps visualisation form with:
#      | Name         | Description | Scope | Map Style Information | Municipalities       |
#      | LAY_01-FTC01 | test        | Public     | BaseLayer             | MUN_Populated_places |
#    And I add layer in map with:
#      | Name   | DataLayers | Type   | Color  | Opacity |
#      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
#    And I wait for zoom to not change
#    And I click "Save" button
#    Then warning dialog "Save" appear
#    When I click "Save" button
#    Then "A new map has been added" message is displayed
#
#  Scenario: P&V-MAPxx-FTCxx - The system successfully adds an layer with colour type By Vaule
#    Given I am logged in as technician
#    And I navigate to "Maps"
#    When I click "Create" button
#    And a form to add a new map visualisation is displayed
#    When I fill maps visualisation form with:
#      | Name         | Description | Scope | Map Style Information | Municipalities       |
#      | LAY_01-FTC01 | test        | Public     | BaseLayer             | MUN_Populated_places |
#    And I add layer in map with:
#      | Name   | DataLayers | Type   | Color  | Opacity |
#      | Pinkie | Pinkie     | Circle | ffc0cb | 100     |
#    And I wait for zoom to not change
#    And I click "Save" button
#    Then warning dialog "Save" appear
#    When I click "Save" button
#    Then "A new map has been added" message is displayed
