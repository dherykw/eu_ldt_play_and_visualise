# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez

Feature: Marketplace

  Background:
    Given I am logged in as admin
    And I navigate to "Maps"
    And I set filter with "testMap2"

  @admin
  Scenario: Publish maps and plots to Marketplace
    When I click Open on "testMap2" map
    And I click "Map Settings" button
    Then the "Publish map" button should be visible
    When I click "Publish map" button
    Then the marketplace dialog is displayed
    And the marketplace "Name" field contains the map name
    And the marketplace "Description" field contains the map description
    When I clear the marketplace "Name" field
    And I clear the marketplace "Description" field
    And I click "Publish" button in dialog
    Then error message "This field is required" appears under "Name, Description, Categories, Licence" fields
    When I fill marketplace form with:
      | Name        | Description               | Categories | Licence   |
      | Test Map    | Test map for marketplace  | data       | EUPL-1.2  |
    Then the publish request is called with correct data when clicking "Publish" button
    When I click "Cancel" button in dialog
    Then plot icon is visible on map
    When I click on plot icon
    Then I can see "Duplicated_Plot" header
    When I publish "Duplicated_Plot" plot to Marketplace
    Then the marketplace dialog is displayed
    When I fill marketplace form with:
      | Name        | Description               | Categories | Licence   |
      | Test Plot   | Test plot for marketplace | data       | EUPL-1.2  |
    Then the publish request is called with correct data when clicking "Publish" button
    When I click "Cancel" button in dialog
    Then the marketplace dialog is closed

  @admin
  Scenario: Publish report instances to Marketplace
    When I open more "testMap2" in maps
    And I click "Reports" menu item
    And I open more "test_gen_2" in table
    When I click "Instance History" menu item
    Then I can see "Instances of test_gen_2" header
    When I publish report instance from row 1 to Marketplace
    Then the marketplace dialog is displayed
    When I fill marketplace form with:
      | Name                 | Description                          | Categories | Licence  |
      | Test Report Instance | Test report instance for marketplace | data       | EUPL-1.2 |
    Then the publish request is called with correct data when clicking "Publish" button
    When I click "Cancel" button in dialog
    Then the marketplace dialog is closed

  @admin @errorCase
  Scenario: The system displays an error when marketplace categories cannot be retrieved
    Given requests for "/marketplace/categories" are blocked
    And I click Open on "testMap2" map
    And I click "Map Settings" button
    When I click "Publish map" button
    Then error alert message "Marketplace categories could not be retrieved" appear
