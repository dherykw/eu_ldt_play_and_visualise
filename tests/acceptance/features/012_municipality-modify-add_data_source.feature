@TS12636 @TP12512 @mode:serial
Feature: [P&V-MUN04] Add a data source to a municipality (ID: 12636)

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"

  @TC12637
  Scenario: P&V-MUN04-FTC01 - The system successfully added the data source to a municipality
    And I filter data with "MUN_data"
    And I open more "MUN_data" municipality
    And I click "Edit" menu item
    Then a form to edit municipality is displayed
    When add data source "AT_DS_Mun_1" to municipality
    And I click "Save" button
    And I can see Confirmation dialog
    And I click "Save" button
    Then "Municipality updated successfully" message is displayed

  @TC12638
  Scenario: P&V-MUN04-FTC02 - The system does not list data sources already related to the municipality
    And I filter data with "MUN_data"
    And I open more "MUN_data" municipality
    And I click "Edit" menu item
    Then a form to edit municipality is displayed
    When I open data source dropdown in municipality
    Then I can not see data source "AT_DS_Mun_1" already connected to municipality

  @TC12639
  Scenario: P&V-MUN04-FTC03 - The system does not add a data source to a municipality when the addition is cancelled
    And I filter data with "MUN_data"
    And I open more "MUN_data" municipality
    And I click "Edit" menu item
    Then a form to edit municipality is displayed
    When add data source "AT_DS_Mun_2" to municipality
    And I click "Cancel" button
#    TODO
#    Then warning dialog "Discard Changes" appear
#    When I click "Discard" button
    Then "Municipality updated successfully" message is not displayed
    And "AT_Mun_edited" municipality is not displayed in list
