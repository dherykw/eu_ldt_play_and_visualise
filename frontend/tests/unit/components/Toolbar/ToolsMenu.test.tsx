// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ToolsMenu, { ToolsMenuProps } from '../../../../src/components/Toolbar/ToolsMenu';

const MOCK_SVG_ICON_BASE64 = `MOCK_SVG_ICON_BASE64_${Date.now()}`;

describe('ToolsMenu', () => {
  const mockToolsData: ToolsMenuProps['toolsData'] = {
    groups: [
      {
        name: 'Group A',
        order: 2,
        applications: [
          { order: 2, name: 'App A2', url: 'https://appa2.com' },
          {
            order: 1,
            name: 'App A1',
            url: 'https://appa1.com',
            icon: MOCK_SVG_ICON_BASE64,
          },
        ],
      },
      {
        name: 'Group B',
        order: 1,
        applications: [{ order: 1, name: 'App B1', url: 'https://appb1.com' }],
      },
      {
        name: 'Group C',
        order: 3,
        applications: [],
      },
    ],
  };

  const renderToolsMenu = (props: Partial<ToolsMenuProps> = {}) => {
    // A mock anchor element is required for the <Menu> component to be visible
    const anchor = document.createElement('div');

    const defaultProps: ToolsMenuProps = {
      toolsData: mockToolsData,
      anchorEl: anchor,
      handleClose: jest.fn(),
    };
    return render(
      <ToolsMenu
        toolsData={props.toolsData ?? defaultProps.toolsData}
        anchorEl={props.anchorEl ?? defaultProps.anchorEl}
        handleClose={props.handleClose ?? defaultProps.handleClose}
      />,
    );
  };

  test('renders tool groups and applications in correct order', () => {
    renderToolsMenu();

    const listItems = screen.getAllByRole('button');
    const groupBIndex = listItems.findIndex((item) => item.textContent?.startsWith('Group B'));
    const groupAIndex = listItems.findIndex((item) => item.textContent?.startsWith('Group A'));
    const groupCIndex = listItems.findIndex((item) => item.textContent?.startsWith('Group C'));

    expect(groupBIndex).toBeLessThan(groupAIndex);
    expect(groupAIndex).toBeLessThan(groupCIndex);

    const appA1 = screen.getByText('App A1');
    const appA2 = screen.getByText('App A2');
    expect(appA1.compareDocumentPosition(appA2)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test('toggles group collapse state on click', async () => {
    renderToolsMenu();
    const groupAHeader = screen.getByRole('button', { name: /Group A/ });

    await userEvent.click(groupAHeader);
    await waitFor(() => {
      expect(screen.queryByText('App A1')).not.toBeInTheDocument();
    });

    await userEvent.click(groupAHeader);
    await waitFor(() => {
      expect(screen.getByText('App A1')).toBeInTheDocument();
    });
  });

  test('application links have correct href and target', () => {
    renderToolsMenu();
    const appA1Link = screen.getByText('App A1');
    expect(appA1Link.closest('a')).toHaveAttribute('href', 'https://appa1.com');
    expect(appA1Link.closest('a')).toHaveAttribute('target', '_blank');
    expect(appA1Link.closest('a')).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('renders icon when provided and falls back to AppsIcon', () => {
    renderToolsMenu();

    const appA1ListItem = screen.getByText('App A1').closest('a');
    const appA1Icon = appA1ListItem?.querySelector('img');
    expect(appA1Icon).toBeInTheDocument();
    expect(appA1Icon).toHaveAttribute('src', MOCK_SVG_ICON_BASE64);
    expect(appA1Icon).toHaveAttribute('alt', 'App A1');

    const appA2ListItem = screen.getByText('App A2').closest('a');
    const appA2Icon = appA2ListItem?.querySelector('svg');
    expect(appA2Icon).toBeInTheDocument();
  });

  test('handles empty toolsData', () => {
    renderToolsMenu({ toolsData: { groups: [] } });
    expect(screen.queryByText('Group A')).not.toBeInTheDocument();
  });

  test('handles groups with no applications', () => {
    renderToolsMenu();
    const groupCHeader = screen.getByRole('button', { name: /Group C/ });
    expect(groupCHeader).toBeInTheDocument();
    const expandIcon = groupCHeader.querySelector('[data-testid="ExpandMoreIcon"]');
    const collapseIcon = groupCHeader.querySelector('[data-testid="ExpandLessIcon"]');
    expect(expandIcon).not.toBeInTheDocument();
    expect(collapseIcon).not.toBeInTheDocument();
  });

  test('handles undefined toolsData', () => {
    render(
      <ToolsMenu
        // @ts-expect-error Testing undefined case
        toolsData={undefined}
        anchorEl={document.createElement('div')}
        handleClose={jest.fn()}
      />,
    );
    expect(screen.queryByText('Group A')).not.toBeInTheDocument();
    expect(screen.queryByText('App A1')).not.toBeInTheDocument();
  });
});
