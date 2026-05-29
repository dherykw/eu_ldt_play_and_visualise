# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
#   Fernando Navarro Páez
@TS12522 @TP12511 @mode:serial
Feature: [P&V-USE01] User login

  @TC12524 @contract
  Scenario Outline: P&V-USE01-FTC01 - The system successful logins with valid credentials
    Given I am logged in as <userType>
    Then I see in title "Play & Visualise"
    And the home page is opened

    Examples:
      | userType   |
      | admin      |
      | technician |

#  @TC12527 @skip
#    #below test should not be done in TOOL1
#  Scenario: P&V-USE01-FTC02 - The system displays an error when the login fails with invalid credentials
#    Given I try to open home page
#    When I fill credentials for "notTestUser" User and Login
#    Then I should see login error message "Invalid username or password."

  @TC12530 @skip
    #not valid test any more (there are public map that can be displayed)
  Scenario: P&V-USE01-FTC05 - The system displays an error when there is a successful login with valid credentials but not permission for the tool
    When I am logged in as user
    Then I see in title "Play & Visualise"
    And I can see "Error loading the map" information

