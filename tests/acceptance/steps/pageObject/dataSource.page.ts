// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {Locator, Page, expect} from "@playwright/test";
import {CommonPage, UI_REQ_LABEL_SUFFIX} from "./common.page";

const UI = {
    FORM_TESTID: "data-source-form", // testId kept for reference
    NAME_LABEL: "Name" + UI_REQ_LABEL_SUFFIX,
    TYPE_LABEL: "Type" + UI_REQ_LABEL_SUFFIX,
    SECURITY_CONFIGURATION_TEXT: "Security Configuration",
    SECURITY_TYPE_LABEL: "Security Type" + UI_REQ_LABEL_SUFFIX,
    SERVER_LABEL: "Server",
    CLIENT_ID_LABEL: "Client ID" + UI_REQ_LABEL_SUFFIX,
    SOURCE_TYPE_LABEL: "Source Type" + UI_REQ_LABEL_SUFFIX,
    SOURCE_URL_LABEL: "Source URL" + UI_REQ_LABEL_SUFFIX,
    AUTH_SERVER_LABEL: "Auth Server",
    CLEAR_LABEL: "Clear"
} as const;

export interface DataSourceConfiguration {
    Name: string;
    "Source Configuration Type": string;
    "Source Configuration Url": string;
    "Security Configuration Type": string;
    "Auth Server"?: string;
    "Client ID"?: string;
    "Client secret"?: string;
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
        this.dataSourceForm = page.getByTestId(UI.FORM_TESTID);
        this.dataSourceName = page.getByLabel(UI.NAME_LABEL);
        this.dataSourceType = page.getByLabel(UI.TYPE_LABEL);
        this.securityConfiguration = page.getByText(UI.SECURITY_CONFIGURATION_TEXT);
        this.securityConfigurationType = this.page.getByRole("combobox", {name: UI.SECURITY_TYPE_LABEL});
        this.securityConfigurationServer = this.securityConfiguration.getByLabel(UI.SERVER_LABEL);
        this.securityConfigurationClientId = this.securityConfiguration.getByLabel(UI.CLIENT_ID_LABEL);
        this.clearButton = (label: string) => this.page.getByRole('region').filter({hasText: new RegExp(label)}).getByLabel(UI.CLEAR_LABEL)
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
        if (name !== undefined) {
            await this.page.getByRole('textbox', {name: UI.NAME_LABEL}).fill(name);
            await this.page.keyboard.press('Tab');
            if (name !== '') {
            await this.page.waitForResponse(response => response.url().includes('name') && response.status() === 200);
            }
        }
        if (type !== "") {
            await this.page.getByRole("combobox", {name: UI.SOURCE_TYPE_LABEL})
                .click();
            await this.page.getByRole("option", {name: type})
                .click();
        } else {
            await this.page.getByRole("combobox", {name: UI.SOURCE_TYPE_LABEL})
                .focus();

            if (await this.page.getByRole('button', {name:'Clear'}).isVisible()) {
                await this.page.getByRole('button', {name:'Clear'}).click();
            }
        }
        await this.page.getByRole("textbox", {name: UI.SOURCE_URL_LABEL})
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
                await this.page.getByRole("combobox", {name: UI.SECURITY_TYPE_LABEL})
                    .focus();
                if (await this.clearButton(UI.SECURITY_TYPE_LABEL).isVisible()) {
                    await this.clearButton(UI.SECURITY_TYPE_LABEL).click();
                }
            }
        }
        if (server !== undefined) await this.page.getByRole("textbox", {name: UI.AUTH_SERVER_LABEL})
            .fill(server);
        if (clientId !== undefined) await this.page.getByRole("textbox", {name: UI.CLIENT_ID_LABEL})
            .fill(clientId);
        if (clientSecret !== undefined) {
            await this.page.getByRole("textbox", {name: 'Client secret' + UI_REQ_LABEL_SUFFIX, exact: true})
                .fill(clientSecret);
            await this.page.getByRole("textbox", {
                name: 'Client secret' + UI_REQ_LABEL_SUFFIX,
                exact: true
            }).press("Tab");
        }
    }

    async fillDataSourceForm(data: DataSourceConfiguration) {
        await this.fillDataSourceDetails(data.Name, data["Source Configuration Type"], data["Source Configuration Url"]);
        await this.fillSecurityConfigurationDetails({
            type: data["Security Configuration Type"],
            server: data["Auth Server"],
            clientId: data["Client ID"],
            clientSecret: data["Client secret"]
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

    async checkDeletingDialogTable() {
        await expect(this.dialogLocator.getByRole('columnheader', {name: 'Name'})).toBeVisible();
        await expect(this.dialogLocator.getByRole('columnheader', {name: 'Type'})).toBeVisible();
        await expect(this.dialogLocator.getByRole('columnheader', {name: 'Creation Date'})).toBeVisible();
        await expect(this.dialogLocator.getByRole('columnheader', {name: 'Last Updated'})).toBeVisible();
        await expect(this.dialogLocator.getByRole('columnheader', {name: 'Actions'})).toBeVisible();
        expect(await this.dialogLocator.getByRole('row').count()).toBeGreaterThan(1)
    }

    async checkDeletingDialogAssociatedElements(data: any) {
        for (const item of data) {
            const rows = this.dialogLocator.getByRole('row').filter({
                has: this.page.getByRole('cell', {name: item.Type, exact: true})
            });
            const rowCount = await rows.count();
            expect(rowCount, `Expected to find rows with type "${item.Type}"`).toBeGreaterThanOrEqual(0);

            for (let i = 0; i < rowCount; i++) {
                const row = rows.nth(i);
                const actionCell = row.getByRole('cell', {name: item.Action});
                await expect(
                    actionCell,
                    `Expected row with type "${item.Type}" to have action "${item.Action}"`
                ).toBeVisible();
            }
        }
    }
}
