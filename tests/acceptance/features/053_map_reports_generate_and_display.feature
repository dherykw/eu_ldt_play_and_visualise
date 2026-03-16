# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TP12611 @TS12626 @TS12627 @mode:serial @technician @webGL
Feature: [P&V-REP04] Generate a scheduled report
  [P&V-REP05] Display a report instance

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"
    And I set filter with "testMap2" 
    And I open more "testMap2" in maps
    And I click "Reports" menu item

  @TC12769
  Scenario: P&V-REP05-FTC01 - The system successfully displays the report instance
    And I open more "test_gen_2" in table
    When I click "Details" menu item
    Then I can see "Report Details" header
    And there are visible report details-table
    And there are visible report layers
    And there are visible report plots


  Scenario: P&V-REP05-FTC01 - The system successfully displays the report instance history
    And I open more "test_gen_2" in table
    When I click "Instance History" menu item
    Then I can see "Instances of test_gen_2" header
    And I can see table headers:
      | Map Associated | Creation Date |  |
    And I can see table with 1 row

  Scenario: P&V-REP05-FTC0X - The system successfully download the report from instance history
    And I open more "test_gen_2" in table
    When I click "Instance History" menu item
    Then I can see "Instances of test_gen_2" header
    When I click download instance from row 1
    Then I should get map downloaded in "pdf" format

