# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez

Feature: Map Reports Filters

  Background:
    Given I am logged in as admin
    And I navigate to "Maps"
    And I set filter with "testMap2"
    And I open more "testMap2" in maps
    And I click "Reports" menu item

  @admin
  Scenario: Filter by Scope
    When I open the filter panel
    And I select filter "Scope" with "Public"
    And I apply the filters
    Then applied filter "Scope" with "Public" is visible
    And at least 1 records are displayed in list
    And all displayed records show "Public" in column "Scope"
    When I clear all filters
    Then applied filter "Scope" with "Public" is not visible
    And at least 1 records are displayed in list

  @admin
  Scenario: Filter by Frequency
    When I open the filter panel
    And I select filter "Frequency" with "One Time"
    And I apply the filters
    Then applied filter "Frequency" with "One Time" is visible
    And at least 1 records are displayed in list
    And all displayed records show "One Time" in column "Frequency"
    When I clear all filters
    Then applied filter "Frequency" with "One Time" is not visible
    And at least 1 records are displayed in list

  @admin
  Scenario: Filter by Scope and Frequency
    When I open the filter panel
    And I select filter "Scope" with "Public"
    And I select filter "Frequency" with "One Time"
    And I apply the filters
    Then applied filter "Scope" with "Public" is visible
    And applied filter "Frequency" with "One Time" is visible
    And at least 1 records are displayed in list
    And all displayed records show "Public" in column "Scope"
    And all displayed records show "One Time" in column "Frequency"
    When I clear all filters
    Then applied filter "Scope" with "Public" is not visible
    And applied filter "Frequency" with "One Time" is not visible
    And at least 1 records are displayed in list
