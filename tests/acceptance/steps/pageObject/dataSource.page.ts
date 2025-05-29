import {Locator, Page, expect} from '@playwright/test';
import {CommonPage} from "./common.page";


export class DataSourcePage extends CommonPage {
    readonly dataSourceForm: Locator;
    readonly dataSourceName: Locator;
    readonly dataSourceType: Locator;
    readonly securityConfiguration: Locator;
    readonly securityConfigurationType: Locator;
    readonly securityConfigurationServer: Locator;
    readonly securityConfigurationClientId: Locator;

    constructor(page: Page) {
        super(page);
        this.dataSourceForm = page.getByText('New Data Source');
        this.dataSourceName = page.getByLabel('Name');
        this.dataSourceType = page.getByLabel('Type');
        this.securityConfiguration = page.getByText('Security Configuration');
        this.securityConfigurationType = this.securityConfiguration.getByLabel('Security Configuration Type');
        this.securityConfigurationServer = this.securityConfiguration.getByLabel('Server');
        this.securityConfigurationClientId = this.securityConfiguration.getByLabel('Client ID');

    }

    async dataSourcePageDisplayed(){
        await expect(this.dataSourceForm).toBeVisible()
    }

    async fillDataSourceDetails(name: string, type: string) {
        await this.dataSourceName.fill(name);
        await this.dataSourceType.selectOption(type);
    }

    async fillSecurityConfigurationDetails(type: string, server: string, clientId: string) {
        await this.securityConfigurationType.selectOption(type);
        await this.securityConfigurationServer.fill(server);
        await this.securityConfigurationClientId.fill(clientId);
    }


}
