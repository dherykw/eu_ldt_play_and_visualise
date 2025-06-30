@TS12636 @TP12512 @skip @mode:serial
Feature: [P&V-MUN04] Add a data source to a municipality (ID: 12636)

  Background:
    Given I am logged in as admin
    And I navigate to "Municipalities"
    And I open more "AT_Edit_P" municipality
    And I click "Edit" menu item
    Then a form to edit municipality is displayed

  @TC12637
  Scenario: P&V-MUN04-FTC01 - The system successfully added the data source to a municipality
    When add data source "AT_DS_2" to municipality
    And I click "Save" button
    Then "Municipalities updated" message is displayed

  @TC12638
  Scenario: P&V-MUN04-FTC02 - The system does not list data sources already related to the municipality
    When I open data source dropdown in municipality
    Then I can not see data source already connected to municipality

  @TC12639
  Scenario: P&V-MUN04-FTC03 - The system does not add a data source to a municipality when the addition is cancelled
    When I fill required fields for municipality "AT_Mun_edited"
    And I click "Cancel" button
    Then I can see Cancel dialog
