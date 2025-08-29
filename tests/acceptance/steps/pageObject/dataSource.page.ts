import {Locator, Page, expect} from "@playwright/test";
import {CommonPage} from "./common.page";

export interface DataSourceConfiguration {
    Name: string;
    "Source Configuration Type": string;
    "Source Configuration Url": string;
    "Security Configuration Type": string;
    "Auth Server"?: string;
    "Client ID"?: string;
    "Client Secret"?: string;
}

export class DataSourcePage extends CommonPage {
    readonly dataSourceForm: Locator;
    readonly dataSourceName: Locator;
    readonly dataSourceType: Locator;
    readonly securityConfiguration: Locator;
    readonly securityConfigurationType: Locator;
    readonly securityConfigurationServer: Locator;
    readonly securityConfigurationClientId: Locator;
    readonly clearButton: (label: string) => Locator;
    readonly addHeadersSourceButton: Locator;
    readonly headerSourceKey: (index: number) => Locator;
    readonly headerSourceValue: (index: number) => Locator;
    readonly headerSourceDelete: (index: number) => Locator;
    readonly addHeadersSecurityButton: Locator;
    readonly headerSecurityKey: (index: number) => Locator;
    readonly headerSecurityValue: (index: number) => Locator;
    readonly headerSecurityDelete: (index: number) => Locator;

    constructor(page: Page) {
        super(page);
        this.dataSourceForm = page.getByTestId("data-source-form");
        this.dataSourceName = page.getByLabel("Name");
        this.dataSourceType = page.getByLabel("Type");
        this.securityConfiguration = page.getByText("Security Configuration");
        this.securityConfigurationType = this.page.getByRole("combobox", {name: "Security Type"});
        this.securityConfigurationServer = this.securityConfiguration.getByLabel("Server");
        this.securityConfigurationClientId = this.securityConfiguration.getByLabel("Client ID");
        this.clearButton = (label: string) => this.page.getByRole('region').filter({hasText: new RegExp(label)}).getByLabel('Clear')
        this.addHeadersSourceButton = this.page.getByTestId('sourceConfiguration.headers-add-button');
        this.headerSourceKey = (index: number) => this.page.getByTestId(`sourceConfiguration.headers-key-${index}`);
        this.headerSourceValue = (index: number) => this.page.getByTestId(`sourceConfiguration.headers-value-${index}`);
        this.headerSourceDelete = (index: number) => this.page.getByTestId(`sourceConfiguration.headers-delete-${index}`);
        this.addHeadersSecurityButton = this.page.getByTestId('securityConfiguration.headers-add-button');
        this.headerSecurityKey = (index: number) => this.page.getByTestId(`securityConfiguration.headers-key-${index}`);
        this.headerSecurityValue = (index: number) => this.page.getByTestId(`securityConfiguration.headers-value-${index}`);
        this.headerSecurityDelete = (index: number) => this.page.getByTestId(`securityConfiguration.headers-delete-${index}`);
    }

    async dataSourceFormDisplayed() {
        await expect(this.dataSourceForm)
            .toBeVisible();
    }

    async fillDataSourceDetails(name: string, type: string, sourceUrl: string) {
        await this.page.getByRole("textbox", {name: "Name"})
            .fill(name);
        if (type !== "") {
            await this.page.getByRole("combobox", {name: "Source Type"})
                .click();
            await this.page.getByRole("option", {name: type})
                .click();
        } else {
            await this.page.getByRole("combobox", {name: "Source Type"})
                .focus();
            if (await this.clearButton("Source Type").isVisible()) {
                await this.clearButton("Source Type").click();
            }
        }
        await this.page.getByRole("textbox", {name: "Source URL"})
            .fill(sourceUrl);
    }

    async fillSecurityConfigurationDetails(securityData: any) {
        const {type, server, clientId, clientSecret} = securityData;
        if (type) {
            if (type !== "") {
                await this.securityConfigurationType.click();
                await this.page.getByRole("option", {name: type})
                    .click();
            } else {
                await this.page.getByRole("combobox", {name: "Security Type"})
                    .focus();
                if (await this.clearButton("Security Type").isVisible()) {
                    await this.clearButton("Security Type").click();
                }
            }
        }
        if (server !== undefined) await this.page.getByRole("textbox", {name: "Auth Server"})
            .fill(server);
        if (clientId !== undefined) await this.page.getByRole("textbox", {name: "Client ID"})
            .fill(clientId);
        if (clientSecret !== undefined) {
            await this.page.getByRole("textbox", {name: "Client Secret"})
                .fill(clientSecret);
            await this.page.getByRole("textbox", {name: "Client Secret"}).press("Tab");
        }
    }

    async fillDataSourceForm(data: DataSourceConfiguration) {
        await this.fillDataSourceDetails(data.Name, data["Source Configuration Type"], data["Source Configuration Url"]);
        await this.fillSecurityConfigurationDetails({
            type: data["Security Configuration Type"],
            server: data["Auth Server"],
            clientId: data["Client ID"],
            clientSecret: data["Client Secret"]
        });
    }

    async addHeadersToConfigurations(config: string, data: any) {
        if (config === "Source") {
            for (let i = 0; i < data.length; i++) {
                await this.addHeadersSourceButton.click();
                await this.headerSourceKey(i)
                    .fill(data[i].key);
                await this.headerSourceValue(i)
                    .fill(data[i].value);
                await this.headerSourceValue(i)
                    .press('Tab')
            }
        } else if (config === "Security") {
            for (let i = 0; i < data.length; i++) {
                await this.addHeadersSecurityButton.click();
                await this.headerSecurityKey(i)
                    .fill(data[i].key);
                await this.headerSecurityValue(i)
                    .fill(data[i].value);
                await this.headerSecurityValue(i)
                    .press('Tab')
            }
        }
    }

    async modifyHeadersInConfigurations(config: string, data: any) {
        if (config === "Source") {
            for (let i = 0; i < data.length; i++) {
                expect(data[i].index).not.toBeNull();
                const dataIndex = Number(data[i].index)
                await this.headerSourceKey(dataIndex)
                    .fill(data[i].key);
                await this.headerSourceValue(dataIndex)
                    .fill(data[i].value);
                await this.headerSourceValue(dataIndex)
                    .press('Tab')
            }
        } else if (config === "Security") {
            for (let i = 0; i < data.length; i++) {
                expect(data[i].index).not.toBeNull();
                const dataIndex = Number(data[i].index)
                await this.headerSecurityKey(dataIndex)
                    .fill(data[i].key);
                await this.headerSecurityValue(dataIndex)
                    .fill(data[i].value);
                await this.headerSecurityValue(dataIndex)
                    .press('Tab')
            }
        }
    }
    async removeHeadersFromConfigurations(config: string, data: any) {
        if (config === "Source") {
            for (let i = 0; i < data.length; i++) {
                expect(data[i].index).not.toBeNull();
                const dataIndex = Number(data[i].index)
                await this.headerSourceDelete(dataIndex)
                    .click();
            }
        } else if (config === "Security") {
            for (let i = 0; i < data.length; i++) {
                expect(data[i].index).not.toBeNull();
                const dataIndex = Number(data[i].index)
                await this.headerSecurityDelete(dataIndex)
                    .click();
            }
        }
    }

}
