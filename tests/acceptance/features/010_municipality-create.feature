# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
#   Fernando Navarro Páez
@TS12598 @TP12512
Feature: [P&V-MUN01] Create and configure a new municipality

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"

  @TC12599 @admin @axe
  Scenario: P&V-MUN01-FTC01 - (AA) The system successfully creates a new municipality with valid data
    When I click "Create" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_Mun-FTC01"
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new Municipality has been added" message is displayed
    And I filter data with "AT_Mun-FTC01"
    And new "AT_Mun-FTC01" municipality is displayed in list

  @TC12600 @admin @axe
  Scenario Outline: P&V-MUN01-FTC02 - (AA) The system displays a validation error when attempting to create a municipality with missing required fields
    When I click "Create" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_Mun_test"
    When I fill municipality without "<missingField>" value
    Then error message "This field is required" appear for required field

    Examples:
      | missingField  |
      | Name          |
      | Region        |
      | Min Latitude  |
      | Max Latitude  |
      | Min Longitude |
      | Max Longitude |


  @TC12601 @admin
  Scenario Outline: P&V-MUN01-FTC03 - The system displays a validation error when attempting to create a municipality with invalid fields
    When I click "Create" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "MUN_test_<name>"
    When I fill invalid boundary information for municipality field "<invalidField>"
    Then error message "Invalid value" appear for field

    Examples:
      | name | invalidField  |
      | 00   | Min Latitude  |
      | 01   | Max Latitude  |
      | 02   | Min Longitude |
      | 03   | Max Longitude |

  @TC12602 @admin
  Scenario: P&V-MUN01-FTC04 - The system handles a database error during the municipality creation process
    When I click "Create" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_Mun"
    And municipality connection to database is unavailable
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then error message "Error processing the request on the server. Please try again later" appear for field

  @TC12603 @admin
  Scenario: P&V-MUN01-FTC05 - The system does not create a new municipality when the creation is cancelled
    When I click "Create" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_Mun1"
    And I click "Cancel" button
    Then warning dialog "Discard" appear
    When I click "Discard" button
    Then "A new Municipality has been added" message is not displayed


  @TC12604 @admin
  Scenario: P&V-MUN01-FTC06 - The system does not allow creating a municipality with an already existing name
    When I click "Create" button
    Then a form to add a new municipality is displayed
    When I fill required fields for municipality "AT_duplicate"
    Then error message "Municipality name already exists" appear for field


