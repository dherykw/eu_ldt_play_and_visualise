# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez

Feature: Data Layers Filters

  Background:
    Given I am logged in as admin
    And I navigate to "Data Layers"

  @admin
  Scenario: Filter by Type
    When I open the filter panel
    And I select filter "Type" with "Static"
    And I apply the filters
    Then applied filter "Type" with "Static" is visible
    And at least 10 records are displayed in list
    And all displayed records show "Static" in column "Type"
    When I clear all filters
    Then applied filter "Type" with "Static" is not visible
    And at least 10 records are displayed in list

  @admin
  Scenario: Filter by Data Source
    When I open the filter panel
    And I select filter "Data Source" with "AT_Airports"
    And I apply the filters
    Then applied filter "Data Source" with "AT_Airports" is visible
    And at least 1 records are displayed in list
    And all displayed records show "AT_Airports" in column "Data Source"
    When I clear all filters
    Then applied filter "Data Source" with "AT_Airports" is not visible
    And at least 10 records are displayed in list

  @admin
  Scenario: Filter by Type and Data Source
    When I open the filter panel
    And I select filter "Type" with "Static"
    And I select filter "Data Source" with "AT_Airports"
    And I apply the filters
    Then applied filter "Type" with "Static" is visible
    And applied filter "Data Source" with "AT_Airports" is visible
    And at least 1 records are displayed in list
    And all displayed records show "Static" in column "Type"
    And all displayed records show "AT_Airports" in column "Data Source"
    When I clear all filters
    Then applied filter "Type" with "Static" is not visible
    And applied filter "Data Source" with "AT_Airports" is not visible
    And at least 10 records are displayed in list
