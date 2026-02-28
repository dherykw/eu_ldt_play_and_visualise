# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
# Authors:
#   Piotr Gajownik
@TS12671 @TP12518 @mode:serial
Feature: [P&V-LAY03] Delete a data layer (ID: 12671)

  @TC12675
  Scenario: P&V-DAT03-FTC04 - The system displays an error when saves the changes
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I set filter with "DL_Delete"
    And I open more "DL_Delete" in table
    When I click "Delete" menu item
    And maps data layer is unavailable
    And I click "Yes, delete" button
    And error alert message "Error processing the request on the server. Please try again later" appear

  @TC12674
  Scenario: P&V-DAT03-FTC03 - The system does not delete a data layer when the deletion is cancelled
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I set filter with "DL_Delete"
    And I open more "DL_Delete" in table
    When I click "Delete" menu item
    And I click "Cancel" button
    Then "Data layer deleted successfully" message is not displayed


  @TC12672
  Scenario: P&V-DAT03-FTC01 - The system successfully deleted the data layer
    Given I am logged in as technician
    And I navigate to "Data Layers"
    And I set filter with "DL_Delete"
    And I open more "DL_Delete" in table
    When I click "Delete" menu item
    And I click "Yes, delete" button
    Then "Data layer deleted successfully" message is displayed
