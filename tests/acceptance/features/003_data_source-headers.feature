# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12576 @TP12536 @mode:serial
Feature: [P&V-DAT04] Modify a data source

  Background:
    Given I am logged in as admin
    And I navigate to "Data Source"

  @admin
  Scenario: P&V-DAT04-FTC01 - Successfully create Data Source with headers
    When I click "New data source" button
    And I fill required fields for data source:
      | Name       | Source Configuration Type | Source Configuration Url | Security Configuration Type |
      | AT_headers | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  |
    And I add headers for Source Configuration:
      | key   | value  |
      | test1 | value1 |
      | test2 | value2 |
    And I add headers for Security Configuration:
      | key   | value  |
      | test3 | value3 |
      | test4 | value4 |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed


  @admin
  Scenario: P&V-DAT04-FTC02 - Successfully modify Data Source with headers
    And I filter data source with "AT_headers"
    And I open more "AT_headers" data source
    And I click "Edit" menu item
    And I modify headers for Source Configuration:
      | key    | value    | index |
      | modify | newValue | 1     |
    And I modify headers for Security Configuration:
      | key     | value     | index |
      | modify2 | newValue2 | 0     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Data Source updated successfully" message is displayed


  @admin
  Scenario: P&V-DAT04-FTC03 - Successfully remove Data Source with headers
    And I filter data source with "AT_headers"
    And I open more "AT_headers" data source
    And I click "Edit" menu item
    And I remove headers for Source Configuration:
      | index |
      | 1     |
    And I remove headers for Security Configuration:
      | index |
      | 0     |
    And I click "Save" button
    Then warning dialog "Save" appear
    When I click "Save" button
    Then "Data Source updated successfully" message is displayed

  @admin
  Scenario: P&V-DAT04-FTC04 - Missing value - create Data Source with headers
    When I click "New data source" button
    And I fill required fields for data source:
      | Name           | Source Configuration Type | Source Configuration Url | Security Configuration Type |
      | AT_headers_e_1 | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  |
    And I add headers for Source Configuration:
      | key   | value  |
      | test1 |        |
      | test2 | value2 |
    And I click "Save" button
    Then error message "This field is required" appear for required field

  @admin
  Scenario: P&V-DAT04-FTC04_1 - Missing key - create Data Source with headers
    When I click "New data source" button
    And I fill required fields for data source:
      | Name           | Source Configuration Type | Source Configuration Url | Security Configuration Type |
      | AT_headers_e_2 | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  |
    And I add headers for Source Configuration:
      | key | value  |
      |     | value2 |
    And I click "Save" button
    Then error message "This field is required" appear for required field

  @admin
  Scenario: P&V-DAT04-FTC05 - Missing value - modify Data Source with headers
    And I filter data source with "AT_headers"
    And I open more "AT_headers" data source
    And I click "Edit" menu item
    And I modify headers for Source Configuration:
      | key   | value | index |
      | test1 |       | 0     |
    And I click "Save" button
    Then error message "This field is required" appear for required field

  @admin
  Scenario: P&V-DAT04-FTC05_1 - Missing key - modify Data Source with headers
    And I filter data source with "AT_headers"
    And I open more "AT_headers" data source
    And I click "Edit" menu item
    And I modify headers for Source Configuration:
      | key | value | index |
      |     | test1 | 0     |
    And I click "Save" button
    Then error message "This field is required" appear for required field
