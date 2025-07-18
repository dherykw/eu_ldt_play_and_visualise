@TS12540 @TP12536 @mode:serial
Feature: [P&V-DAT01] Create and configure a new data source

  Background:
    Given I am logged in as admin
    And I navigate to "Data Sources"
    When I click "New data source" button
    Then a form to add a new data source is displayed

  @TC12541 @admin @axe
  Scenario: P&V-DAT01-FTC01 - The system successfully creates a new EU LDT Data Platform data source with valid data
    When I fill required fields for data source:
      | Name        | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Platform | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed
    And I filter data source with "AT_Platform"
    And new "AT_Platform" data source is displayed in list

  @preconditions
  Scenario: Add Data Source for MUN tests
    When I fill required fields for data source:
      | Name     | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | MUN_test | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed
    And I close displayed dialog
    And I click "New data source" button
    When I fill required fields for data source:
      | Name     | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_DS_2 | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed
    And I close displayed dialog
    And I click "New data source" button
    When I fill required fields for data source:
      | Name     | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_DS_1 | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed

  @TC12566 @admin
  Scenario: P&V-DAT01-FTC02 - The system successfully creates a new EU LDT Use Cases & Scenarios data source with valid data
    When I fill required fields for data source:
      | Name         | Source Configuration Type    | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Scenarios | EU LDT Use Cases & Scenarios | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed
    And I filter data source with "AT_Scenarios"
    And new "AT_Scenarios" data source is displayed in list

  @TC12568 @admin
  Scenario: P&V-DAT01-FTC03 - The system successfully creates a new External data source with valid data
    When I fill required fields for data source:
      | Name        | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_External | External                  | http://localhost:1233/   | EXTERNAL OAUTH2             | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed
    And I filter data source with "AT_External"
    And new "AT_External" data source is displayed in list

  @TC12569 @admin @axe
  Scenario Outline: P&V-DAT01-FTC04 - The system displays a validation error when attempting to create a data source with missing required fields
    When I fill required fields for data source:
      | Name   | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server  | Client ID  | Client Secret  |
      | <Name> | <SourceConfigurationType> | <SourceConfigurationUrl> | <SecurityConfigurationType> | <AuthServer> | <ClientID> | <ClientSecret> |
    And I click "Save" button
    Then error message "This field is required" appear for required field

    Examples:
      | Name        | SourceConfigurationType | SourceConfigurationUrl | SecurityConfigurationType | AuthServer             | ClientID | ClientSecret |
      |             | EU LDT Data Platform    | http://localhost:1233/ | EXTERNAL OAUTH2           | http://localhost:1233/ | testId   | testSecret   |
      | AT_TestName |                         | http://localhost:1233/ | EXTERNAL OAUTH2           | http://localhost:1233/ | testId   | testSecret   |
      | AT_TestName | EU LDT Data Platform    |                        | EXTERNAL OAUTH2           | http://localhost:1233/ | testId   | testSecret   |
      | AT_TestName | EU LDT Data Platform    | http://localhost:1233/ |                           | http://localhost:1233/ | testId   | testSecret   |
      | AT_TestName | EU LDT Data Platform    | http://localhost:1233/ | EXTERNAL OAUTH2           |                        | testId   | testSecret   |
      | AT_TestName | EU LDT Data Platform    | http://localhost:1233/ | EXTERNAL OAUTH2           | http://localhost:1233/ |          | testSecret   |
      | AT_TestName | EU LDT Data Platform    | http://localhost:1233/ | EXTERNAL OAUTH2           | http://localhost:1233/ | testId   |              |

  @TC12571 @admin
  Scenario Outline: P&V-DAT01-FTC05 - The system displays a validation error when trying to add a data source with invalid data
    When I fill required fields for data source:
      | Name   | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server  | Client ID  | Client Secret  |
      | <Name> | EU LDT Data Platform      | <SourceConfigurationUrl> | EXTERNAL OAUTH2             | <AuthServer> | <ClientID> | <ClientSecret> |
    And I click "Save" button
    Then error message "<ErrorMessage>" appear for field

    Examples:
      | Name    | SourceConfigurationUrl | AuthServer             | ClientID | ClientSecret | ErrorMessage |
      | AT_name | localhost              | http://localhost:1233/ | testId   | testSecret   | Invalid URL  |
      | AT_name | http://localhost:1233/ | localhost              | testId   | testSecret   | Invalid URL  |

  @TC12572 @admin
  Scenario: P&V-DAT01-FTC06 - The system displays a validation error when trying to add a data source that already exists
    When I fill required fields for data source:
      | Name        | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Platform | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    Then error message "Data Source name already exists" appear for field


  @TC12569 @admin
  Scenario Outline: P&V-DAT01-FTC07 - The system does not create a new data source when the creation is cancelled
    When I fill required fields for data source:
      | Name        | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Platform | <DataType>                | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Cancel" button
    Then "A new Data Source has been added as an asset" message is not displayed

    Examples:
      | DataType                     |
      | EU LDT Data Platform         |
      | EU LDT Use Cases & Scenarios |
      | External                     |
