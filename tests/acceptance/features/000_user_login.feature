@TS12522 @TP12511 @mode:serial
Feature: [P&V-USE01] User login

  @TC12524 @contract
  Scenario Outline: P&V-USE01-FTC01 - The system successful logins with valid credentials
    Given I open home page
    When I fill credentials for "<userType>" User and Login
    Then I see in title "Play & Visualise"
    Then the home page is opened

    Examples:
      | userType         |
      | tool1_admin      |
      | tool1_technician |

  @TC12527
  Scenario: P&V-USE01-FTC02 - The system displays an error when the login fails with invalid credentials
    Given I try to open home page
    When I fill credentials for "notTestUser" User and Login
    Then I should see login error message "Invalid username or password."

  @TC12528
  Scenario: P&V-USE01-FTC03 - The system displays an error when the authentication server unreachable
    Given I open home page
    And the authentication server is unreachable
    When I fill credentials for "tool1_user" User and Login
    Then I am redirected to error page

  @TC12530
  Scenario: P&V-USE01-FTC05 - The system displays an error when there is a successful login with valid credentials but not permission for the tool
    Given I try to open home page
    When I fill username "tool1_noaccess@noaccess.com"
    And I fill password "4b6Dv{Sw2j<9"
    And I click "Sign In" button
    And I click "Accept" button
    Then I see in title "Play & Visualise"
    And no permission error appear

