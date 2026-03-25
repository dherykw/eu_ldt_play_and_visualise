# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12605 @TP12512 @mode:serial
Feature: [P&V-MUN02] Modify the configuration of a municipality

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"
    And I filter data with "MUN_modify"
    And I open more "MUN_modify" municipality
    And I click "Edit" menu item
    Then a form to edit municipality is displayed

  @TC12607
  Scenario Outline: P&V-MUN02-FTC02 - The system displays a validation error when attempting to modify a municipality with missing required fields
    When I fill municipality without "<missingField>" value
    Then error message "This field is required" appear for required field

    Examples:
      | missingField  |
      | Name          |
      | Region        |
#      | Data Sources   | Field is not required
      | Min Latitude  |
      | Max Latitude  |
      | Min Longitude |
      | Max Longitude |


#  @TC12608
#  Scenario: P&V-MUN02-FTC03 - The system displays a validation error when attempting to modify a municipality with invalid fields
#    Covered in modify_boundaries

  @TC12609
  Scenario: P&V-MUN02-FTC04 - The system handles a database error during the municipality modification process
    When I edit required fields for municipality "AT_Mun_edited"
    And municipality connection to database is unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Error processing the request on the server. Please try again later" appear for field

  @TC12610
  Scenario: P&V-MUN02-FTC05 - The system does not save the municipality changes when the modification is cancelled
    When I edit required fields for municipality "AT_Mun_edited"
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "AT_Mun_edited" municipality is not displayed in list

  @TC12611
  Scenario: P&V-MUN02-FTC06 - The system does not allow modifying a municipality name to match an already existing name
    When I edit required fields for municipality "MUN_test"
    Then error message "Municipality name already exists" appear for field

  @TC12606
  Scenario: P&V-MUN02-FTC01 - The system successfully saves the updated municipality with valid data
    When I edit required fields for municipality "AT_Mun_edited"
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Municipality updated successfully" appear for field
    And I filter data with "AT_Mun_edited"
    Then "AT_Mun_edited" municipality is displayed in list
