// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {Locator, Page, expect} from "@playwright/test";
import {CommonPage} from "./common.page";

const UI = {
    FILTER_TOGGLE_BUTTON: "filter icon",
    FILTER_CONTAINER_TESTID: "filters-panel",
    APPLY_BUTTON_LABEL: "Apply",
    CLEAR_BUTTON_LABEL: "Clear filters"
} as const;

const FILTER_TESTID_MAP: Record<string, string> = {
    "Source type": "source-type",
    "Security type": "security-type",
    "Data Source": "datasource",
};

export class FilterPage extends CommonPage {
    readonly filterButton: Locator;
    readonly filterContainer: Locator;

    constructor(page: Page) {
        super(page);
        this.filterButton = page.getByRole("button", {name: UI.FILTER_TOGGLE_BUTTON});
        this.filterContainer = page.getByTestId(UI.FILTER_CONTAINER_TESTID);
    }

    async openFilterPanel() {
        await this.filterButton.click();
        await expect(this.filterContainer).toBeVisible();
    }

    async setFilterField(fieldLabel: string, value: string) {
        await this.filterContainer.getByRole("textbox", { name: fieldLabel }).fill(value);
        await this.filterContainer.getByRole("textbox", { name: fieldLabel }).press('Enter');
    }

    async selectFilterField(fieldLabel: string, value: string) {
        const combobox = this.filterContainer.getByRole("combobox", { name: fieldLabel });
        await combobox.click();
        await combobox.fill(value);
        await this.page.getByRole("option", { name: value }).click();
    }

    async applyFiltersClick() {
        await this.filterContainer.getByRole("button", { name: UI.APPLY_BUTTON_LABEL }).click();
        await this.page.waitForLoadState("networkidle");
    }

    async clearFiltersClick() {
        await this.page.getByRole("button", { name: UI.CLEAR_BUTTON_LABEL }).click();
        await this.page.waitForLoadState("networkidle");
    }

    async verifyMinimumRecordsInList(minimumCount: number) {
        await this.page.waitForLoadState("networkidle");
        const grid = this.page.getByRole("grid");
        await expect(grid).toBeVisible();
        await this.page.waitForTimeout(500);
        const rows = this.page.getByRole("row");
        const count = await rows.count();
        const actualCount = count > 0 ? count - 1 : 0;
        await expect(actualCount).toBeGreaterThanOrEqual(minimumCount);
    }

    async verifyAppliedFilter(fieldLabel: string, value: string) {
        const fieldKey = FILTER_TESTID_MAP[fieldLabel] || fieldLabel.toLowerCase().replace(/\s+/g, "");
        const appliedFilterBox = this.page.getByTestId(`applied-${fieldKey}-filter-box`);
        await expect(appliedFilterBox).toBeVisible();
        await expect(appliedFilterBox).toContainText(`${fieldLabel}:`);
        await expect(appliedFilterBox).toContainText(value);
    }

    async verifyAppliedFilterNotVisible(fieldLabel: string, value: string) {
        const fieldKey = FILTER_TESTID_MAP[fieldLabel] || fieldLabel.toLowerCase().replace(/\s+/g, "");
        const appliedFilterBox = this.page.getByTestId(`applied-${fieldKey}-filter-box`);
        await expect(appliedFilterBox).not.toBeVisible();
    }

    async verifyAllRecordsShowValueInColumn(expectedValue: string, columnName: string) {
        await this.page.waitForLoadState("networkidle");
        const grid = this.page.getByRole("grid");
        await expect(grid).toBeVisible();
        await this.page.waitForTimeout(500);
        
        // Get all rows except the header
        const rows = this.page.getByRole("row");
        const rowCount = await rows.count();
        
        for (let i = 1; i < rowCount; i++) {
            const row = rows.nth(i);
            const cells = row.getByRole("gridcell");
            
            const headerRow = rows.nth(0);
            const headerCells = headerRow.getByRole("columnheader");
            const headerCount = await headerCells.count();
            
            let columnIndex = -1;
            for (let j = 0; j < headerCount; j++) {
                const headerText = await headerCells.nth(j).textContent();
                if (headerText?.trim() === columnName) {
                    columnIndex = j;
                    break;
                }
            }
            
            if (columnIndex === -1) {
                throw new Error(`Column "${columnName}" not found in the grid`);
            }
            
            const cellText = await cells.nth(columnIndex).textContent();
            await expect(cellText?.trim()).toBe(expectedValue);
        }
    }

    async switchToListView() {
        await this.page.waitForLoadState('networkidle');
        const listViewButton = this.page.getByRole('group', {name: 'view toggle'})
            .getByRole('button', {name: 'List view'});
        await listViewButton.click();
        await this.page.waitForLoadState('networkidle');
    }
}
