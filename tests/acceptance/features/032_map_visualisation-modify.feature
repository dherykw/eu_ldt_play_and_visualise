@TS12723 @TP12714 @mode:serial @tech
Feature: [P&V-MAP02] Modify the configuration of a map (ID: 12723)

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"
    And I navigate to maps "Maps visualisation"

  @precondition
  Scenario: Create Map for edition
    When I click "New map" button
    And a form to add a new map visualisation is displayed
    When I fill maps visualisation form with:
      | Name       | Description | Scope Type | Map Style Information |
      | FTC01-edit | test        | Private    | Liberty               |
    And I click "Save" button
    Then "A new map has been added" message is displayed

  @TC12730
  Scenario: P&V-MAP02-FTC04 - The system does not modify a map when the modification is cancelled
    And I open more "FTC01-edit" in maps
    And I click "Edit" menu item
    When I fill maps visualisation form with:
      | Name    | Description     |
      | FTC04-e | newDescription1 |
    And I click "Cancel" button
    Then "Map updated successfully" message is not displayed


  @TC12727
  Scenario: P&V-MAP02-FTC03 - The system displays an error when the map hasn’t been saved
    And I open more "FTC01-edit" in maps
    And I click "Edit" menu item
    When I fill maps visualisation form with:
      | Name    | Description     |
      | FTC03-e | newDescription1 |
    And I click "Save" button
    And maps visualisation is unavailable
    Then error message "An API error occurred. Please try again later." appear for field

  @TC12725 @skip
  Scenario: P&V-MAP02-FTC02 - The system displays an error when the base layer isn’t compatible
    And I open more "FTC01-edit" in maps
    And I click "Edit" menu item
    When I fill maps visualisation form with:
      | Name    | Description     |
      | FTC02-e | newDescription1 |
    And maps visualisation is unavailable
    And I click "Save" button
    Then "Map updated successfully" message is not displayed


  @TC12717
  Scenario: P&V-MAP02-FTC01 - The system successfully updates a map
    And I open more "FTC01-edit" in maps
    And I click "Edit" menu item
    When I fill maps visualisation form with:
      | Name    | Description    | Scope Type | Map Style Information |
      | FTC01-e | newDescription | Private    | Liberty               |
    And I click "Save" button
    Then "Map updated successfully" message is displayed

