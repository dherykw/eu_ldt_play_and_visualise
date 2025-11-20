# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12523 @TP12510 @mode:serial
Feature: [P&V-USE02] User logout

  @TC12526
  Scenario Outline: P&V-USE02-FTC01 - The system successful logout
    Given I am logged in as <userType>
    When I open user menu
    And I click "Log out" menu item
    Then I can see logout dialog
    When I confirm logout
    Then I am logged out
    And I see in title "Sign in to EU LDT Toolbox"


    Examples:
      | userType   |
      | admin      |
      | technician |
