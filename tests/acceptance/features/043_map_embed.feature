# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez
Feature: Verify public maps can be embedded

  Scenario: Verify public map loads via embed URL
    Given I am not logged in
    When I navigate directly to embed URL for map "MAP_admin_pub"
    Then I should see maps in 2D view
    
    Then the "2D view" button should be visible
    And the "Compare" button should be visible
    And the "Summary" button should be visible
    And the "Map Settings" button should be visible
    And the "Save" button should not be visible
    And the "Close" button should not be visible
    
    When I click "2D view" button
    Then I can see "3D view" menu item

  Scenario: Verify private map is not accessible via embed URL  
    Given I am not logged in
    When I navigate directly to embed URL for map "MAP_admin_priv"
    Then I am redirected to error page
    And no permission error appear

  Scenario: Verify restricted map is not accessible via embed URL
    Given I am not logged in
    When I navigate directly to embed URL for map "MAP_admin_res"
    Then I am redirected to error page
    And no permission error appear
