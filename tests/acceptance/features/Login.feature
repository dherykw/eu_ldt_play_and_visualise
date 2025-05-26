Feature: Login site

  @TC12524
  Scenario: P&V-USE01-FTC01 - The system successful logins with valid credentials
    Given I am on home page
    When I fill credentials for "testUser" User and Login
    Then I see in title "APP Name"
    And the home page is opened

  @TC12527
  Scenario: P&V-USE01-FTC02 - The system displays an error when the login fails with invalid credentials
    Given I am on home page
    When I fill credentials for "notTestUser" User and Login
    Then I should see error message "Invalid username or password."