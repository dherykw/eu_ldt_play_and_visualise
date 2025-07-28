@TS12636 @TP12512 @mode:serial
Feature: [P&V-MUN04] Add a data source to a municipality (ID: 12636)

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"
    And I filter data with "MUN_data"
    And I open more "MUN_data" municipality
    And I click "Edit" menu item
    Then a form to edit municipality is displayed

  @TC12637
  Scenario: P&V-MUN04-FTC01 - The system successfully added the data source to a municipality
    When add data source "AT_DS_2" to municipality
    And I click "Save" button
    And I can see Confirmation dialog
    And I click "Save" button
    Then "Municipality updated successfully" message is displayed

  @TC12638
  Scenario: P&V-MUN04-FTC02 - The system does not list data sources already related to the municipality
    When I open data source dropdown in municipality
    Then I can not see data source "AT_DS_2" already connected to municipality

  @TC12639
  Scenario: P&V-MUN04-FTC03 - The system does not add a data source to a municipality when the addition is cancelled
    When add data source "AT_DS_1" to municipality
    And I click "Cancel" button
    Then "Municipality updated successfully" message is not displayed
    And "AT_Mun_edited" municipality is not displayed in list
