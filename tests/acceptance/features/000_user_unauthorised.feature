# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
Feature:  Verify access for unauthorised user

  Scenario: Verify visibility of public map - Kanban
    Given I am not logged in
    And I navigate to "Maps"
    When I set filter with "MAP_admin_priv" with no check
    Then I should see 0 maps
    When I set filter with "MAP_admin_res" with no check
    Then I should see 0 maps
    When I set filter with "MAP_admin_pub" with no check
    Then I should see 1 maps

  Scenario: Verify visibility of public map - List
    Given I am not logged in
    And I navigate to "Maps"
    When I switch to list view
    Then all displayed records show "Public" in column "Scope"

  Scenario: Verify visibility of public reports
    Given I am not logged in
    When I navigate to "Reports"
    Then all displayed records show "Public" in column "Scope"

  Scenario: Verify visibility of map options buttons
    Given I am not logged in
    And I set filter with "Map_report_create"
    When I open more "Map_report_create" in maps
    Then I check "Edit" menu item is not visible
    And I check "Delete" menu item is not visible
