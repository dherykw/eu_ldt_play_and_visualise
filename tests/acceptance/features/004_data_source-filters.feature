# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Fernando Navarro Páez

Feature: Data Sources Filters

  Background:
    Given I am logged in as admin
    And I navigate to "Data Sources"

  @admin
  Scenario: Filter by Source type
    When I open the filter panel
    And I select filter "Source type" with "EU LDT Data Platform"
    And I apply the filters
    Then applied filter "Source type" with "EU LDT Data Platform" is visible
    And at least 1 records are displayed in list
    And all displayed records show "EU LDT Data Platform" in column "Source type"
    When I clear all filters
    Then applied filter "Source type" with "EU LDT Data Platform" is not visible
    And at least 10 records are displayed in list

  @admin
  Scenario: Filter by Security type
    When I open the filter panel
    And I select filter "Security type" with "EU LDT Identity Management"
    And I apply the filters
    Then applied filter "Security type" with "EU LDT Identity Management" is visible
    And at least 10 records are displayed in list
    And all displayed records show "EU LDT Identity Management" in column "Security type"
    When I clear all filters
    Then applied filter "Security type" with "EU LDT Identity Management" is not visible
    And at least 10 records are displayed in list

  @admin
  Scenario: Filter by Source type and Security type
    When I open the filter panel
    And I select filter "Source type" with "EU LDT Data Platform"
    And I select filter "Security type" with "EU LDT Identity Management"
    And I apply the filters
    Then applied filter "Source type" with "EU LDT Data Platform" is visible
    And applied filter "Security type" with "EU LDT Identity Management" is visible
    And at least 1 records are displayed in list
    And all displayed records show "EU LDT Data Platform" in column "Source type"
    And all displayed records show "EU LDT Identity Management" in column "Security type"
    When I clear all filters
    Then applied filter "Source type" with "EU LDT Data Platform" is not visible
    And applied filter "Security type" with "EU LDT Identity Management" is not visible
    And at least 10 records are displayed in list
