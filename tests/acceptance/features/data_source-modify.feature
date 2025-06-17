@TS12576 @TP12536
Feature: [P&V-DAT02] Modify a data source

  Background:
    Given I am logged in as admin
    And I navigate to "Data Source"

  @TC12577 @admin
  Scenario: P&V-DAT02-FTC01 - The system successfully modified an EU LDT Data Platform data source with valid data
    When I click "New data source" button
    And I filled required fields for data source:
      | Name             | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_Platform | EU LDT Data Platform      | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    And I close displayed dialog
    And I filter data source with "AT_Edit_Platform"
    And I open more "AT_Edit_Platform" data source
    And I click "Edit" menu item
    When I filled required fields for data source:
      | Name      | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_P | EU LDT Data Platform      | http://localhost:3211/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:3211/ | edited    | edited        |
    And I click "Save" button
    Then "Data Source updated successfully" message is displayed
    And I filter data source with "AT_Edit_P"
    And new "AT_Edit_P" data source is displayed in list

  @TC12578 @admin
  Scenario: P&V-DAT02-FTC02 - The system successfully modified an EU LDT Use Cases & Scenarios data source with valid data
    When I click "New data source" button
    And I filled required fields for data source:
      | Name        | Source Configuration Type    | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_Use | EU LDT Use Cases & Scenarios | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    And I close displayed dialog
    And I filter data source with "AT_Edit_Use"
    And I open more "AT_Edit_Use" data source
    And I click "Edit" menu item
    When I filled required fields for data source:
      | Name      | Source Configuration Type    | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_U | EU LDT Use Cases & Scenarios | http://localhost:3211/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:3211/ | edited    | edited        |
    And I click "Save" button
    Then "Data Source updated successfully" message is displayed
    And I filter data source with "AT_Edit_U"
    And new "AT_Edit_U" data source is displayed in list


  @TC12579 @admin
  Scenario: P&V-DAT02-FTC03 - The system successfully modified an External data source with valid data
    When I click "New data source" button
    And I filled required fields for data source:
      | Name             | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_External | External                  | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    And I close displayed dialog
    And I filter data source with "AT_Edit_External"
    And I open more "AT_Edit_External" data source
    And I click "Edit" menu item
    When I filled required fields for data source:
      | Name      | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_E | External                  | http://localhost:3211/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:3211/ | edited    | edited        |
    And I click "Save" button
    Then "Data Source updated successfully" message is displayed
    And I filter data source with "AT_Edit_E"
    And new "AT_Edit_E" data source is displayed in list

  @TC12580 @admin
  Scenario Outline: P&V-DAT02-FTC04 - The system displays a validation error when attempting to modify a data source with missing required fields
    And I filter data source with "AT_Edit_P"
    And I open more "AT_Edit_P" data source
    And I click "Edit" menu item
    When I filled required fields for data source:
      | Name   | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server  | Client ID  | Client Secret  |
      | <Name> | <SourceConfigurationType> | <SourceConfigurationUrl> | <SecurityConfigurationType> | <AuthServer> | <ClientID> | <ClientSecret> |
    Then error message "This field is required" appear for required field

    Examples:
      | Name      | SourceConfigurationType | SourceConfigurationUrl | SecurityConfigurationType | AuthServer             | ClientID | ClientSecret |
      |           | EU LDT Data Platform    | http://localhost:1233/ | EXTERNAL OAUTH2           | http://localhost:1233/ | testId   | testSecret   |
      | AT_Edit_P |                         | http://localhost:1233/ | EXTERNAL OAUTH2           | http://localhost:1233/ | testId   | testSecret   |
      | AT_Edit_P | EU LDT Data Platform    |                        | EXTERNAL OAUTH2           | http://localhost:1233/ | testId   | testSecret   |
      | AT_Edit_P | EU LDT Data Platform    | http://localhost:1233/ |                           | http://localhost:1233/ | testId   | testSecret   |
      | AT_Edit_P | EU LDT Data Platform    | http://localhost:1233/ | EXTERNAL OAUTH2           |                        | testId   | testSecret   |
      | AT_Edit_P | EU LDT Data Platform    | http://localhost:1233/ | EXTERNAL OAUTH2           | http://localhost:1233/ |          | testSecret   |
      | AT_Edit_P | EU LDT Data Platform    | http://localhost:1233/ | EXTERNAL OAUTH2           | http://localhost:1233/ | testId   |              |

  @TC12580 @admin
  Scenario Outline: P&V-DAT02-FTC05 - The system displays a validation error when trying to modify a data source with invalid data
    And I filter data source with "AT_Edit_P"
    And I open more "AT_Edit_P" data source
    And I click "Edit" menu item
    When I filled required fields for data source:
      | Name   | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server  | Client ID  | Client Secret  |
      | <Name> | EU LDT Data Platform      | <SourceConfigurationUrl> | EXTERNAL OAUTH2             | <AuthServer> | <ClientID> | <ClientSecret> |
    And I click "Save" button
    Then error message "Invalid URL" appear for required field

    Examples:
      | Name     | SourceConfigurationUrl | AuthServer             | ClientID | ClientSecret |
      | TestName | test                   | http://localhost:1233/ | testId   | testSecret   |
      | TestName | http://localhost:1233/ | test                   | testId   | testSecret   |

  @TC12582 @admin
  Scenario: P&V-DAT02-FTC06 - The system displays a validation error when trying to modify a data source into one that already exists
    And I click "New data source" button
    And I filled required fields for data source:
      | Name       | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_Ex | External                  | http://localhost:1233/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:1233/ | testId    | testSecret    |
    And I click "Save" button
    And I filter data source with "AT_Edit_Ex"
    And I open more "AT_Edit_Ex" data source
    And I click "Edit" menu item
    When I filled required fields for data source:
      | Name      | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_P | External                  | http://localhost:3211/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:3211/ | edited    | edited        |
    Then error message "Data Source name already exists" appear for field

  @TC12577 @admin
  Scenario: P&V-DAT02-FTC07 - The system does not modify a data source when the creation is cancelled
    And I filter data source with "AT_Edit_P"
    And I open more "AT_Edit_P" data source
    And I click "Edit" menu item
    When I filled required fields for data source:
      | Name       | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_PL | EU LDT Data Platform      | http://localhost:3211/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:3211/ | edited    | edited        |
    And I click "Cancel" button
    Then "Data Source has been updated." message is not displayed
    And new "AT_Edit_PL" data source is not displayed in list

  @TC12589 @admin
  Scenario: P&V-DAT02-FTC08 - The system does not modify the data source when the system is unavailable
    And I filter data source with "AT_Edit_P"
    And I open more "AT_Edit_P" data source
    And I click "Edit" menu item
    When I filled required fields for data source:
      | Name       | Source Configuration Type | Source Configuration Url | Security Configuration Type | Auth Server            | Client ID | Client Secret |
      | AT_Edit_PL | EU LDT Data Platform      | http://localhost:3211/   | EU LDT IDENTITY MANAGEMENT  | http://localhost:3211/ | edited    | edited        |
    And data source is unavailable for saving
    And I click "Save" button
    Then "Data Source has been updated." message is not displayed
    And new "AT_Edit_PL" data source is not displayed in list
    And error message "Error saving Data Source" appear
