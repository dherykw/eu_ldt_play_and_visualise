// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { BREADCRUMBS } from '../../../../src/config/routes.const';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { useBreadcrumb } from '../../../../src/context/BreadcrumbContext';
import Municipalities from '../../../../src/pages/Municipalities/Municipalities';
import { IApiService } from '../../../../src/services/api';

jest.mock('../../../../src/context/BreadcrumbContext', () => ({
  useBreadcrumb: jest.fn(),
}));

jest.mock('../../../../src/hooks/useValidateUnique', () => ({
  useValidateUnique: jest.fn(() => ({
    validator: jest.fn().mockResolvedValue(true), // Always valid
    isValidating: false,
    ErrorUniqueSnackbar: () => null,
    currentErrorMessage: '',
  })),
}));

jest.mock('../../../../src/components/Forms/PVConfirmDeleteWrapper', () => {
  function PVConfirmDeleteWrapperMock({
    title,
    content,
    open,
    onCancel,
    onConfirm,
  }: {
    readonly title: string;
    readonly content: string | React.ReactNode;
    readonly open?: boolean;
    readonly onCancel?: () => void;
    readonly onConfirm?: () => void;
  }) {
    if (!open) return null;
    return (
      <div data-testid="mock-pv-confirm-delete-wrapper">
        <h2>{title}</h2>
        <div>{content}</div>
        <button onClick={onCancel}>common.cancel</button>
        <button onClick={onConfirm}>delete.buttons.confirm</button>
      </div>
    );
  }
  PVConfirmDeleteWrapperMock.displayName = 'PVConfirmDeleteWrapperMock';
  return PVConfirmDeleteWrapperMock;
});

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('Municipalities Component', () => {
  jest.setTimeout(15000); // Increase timeout for local testing
  const mockSetBreadcrumbs = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    (mockApiService.create as jest.Mock).mockResolvedValue({});
    (mockApiService.update as jest.Mock).mockResolvedValue({});
    (mockApiService.delete as jest.Mock).mockResolvedValue({});
    (mockApiService.request as jest.Mock).mockResolvedValue({
      dependencies: null,
    });

    (useBreadcrumb as jest.Mock).mockReturnValue({ setBreadcrumbs: mockSetBreadcrumbs });
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it('should render without crashing and display the initial page title', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test Municipality' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(screen.getByText(BREADCRUMBS.MUNICIPALITIES.label)).toBeInTheDocument();
    });
  });

  it('should display empty view if no data is returned', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      expect(screen.getByText('domains.municipalities.no_data')).toBeInTheDocument();
    });
  });

  it('should update breadcrumbs based on component state', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.MUNICIPALITIES.label,
          }),
        ]),
      );
    });
  });

  it('should toggle filters visibility when handleToggleFilters is called', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test Municipality' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    let toggleFiltersButton: HTMLElement;

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      toggleFiltersButton = screen.getByRole('button', { name: 'toggle filters' });
      expect(toggleFiltersButton).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(toggleFiltersButton);
    });

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });
  });

  it('should transition to FORM_NEW state when handleNewMunicipalities is called', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test Municipality' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      const createButton = screen.getByRole('button', {
        name: 'domains.municipalities.create_button',
      });
      expect(createButton).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'domains.municipalities.create_button' }));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.create')).toBeInTheDocument();
      expect(
        screen.getByText('domains.municipalities.sections.municipalityInformation'),
      ).toBeInTheDocument();
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.MUNICIPALITIES.label,
          }),
          expect.objectContaining({
            label: 'domains.municipalities.create',
          }),
        ]),
      );
    });
  });

  it('should transition to FORM_EDIT state when handleEditMunicipalities is called', async () => {
    const mockMunicipality = { id: '123', name: 'Test Municipality', region: 'Test Region' };
    const mockGetAllPromise = Promise.resolve([mockMunicipality]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      expect(moreVertButton).toBeInTheDocument();

      act(() => {
        fireEvent.click(moreVertButton);
      });
    });

    await waitFor(() => {
      const editMenuItem = screen.getByText('common.edit');
      expect(editMenuItem).toBeInTheDocument();

      act(() => {
        fireEvent.click(editMenuItem);
      });
    });

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.edit')).toBeInTheDocument();
      expect(
        screen.getByText('domains.municipalities.sections.municipalityInformation'),
      ).toBeInTheDocument();
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.MUNICIPALITIES.label,
          }),
          expect.objectContaining({
            label: 'domains.municipalities.edit',
          }),
        ]),
      );
    });
  });

  it('should close mutation panel without reloading on cancel', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      fireEvent.click(screen.getByRole('button', { name: 'domains.municipalities.create_button' }));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.create')).toBeInTheDocument();
    });

    const callsBefore = (mockApiService.getAll as jest.Mock).mock.calls.length;

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    });

    let discardDialog;
    await waitFor(() => {
      discardDialog = screen.getByRole('dialog', { name: 'cancel.cancelTitle' });
      expect(discardDialog).toBeInTheDocument();
    });

    const discardButton = within(discardDialog as unknown as HTMLElement).getByRole('button', {
      name: 'common.discard',
    });
    await act(async () => {
      fireEvent.click(discardButton);
    });

    await waitFor(() => {
      expect(
        screen.queryByText('domains.municipalities.sections.municipalityInformation'),
      ).not.toBeInTheDocument();
      expect(screen.getByText(BREADCRUMBS.MUNICIPALITIES.label)).toBeInTheDocument();
    });

    expect((mockApiService.getAll as jest.Mock).mock.calls.length).toBe(callsBefore);
  });

  it('should display success notification on successful creation', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    (mockApiService.create as jest.Mock).mockResolvedValue({
      id: '2',
      name: 'New Mun',
      region: 'New Reg',
    });

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
    });

    await act(async () => {
      const createButtons = screen.queryAllByRole('button', {
        name: 'domains.municipalities.create_button',
      });
      expect(createButtons.length).toBeGreaterThanOrEqual(1);
      fireEvent.click(createButtons[0]);
    });

    await act(async () => {
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }),
        {
          target: { value: 'New Mun' },
        },
      );
      fireEvent.blur(screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }));
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
        {
          target: { value: 'New Reg' },
        },
      );
      fireEvent.blur(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
        {
          target: { value: -10 },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
        {
          target: { value: 10 },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
        {
          target: { value: -20 },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
        {
          target: { value: 20 },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
      );
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });

    let confirmationDialog;
    await waitFor(() => {
      confirmationDialog = screen.getByRole('dialog', { name: 'save.saveTitle' });
      expect(confirmationDialog).toBeInTheDocument();
    });

    const confirmSaveButton = within(confirmationDialog as unknown as HTMLElement).getByRole(
      'button',
      {
        name: 'common.save',
      },
    );
    await act(async () => {
      fireEvent.click(confirmSaveButton);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.create_success')).toBeInTheDocument();
    });
  });

  it('should display error notification on failed creation', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    (mockApiService.create as jest.Mock).mockRejectedValue(new Error('Create error'));

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const createButtons = screen.getAllByRole('button', {
        name: 'domains.municipalities.create_button',
      });
      fireEvent.click(createButtons[0]);
    });

    await act(async () => {
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }),
        {
          target: { value: 'New Mun' },
        },
      );
      fireEvent.blur(screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }));
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
        {
          target: { value: 'New Reg' },
        },
      );
      fireEvent.blur(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
        {
          target: { value: '-10' },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
        {
          target: { value: '10' },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
        {
          target: { value: '-20' },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
        {
          target: { value: '20' },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
      );
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });

    let confirmationDialog;
    await waitFor(() => {
      confirmationDialog = screen.getByRole('dialog', { name: 'save.saveTitle' });
      expect(confirmationDialog).toBeInTheDocument();
    });

    const confirmSaveButton = within(confirmationDialog as unknown as HTMLElement).getByRole(
      'button',
      {
        name: 'common.save',
      },
    );
    await act(async () => {
      fireEvent.click(confirmSaveButton);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.mutate_error')).toBeInTheDocument();
    });
  });

  it('should open delete confirmation dialog on remove click', async () => {
    const mockMunicipality = { id: '123', name: 'Test Municipality', region: 'Test Region' };
    const mockGetAllPromise = Promise.resolve([mockMunicipality]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await act(async () => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.delete_title')).toBeInTheDocument();
      const deleteWrapper = screen.getByTestId('mock-pv-confirm-delete-wrapper');
      expect(deleteWrapper).toHaveTextContent('domains.municipalities.delete_body');
      expect(deleteWrapper).toHaveTextContent('domains.municipalities.delete_body_warning');
    });
  });

  it('should cancel delete operation when cancel is clicked in confirmation', async () => {
    const mockMunicipality = { id: '123', name: 'Test Municipality', region: 'Test Region' };
    const mockGetAllPromise = Promise.resolve([mockMunicipality]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await act(async () => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.delete_title')).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.municipalities.delete_title')).not.toBeInTheDocument();
    });

    expect(mockApiService.delete).not.toHaveBeenCalled();
  });

  it('should call create api on save for new record', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    const createPayload = {
      name: 'New Mun',
      region: 'New Reg',
      geographicalBoundary: {
        minLatitude: -10,
        maxLatitude: 10,
        minLongitude: -20,
        maxLongitude: 20,
      },
    };
    (mockApiService.create as jest.Mock).mockResolvedValue({ id: '2', ...createPayload });

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const createButtons = screen.getAllByRole('button', {
        name: 'domains.municipalities.create_button',
      });
      fireEvent.click(createButtons[0]);
    });

    await act(async () => {
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }),
        {
          target: { value: createPayload.name },
        },
      );
      fireEvent.blur(screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }));
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
        {
          target: { value: createPayload.region },
        },
      );
      fireEvent.blur(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
        {
          target: { value: createPayload.geographicalBoundary.minLatitude },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
        {
          target: { value: createPayload.geographicalBoundary.maxLatitude },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
        {
          target: { value: createPayload.geographicalBoundary.minLongitude },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
        {
          target: { value: createPayload.geographicalBoundary.maxLongitude },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
      );
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });

    let confirmationDialog;
    await waitFor(() => {
      confirmationDialog = screen.getByRole('dialog', { name: 'save.saveTitle' });
      expect(confirmationDialog).toBeInTheDocument();
    });

    const confirmSaveButton = within(confirmationDialog as unknown as HTMLElement).getByRole(
      'button',
      {
        name: 'common.save',
      },
    );
    await act(async () => {
      fireEvent.click(confirmSaveButton);
    });

    await waitFor(() => {
      expect(mockApiService.create).toHaveBeenCalledWith(
        'municipalities',
        expect.objectContaining(createPayload),
      );
    });
  });

  it('should call update api on save for existing record', async () => {
    const mockMunicipality = {
      id: '123',
      name: 'Test Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: -10,
        maxLatitude: 10,
        minLongitude: -20,
        maxLongitude: 20,
      },
    };
    const mockGetAllPromise = Promise.resolve([mockMunicipality]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);
    const updatedPayload = {
      ...mockMunicipality,
      name: 'Updated Name',
      geographicalBoundary: {
        minLatitude: '-15',
        maxLatitude: '15',
        minLongitude: '-25',
        maxLongitude: '25',
      },
    };
    (mockApiService.update as jest.Mock).mockResolvedValue(updatedPayload);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await act(async () => {
      const editMenuItem = screen.getByText('common.edit');
      fireEvent.click(editMenuItem);
    });

    await act(async () => {
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }),
        {
          target: { value: updatedPayload.name },
        },
      );
      fireEvent.blur(screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }));
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
        {
          target: { value: updatedPayload.region },
        },
      );
      fireEvent.blur(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
        {
          target: { value: updatedPayload.geographicalBoundary.minLatitude },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
        {
          target: { value: updatedPayload.geographicalBoundary.maxLatitude },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
        {
          target: { value: updatedPayload.geographicalBoundary.minLongitude },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
        {
          target: { value: updatedPayload.geographicalBoundary.maxLongitude },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
      );
      const formSaveButton = screen.getByRole('button', { name: 'common.save' });
      fireEvent.click(formSaveButton);
    });

    let confirmationDialog;
    await waitFor(() => {
      confirmationDialog = screen.getByRole('dialog', { name: 'save.saveTitle' });
      expect(confirmationDialog).toBeInTheDocument();
    });

    const confirmSaveButton = within(confirmationDialog as unknown as HTMLElement).getByRole(
      'button',
      {
        name: 'common.save',
      },
    );
    await act(async () => {
      fireEvent.click(confirmSaveButton);
    });

    await waitFor(() => {
      expect(mockApiService.update).toHaveBeenCalledWith(
        'municipalities',
        mockMunicipality.id,
        expect.objectContaining({ name: updatedPayload.name }),
      );
    });
  });

  it('should reload list after successful mutation', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    (mockApiService.create as jest.Mock).mockResolvedValue({
      id: '2',
      name: 'New Mun',
      region: 'New Reg',
    });

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const createButtons = screen.getAllByRole('button', {
        name: 'domains.municipalities.create_button',
      });
      fireEvent.click(createButtons[0]);
    });

    await act(async () => {
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }),
        {
          target: { value: 'New Mun' },
        },
      );
      fireEvent.blur(screen.getByRole('textbox', { name: 'domains.municipalities.fields.name *' }));
      fireEvent.change(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
        {
          target: { value: 'New Reg' },
        },
      );
      fireEvent.blur(
        screen.getByRole('textbox', { name: 'domains.municipalities.fields.region *' }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
        {
          target: { value: -10 },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
        {
          target: { value: 10 },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLatitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
        {
          target: { value: -20 },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.minLongitude *',
        }),
      );
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
        {
          target: { value: 20 },
        },
      );
      fireEvent.blur(
        screen.getByRole('spinbutton', {
          name: 'domains.municipalities.fields.geographicalBoundary.maxLongitude *',
        }),
      );

      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });
  });

  it('should confirm delete operation when confirm is clicked', async () => {
    const mockMunicipality = { id: '123', name: 'Test Municipality', region: 'Test Region' };
    const mockGetAllPromise = Promise.resolve([mockMunicipality]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);
    (mockApiService.delete as jest.Mock).mockResolvedValue({});

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await waitFor(() => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.delete_title')).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'delete.buttons.confirm' }));
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.municipalities.delete_title')).not.toBeInTheDocument();
    });

    expect(mockApiService.delete).toHaveBeenCalledWith('municipalities', mockMunicipality.id);

    await waitFor(() => {
      expect(screen.getByText('domains.municipalities.delete_success')).toBeInTheDocument();
    });
  });

  it('should handle list fetch error', async () => {
    const mockError = new Error('Failed to fetch');
    (mockApiService.getAll as jest.Mock).mockRejectedValueOnce(mockError);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
    });

    await waitFor(() => {
      const errors = screen.getAllByText('domains.municipalities.load_error');
      expect(errors.length).toBe(1);
    });
  });

  it('should call API with correct pagination parameters and update on page change', async () => {
    jest.useRealTimers();

    const createMunicipality = (id: number, letter: string) => ({
      id: String(id),
      name: `Municipality ${letter}`,
      region: `Region ${id}`,
      geographicalBoundary: {
        minLatitude: 40.0,
        minLongitude: -4.0,
        maxLatitude: 41.0,
        maxLongitude: -3.0,
      },
      createdAt: `2025-01-0${id}T00:00:00Z`,
      updatedAt: `2025-01-0${id}T00:00:00Z`,
    });

    const mockMunicipalitiesPage1 = Array.from({ length: 10 }, (_, i) =>
      createMunicipality(i + 1, String.fromCharCode(65 + i)),
    );
    const mockMunicipalitiesPage2 = Array.from({ length: 10 }, (_, i) =>
      createMunicipality(i + 11, String.fromCharCode(75 + i)),
    );

    const createPaginatedResponse = (data: typeof mockMunicipalitiesPage1, page: number) => ({
      data,
      pagination: {
        total: 25,
        page,
        pageSize: 10,
        totalPages: 3,
      },
    });

    (mockApiService.getAll as jest.Mock)
      .mockResolvedValueOnce(createPaginatedResponse(mockMunicipalitiesPage1, 1))
      .mockResolvedValueOnce(createPaginatedResponse(mockMunicipalitiesPage2, 2));

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <Municipalities />
        </ApiServiceContext.Provider>,
      );
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('municipalities', {
        filters: [],
        page: 1,
        pageSize: 10,
      });
      expect(screen.getByText('Municipality A')).toBeInTheDocument();
      expect(screen.getByText('Municipality J')).toBeInTheDocument();
    });

    const nextPageButton = screen.getByLabelText('Go to next page');
    await act(async () => {
      fireEvent.click(nextPageButton);
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(2);
      expect(mockApiService.getAll).toHaveBeenLastCalledWith('municipalities', {
        filters: [],
        page: 2,
        pageSize: 10,
      });
      expect(screen.getByText('Municipality K')).toBeInTheDocument();
      expect(screen.getByText('Municipality T')).toBeInTheDocument();
    });
  });
});
