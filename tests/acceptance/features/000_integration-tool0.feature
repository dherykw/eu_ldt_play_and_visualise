# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
Feature: P&V-INT-TOOL0

  Scenario: Check integration with tool0 - no tool response mock
    Given Mock response from getTools with no applications
    When I am logged in as admin
    Then I should not see Tool menu button

  @axe
  Scenario: Check integration with tool0 - with tool response mock
    Given Mock response from getTools with applications
    When I am logged in as admin
    Then I should see Tool menu button
    When I open Tool menu
    And I select "Identity Management" tool
    Then New page is opened

