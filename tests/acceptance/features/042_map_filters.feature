# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez

Feature: Map Filters

  Background:
    Given I am logged in as admin
    And I navigate to "Maps"
    And I switch to list view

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
  Scenario: Filter by Style
    When I open the filter panel
    And I select filter "Style" with "BaseLayer"
    And I apply the filters
    Then applied filter "Style" with "BaseLayer" is visible
    And at least 5 records are displayed in list
    And all displayed records show "BaseLayer" in column "Style"
    When I clear all filters
    Then applied filter "Style" with "BaseLayer" is not visible
    And at least 5 records are displayed in list

  @admin
  Scenario: Filter by Scope and Style
    When I open the filter panel
    And I select filter "Scope" with "Public"
    And I select filter "Style" with "BaseLayer"
    And I apply the filters
    Then applied filter "Scope" with "Public" is visible
    And applied filter "Style" with "BaseLayer" is visible
    And at least 5 records are displayed in list
    And all displayed records show "Public" in column "Scope"
    And all displayed records show "BaseLayer" in column "Style"
    When I clear all filters
    Then applied filter "Scope" with "Public" is not visible
    And applied filter "Style" with "BaseLayer" is not visible
    And at least 5 records are displayed in list
