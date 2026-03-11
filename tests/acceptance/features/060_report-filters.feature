# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez

Feature: Report Filters

  Background:
    Given I am logged in as admin
    And I navigate to "Reports"

  @admin
  Scenario: Filter by Map
    When I open the filter panel
    And I select filter "Map" with "testMap2"
    And I apply the filters
    Then applied filter "Map" with "testMap2" is visible
    And at least 1 records are displayed in list
    And all displayed records show "testMap2" in column "Map"
    When I clear all filters
    Then applied filter "Map" with "testMap2" is not visible
    And at least 5 records are displayed in list

  @admin
  Scenario: Filter by Scope
    When I open the filter panel
    And I select filter "Scope" with "Public"
    And I apply the filters
    Then applied filter "Scope" with "Public" is visible
    And at least 5 records are displayed in list
    And all displayed records show "Public" in column "Scope"
    When I clear all filters
    Then applied filter "Scope" with "Public" is not visible
    And at least 5 records are displayed in list

  @admin
  Scenario: Filter by Frequency
    When I open the filter panel
    And I select filter "Frequency" with "One Time"
    And I apply the filters
    Then applied filter "Frequency" with "One Time" is visible
    And at least 5 records are displayed in list
    And all displayed records show "One Time" in column "Frequency"
    When I clear all filters
    Then applied filter "Frequency" with "One Time" is not visible
    And at least 5 records are displayed in list

  @admin
  Scenario: Filter by Map, Scope and Frequency
    When I open the filter panel
    And I select filter "Map" with "testMap2"
    And I select filter "Scope" with "Public"
    And I select filter "Frequency" with "One Time"
    And I apply the filters
    Then applied filter "Map" with "testMap2" is visible
    And applied filter "Scope" with "Public" is visible
    And applied filter "Frequency" with "One Time" is visible
    And at least 1 records are displayed in list
    And all displayed records show "testMap2" in column "Map"
    And all displayed records show "Public" in column "Scope"
    And all displayed records show "One Time" in column "Frequency"
    When I clear all filters
    Then applied filter "Map" with "testMap2" is not visible
    And applied filter "Scope" with "Public" is not visible
    And applied filter "Frequency" with "One Time" is not visible
    And at least 5 records are displayed in list
