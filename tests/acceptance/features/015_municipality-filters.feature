# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez

Feature: Municipality Filters

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"

  @admin
  Scenario: Filter by Region
    When I open the filter panel
    And I filter by "Region" with "Testing region"
    And I apply the filters
    Then applied filter "Region" with "Testing region" is visible
    And at least 10 records are displayed in list
    And all displayed records show "Testing region" in column "Region"
    When I clear all filters
    Then applied filter "Region" with "Testing region" is not visible
    And at least 10 records are displayed in list
