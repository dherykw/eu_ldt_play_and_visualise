# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TP12611 @TS12626 @TS12627 @mode:serial @technician @skip
Feature: [P&V-REP04] Generate a scheduled report
  [P&V-REP05] Display a report instance

  Background:
    Given I am logged in as technician
    And I navigate to "Maps"
    And I open more "testMap2" in maps
    And I click "Reports" menu item


