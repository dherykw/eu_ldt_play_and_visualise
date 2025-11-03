# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12628 @TP12512  @mode:serial
Feature:[P&V-MUN03] Select boundaries of a municipality

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"
    And I open more "MUN_test" municipality
    And I click "Edit" menu item
    Then a form to edit municipality is displayed

  @TC12629
  Scenario: P&V-MUN03-FTC01 - The system displays the municipality's current boundary information (if any) when the admin selects a municipality to define or update boundaries
    When I fill boundary information for municipality
    And I click "Save" button
  Then warning dialog "Save" appear
  When I click "Save" button
    Then "Municipality updated successfully" message is displayed

  @TC12630
  Scenario Outline: P&V-MUN03-FTC02 - The system displays an error message when the selected boundaries are invalid and prompts the admin to correct them
    When I fill invalid boundary information for municipality field "<fieldName>"
    Then error message "Invalid value" appear for field

    Examples:
      | fieldName         |
      | Min Latitude  |
      | Max Latitude  |
      | Min Longitude |
      | Max Longitude |

  @TC12631 @skip #TODO
  Scenario: P&V-MUN03-FTC03 - The system warns the admin when the selected boundaries overlap with another municipality and prompts for modification
    When I fill overlapping boundary information for municipality
    And I click "Save" button
    Then error message "ERROR" appear for required field

  @TC12632
  Scenario: P&V-MUN03-FTC04 - The system discards changes and returns to the municipality details page
    When I fill boundary information for municipality
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "Municipalities updated" message is not displayed

