# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez

Feature: Plots Filters

  Background:
    Given I am logged in as admin
    And I navigate to "Data Layers"
    And I filter data with "AT_Test_his"
    And I open more "AT_Test_his" in table
    And I click "Plots" menu item

  @admin
  Scenario: Display plots without filters
    Then at least 1 records are displayed in list

  @admin
  Scenario: Filter by Type - No results
    When I open the filter panel
    And I select filter "Type" with "Bar Diagram"
    And I apply the filters
    Then applied filter "Type" with "Bar Diagram" is visible
    And I can see "No plots found" message
    When I clear all filters
    Then applied filter "Type" with "Bar Diagram" is not visible
    And at least 1 records are displayed in list
