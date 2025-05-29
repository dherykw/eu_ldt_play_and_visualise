@TS12540 @TP12536
Feature: [P&V-DAT01] Create and configure a new data source

  Background:
    Given I am logged in as admin
    And I navigate to "Manage Data Source"
    When I click "Create new data source" button
    Then a form to add a new data source is displayed

  @TC12541 @admin
  Scenario: P&V-DAT01-FTC01 - The system successfully creates a new EU LDT Data Platform data source with valid data
    When I select type of data source "EU LDT Data Platform"
    And I filled required fields for data source:
      | Name     | Source Type | Security Type | Server         | Client ID |
      | Platform | type        | type          | localhost:1233 | testId    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed
    And new "EU LDT Data Platform" data source is displayed in list

  @TC12566 @admin
  Scenario: P&V-DAT01-FTC02 - The system successfully creates a new EU LDT Use Cases & Scenarios data source with valid data
    When I select type of data source "EU LDT Use Cases & Scenarios"
    And I filled required fields for data source:
      | Name     | Source Type | Security Type | Server         | Client ID |
      | Scenarios | type        | type          | localhost:1233 | testId    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed
    And new "EU LDT Use Cases & Scenarios" data source is displayed in list

  @TC12568 @admin
  Scenario: P&V-DAT01-FTC03 - The system successfully creates a new External data source with valid data
    When I select type of data source "External"
    And I filled required fields for data source:
      | Name     | Source Type | Security Type | Server         | Client ID |
      | External | type        | type          | localhost:1233 | testId    |
    And I click "Save" button
    Then "A new Data Source has been added as an asset" message is displayed
    And new "External" data source is displayed in list

  @TC12569 @admin
  Scenario Outline: P&V-DAT01-FTC04 - The system displays a validation error when attempting to create a data source with missing required fields
    And I select type of data source "<DataType>"
    When I filled required fields for data source except "<MissingField>"
    And I click "Save" button
    Then error message "<ErrorMessage>" appear

    Examples:
      | DataType                     | MissingField | ErrorMessage |
      | EU LDT Data Platform         |              |              |
      | EU LDT Use Cases & Scenarios |              |              |
      | External                     |              |              |

  @TC12571 @admin
  Scenario Outline: P&V-DAT01-FTC05 - The system displays a validation error when trying to add a data source with invalid data
    And I select type of data source "<DataType>"
    When I filled required fields for data source with invalid value of "<FieldName>"
    And I click "Save" button
    Then error message "<ErrorMessage>" appear

    Examples:
      | DataType                     | FieldName | ErrorMessage |
      | EU LDT Data Platform         |           |              |
      | EU LDT Use Cases & Scenarios |           |              |
      | External                     |           |              |

  @TC12572 @admin @TODO
  Scenario Outline: P&V-DAT01-FTC06 - The system displays a validation error when trying to add a data source that already exists
    And I select type of data source "<DataType>"
    And I filled required fields for data source:
      | Name     | Source Type | Security Type | Server         | Client ID |
      | testName | type        | type          | localhost:1233 | testId    |
    And I click "Save" button
    Then warning message "The Data Source already exists." appear

    Examples:
      | DataType                     |
      | EU LDT Data Platform         |
      | EU LDT Use Cases & Scenarios |
      | External                     |

  @TC12569 @admin
  Scenario Outline: P&V-DAT01-FTC07 - The system does not create a new data source when the creation is cancelled
    And I select type of data source "<DataType>"
    And I filled required fields for data source:
      | Name     | Source Type | Security Type | Server         | Client ID |
      | testName | type        | type          | localhost:1233 | testId    |
    And I click "Cancel" button
    Then "A new Data Source has been added as an asset" message is not displayed
    And new "EU LDT Data Platform" data source is not displayed in list

    Examples:
      | DataType                     |
      | EU LDT Data Platform         |
      | EU LDT Use Cases & Scenarios |
      | External                     |
