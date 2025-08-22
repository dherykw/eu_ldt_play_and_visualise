@TS12523 @TP12510 @mode:serial
Feature: [P&V-USE02] User logout

  @TC12526
  Scenario Outline: P&V-USE02-FTC01 - The system successful logout
    Given I open home page
    And I fill credentials for "<userType>" User and Login
    When I open user menu
    And I click "Logout" menu item
    Then I can see logout dialog
    When I confirm logout
    Then I am logged out
    And I see in title "Sign in to EU LDT Toolbox"


    Examples:
      | userType         |
      | tool1_admin      |
      | tool1_technician |
