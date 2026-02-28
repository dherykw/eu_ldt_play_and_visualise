# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12643 @TP12512 @mode:serial
Feature: [P&V-MUN06] Delete a municipality (ID: 12643)

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"
    And I create municipality for deletion tests

  @TC12644 @admin
  Scenario: P&V-MUN06-FTC01 - The system successfully deleted the municipality and its associated data
    And I set filter with "AT_MUN_del"
    And I open more "AT_MUN_del" municipality
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Yes, delete" button
    Then "Municipality deleted successfully" message is displayed


  @TC12646 @admin
  Scenario: P&V-MUN06-FTC03 - The system does not delete a municipality or its associated data when the deletion is cancelled
    And I set filter with "AT_MUN_del"
    When I open more "AT_MUN_del" municipality
    And I click "Delete" menu item
    Then I can see delete dialog
    When I click "Cancel" button
    Then "AT_MUN_del" municipality is not removed from list
