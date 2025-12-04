// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import useList from '../../../../src/hooks/useList';
import { useValidateUnique } from '../../../../src/hooks/useValidateUnique';
import MunicipalitiesForm from '../../../../src/pages/Municipalities/MunicipalitiesForm';
import { IApiService } from '../../../../src/services/api';

jest.mock('../../../../src/hooks/useList');
jest.mock('../../../../src/hooks/useValidateUnique');

// Mock the IApiService
const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('MunicipalitiesForm Component', () => {
  jest.setTimeout(10000);
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();
  const user = userEvent.setup();

  const TRANSLATION_PREFIX = 'domains.municipalities';

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    mockOnChange.mockClear();
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(true), // Always valid
      isValidating: false,
    });
  });

  it('should render without crashing', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`)).toBeInTheDocument();
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.dataSources`)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'common.save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.municipalityInformation`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.geographicalBoundary`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.associatedDataSources`),
    ).toBeInTheDocument();
  });

  it('should call onChange with updated form data when a field changes', async () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          onChange={mockOnChange}
        />
      </ApiServiceContext.Provider>,
    );

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
    await user.type(nameInput, 'New Municipality Name');

    expect(mockOnChange).toHaveBeenCalled();
    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: 'New Municipality Name',
      region: '',
      geographicalBoundary: {
        minLatitude: 0,
        minLongitude: 0,
        maxLatitude: 0,
        maxLongitude: 0,
      },
      dataSources: [],
    });

    const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
    await user.type(regionInput, 'New Region');

    expect(mockOnChange).toHaveBeenCalled();
    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: 'New Municipality Name',
      region: 'New Region',
      geographicalBoundary: {
        minLatitude: 0,
        minLongitude: 0,
        maxLatitude: 0,
        maxLongitude: 0,
      },
      dataSources: [],
    });
  });

  it('should display "Saving..." when isLoading is true', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled();
  });

  it('should display required field validation messages', async () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
    await user.type(nameInput, 'Test Municipality');
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });

    await user.clear(nameInput);
    fireEvent.blur(nameInput);

    const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
    await user.type(regionInput, 'Test Region');
    await user.clear(regionInput);
    fireEvent.blur(regionInput);

    const minLatitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
    );
    await user.type(minLatitudeInput, '1');
    await user.clear(minLatitudeInput);
    fireEvent.blur(minLatitudeInput);

    const minLongitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
    );
    await user.type(minLongitudeInput, '1');
    await user.clear(minLongitudeInput);
    fireEvent.blur(minLongitudeInput);

    const maxLatitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
    );
    await user.type(maxLatitudeInput, '1');
    await user.clear(maxLatitudeInput);
    fireEvent.blur(maxLatitudeInput);

    const maxLongitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
    );
    await user.type(maxLongitudeInput, '1');
    await user.clear(maxLongitudeInput);
    fireEvent.blur(maxLongitudeInput);

    await user.type(nameInput, 'Test Municipality');
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });

    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getAllByText('common.required_field').length).toBe(6);
      expect(nameInput).toHaveAccessibleDescription('common.required_field');
      expect(regionInput).toHaveAccessibleDescription('common.required_field');
      expect(minLatitudeInput).toHaveAccessibleDescription('common.required_field');
      expect(minLongitudeInput).toHaveAccessibleDescription('common.required_field');
      expect(maxLatitudeInput).toHaveAccessibleDescription('common.required_field');
      expect(maxLongitudeInput).toHaveAccessibleDescription('common.required_field');
    });
  }, 10000);

  it('should display unique name validation message when name is not unique', async () => {
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(false), // Simulate non-unique name
      isValidating: false,
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
    await user.type(nameInput, 'Existing Municipality Name');
    fireEvent.blur(nameInput);

    await waitFor(() => {
      expect(nameInput).toHaveAccessibleDescription(`${TRANSLATION_PREFIX}.errors.nameExists`);
    });

    // Attempt to submit the form to ensure it's prevented
    fireEvent.submit(screen.getByTestId('municipality-form'));

    await waitFor(() => {
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  it('should display geographical boundary number validation messages', async () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const minLatitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
    );
    await user.type(minLatitudeInput, '100'); // Invalid latitude
    fireEvent.blur(minLatitudeInput);
    await waitFor(() => {
      expect(screen.getByText('common.invalid')).toBeInTheDocument();
    });

    const minLongitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
    );
    await user.type(minLongitudeInput, '200'); // Invalid longitude
    fireEvent.blur(minLongitudeInput);
    await waitFor(() => {
      expect(screen.getByText('common.invalid')).toBeInTheDocument();
    });
  });

  it('should call onCancel when cancel button is clicked', async () => {
    const { baseElement } = render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    user.click(cancelButton);

    expect(mockOnCancel).not.toHaveBeenCalled();

    const discardButton = await within(baseElement).findByRole('button', {
      name: 'common.discard',
    });
    user.click(discardButton);

    await waitFor(() => {
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });
  });

  it('should disable save button if no changes in edit context', () => {
    const initialData = {
      name: 'Existing Municipality',
      region: 'Existing Region',
      geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
      dataSources: [],
    };
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
        />
      </ApiServiceContext.Provider>,
    );
    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();
  });

  it('should enable save button if changes are made in edit context', async () => {
    const initialData = {
      name: 'Existing Municipality',
      region: 'Existing Region',
      geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
      dataSources: [],
    };
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
        />
      </ApiServiceContext.Provider>,
    );
    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
    await user.type(nameInput, 'Updated Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).not.toBeDisabled();
  });

  it('should populate form fields with initialData', () => {
    const initialData = {
      name: 'Initial Municipality',
      region: 'Initial Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
      dataSources: ['uuid1', 'uuid2'],
    };
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toHaveValue(
      'Initial Municipality',
    );
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`)).toHaveValue(
      'Initial Region',
    );
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`),
    ).toHaveValue(10);
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`),
    ).toHaveValue(20);
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`),
    ).toHaveValue(30);
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`),
    ).toHaveValue(40);
  });

  it('should reset form values when initialData changes', async () => {
    const { rerender } = render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm
          initialData={{
            name: 'Old Name',
            region: 'Old Region',
            geographicalBoundary: {
              minLatitude: 1,
              minLongitude: 2,
              maxLatitude: 3,
              maxLongitude: 4,
            },
            dataSources: [],
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toHaveValue('Old Name');

    const newInitialData = {
      name: 'New Name',
      region: 'New Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
      dataSources: [],
    };

    rerender(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm
          initialData={newInitialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toHaveValue('New Name');
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`)).toHaveValue(
        'New Region',
      );
      expect(
        screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`),
      ).toHaveValue(10);
      expect(
        screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`),
      ).toHaveValue(20);
      expect(
        screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`),
      ).toHaveValue(30);
      expect(
        screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`),
      ).toHaveValue(40);
    });
  });

  it('should handle dataSources field interaction and update form data', async () => {
    const mockDataSources = [
      { id: 'uuid1', name: 'Source 1' },
      { id: 'uuid2', name: 'Source 2' },
    ];
    (useList as jest.Mock).mockReturnValue({
      data: mockDataSources,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          onChange={mockOnChange}
        />
      </ApiServiceContext.Provider>,
    );

    const dataSourcesInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.dataSources`);

    // Click the input to open the dropdown
    await user.click(dataSourcesInput);

    // Select 'Source 1'
    const option1 = await screen.findByRole('option', { name: 'Source 1' });
    await user.click(option1);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith(
        expect.objectContaining({
          dataSources: ['uuid1'],
        }),
      );
    });

    // Select 'Source 2'
    const option2 = await screen.findByRole('option', { name: 'Source 2' });
    await user.click(option2);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith(
        expect.objectContaining({
          dataSources: ['uuid1', 'uuid2'],
        }),
      );
    });

    // Submit the form and verify dataSources are included
    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
    const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
    const minLatitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
    );
    const maxLatitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
    );
    const minLongitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
    );
    const maxLongitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
    );

    await user.type(nameInput, 'Test Municipality with Sources');
    await user.type(regionInput, 'Test Region with Sources');
    await user.type(minLatitudeInput, '1');
    await user.type(maxLatitudeInput, '2');
    await user.type(minLongitudeInput, '3');
    await user.type(maxLongitudeInput, '4');

    user.click(screen.getByRole('button', { name: 'common.save' }));

    const dialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
    const confirmSaveButton = within(dialog).getByRole('button', { name: 'common.save' });
    user.click(confirmSaveButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Test Municipality with Sources',
          region: 'Test Region with Sources',
          geographicalBoundary: {
            minLatitude: 1,
            minLongitude: 3,
            maxLatitude: 2,
            maxLongitude: 4,
          },
          dataSources: ['uuid1', 'uuid2'],
        }),
      );
    });
  });

  it('should call onSubmit with valid form data', async () => {
    const { baseElement } = render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
    const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
    const minLatitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
    );
    const maxLatitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
    );
    const minLongitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
    );
    const maxLongitudeInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
    );

    await user.type(nameInput, 'Test Municipality');
    await user.type(regionInput, 'Test Region');
    await user.type(minLatitudeInput, '10');
    await user.type(maxLatitudeInput, '20');
    await user.type(minLongitudeInput, '30');
    await user.type(maxLongitudeInput, '40');

    user.click(screen.getByRole('button', { name: 'common.save' }));

    expect(mockOnSubmit).not.toHaveBeenCalled();

    const dialog = await within(baseElement).findByRole('dialog', {
      name: 'save.saveTitle',
    });

    const confirmSaveButton = within(dialog).getByRole('button', {
      name: 'common.save',
    });
    user.click(confirmSaveButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      expect(mockOnSubmit).toHaveBeenCalledWith({
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 30,
          maxLatitude: 20,
          maxLongitude: 40,
        },
        dataSources: [],
      });
    });
  });

  describe('geographical boundary cross-field validation', () => {
    const commonMinMaxErrorKey = 'common.max_must_be_greater_than_min';

    it('should display error when minLatitude is greater than maxLatitude', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );

      await user.type(minLatitudeInput, '20');
      await user.type(maxLatitudeInput, '10');
      fireEvent.blur(minLatitudeInput);
      fireEvent.blur(maxLatitudeInput);

      await waitFor(() => {
        expect(screen.getAllByText(commonMinMaxErrorKey).length).toBe(2);
        expect(minLatitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
        expect(maxLatitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
      });
    });

    it('should display error when maxLatitude is less than minLatitude', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );

      await user.type(minLatitudeInput, '20');
      await user.type(maxLatitudeInput, '10');
      fireEvent.blur(minLatitudeInput);
      fireEvent.blur(maxLatitudeInput);

      await waitFor(() => {
        expect(screen.getAllByText(commonMinMaxErrorKey).length).toBe(2);
        expect(minLatitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
        expect(maxLatitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
      });
    });

    it('should display error when minLongitude is greater than maxLongitude', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(minLongitudeInput, '20');
      await user.type(maxLongitudeInput, '10');
      fireEvent.blur(minLongitudeInput);
      fireEvent.blur(maxLongitudeInput);

      await waitFor(() => {
        expect(screen.getAllByText(commonMinMaxErrorKey).length).toBe(2);
        expect(minLongitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
        expect(maxLongitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
      });
    });

    it('should display error when maxLongitude is less than minLongitude', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(minLongitudeInput, '20');
      await user.type(maxLongitudeInput, '10');
      fireEvent.blur(minLongitudeInput);
      fireEvent.blur(maxLongitudeInput);

      await waitFor(() => {
        expect(screen.getAllByText(commonMinMaxErrorKey).length).toBe(2);
        expect(minLongitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
        expect(maxLongitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
      });
    });

    it('should not display error when latitude range is valid', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );

      await user.type(minLatitudeInput, '10');
      await user.type(maxLatitudeInput, '20');
      fireEvent.blur(minLatitudeInput);
      fireEvent.blur(maxLatitudeInput);

      await waitFor(() => {
        expect(screen.queryByText(commonMinMaxErrorKey)).not.toBeInTheDocument();
      });
    });

    it('should not display error when longitude range is valid', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(minLongitudeInput, '10');
      await user.type(maxLongitudeInput, '20');
      fireEvent.blur(minLongitudeInput);
      fireEvent.blur(maxLongitudeInput);

      await waitFor(() => {
        expect(screen.queryByText(commonMinMaxErrorKey)).not.toBeInTheDocument();
      });
    });

    it('should display error when minLatitude and maxLatitude are the same', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );

      await user.type(minLatitudeInput, '10');
      await user.type(maxLatitudeInput, '10');
      fireEvent.blur(minLatitudeInput);
      fireEvent.blur(maxLatitudeInput);

      await waitFor(() => {
        expect(screen.getAllByText(commonMinMaxErrorKey).length).toBe(2);
        expect(minLatitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
        expect(maxLatitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
      });
    });

    it('should display error when minLongitude and maxLongitude are the same', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(minLongitudeInput, '10');
      await user.type(maxLongitudeInput, '10');
      fireEvent.blur(minLongitudeInput);
      fireEvent.blur(maxLongitudeInput);

      await waitFor(() => {
        expect(screen.getAllByText(commonMinMaxErrorKey).length).toBe(2);
        expect(minLongitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
        expect(maxLongitudeInput).toHaveAccessibleDescription(commonMinMaxErrorKey);
      });
    });
  });

  describe('geographical boundary decimal places validation', () => {
    const commonInvalidErrorKey = 'common.invalid';
    const validMinLat = '10.123456';
    const validMaxLat = '20.123456';
    const invalidMinLat = '10.1234567';
    const invalidMaxLat = '20.1234567';
    const validMinLong = '30.123456';
    const validMaxLong = '40.123456';
    const invalidMinLong = '30.1234567';
    const invalidMaxLong = '40.1234567';

    it('should not display error for valid decimal places in latitude fields', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );

      await user.type(minLatitudeInput, validMinLat);
      await user.type(maxLatitudeInput, validMaxLat);
      fireEvent.blur(minLatitudeInput);
      fireEvent.blur(maxLatitudeInput);

      await waitFor(() => {
        expect(screen.queryByText(commonInvalidErrorKey)).not.toBeInTheDocument();
      });
    });

    it('should display error for invalid decimal places in minLatitude', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );

      await user.type(minLatitudeInput, invalidMinLat);
      await user.type(maxLatitudeInput, validMaxLat);
      fireEvent.blur(minLatitudeInput);

      await waitFor(() => {
        expect(minLatitudeInput).toHaveAccessibleDescription(commonInvalidErrorKey);
      });
    });

    it('should display error for invalid decimal places in maxLatitude', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );

      await user.type(minLatitudeInput, validMinLat); // Ensure min < max for paired validation
      await user.type(maxLatitudeInput, invalidMaxLat);
      fireEvent.blur(maxLatitudeInput);

      await waitFor(() => {
        expect(maxLatitudeInput).toHaveAccessibleDescription(commonInvalidErrorKey);
      });
    });

    it('should not display error for valid decimal places in longitude fields', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(minLongitudeInput, validMinLong);
      await user.type(maxLongitudeInput, validMaxLong);
      fireEvent.blur(minLongitudeInput);
      fireEvent.blur(maxLongitudeInput);

      await waitFor(() => {
        expect(screen.queryByText(commonInvalidErrorKey)).not.toBeInTheDocument();
      });
    });

    it('should display error for invalid decimal places in minLongitude', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(minLongitudeInput, invalidMinLong);
      await user.type(maxLongitudeInput, validMaxLong);
      fireEvent.blur(minLongitudeInput);

      await waitFor(() => {
        expect(minLongitudeInput).toHaveAccessibleDescription(commonInvalidErrorKey);
      });
    });

    it('should display error for invalid decimal places in maxLongitude', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(minLongitudeInput, validMinLong); // Ensure min < max for paired validation
      await user.type(maxLongitudeInput, invalidMaxLong);
      fireEvent.blur(maxLongitudeInput);

      await waitFor(() => {
        expect(maxLongitudeInput).toHaveAccessibleDescription(commonInvalidErrorKey);
      });
    });

    it('should allow form submission with valid decimal places', async () => {
      const { baseElement } = render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
      const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );
      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(nameInput, 'Test Municipality');
      fireEvent.blur(nameInput);
      await user.type(regionInput, 'Test Region');
      fireEvent.blur(regionInput);
      await user.type(minLatitudeInput, validMinLat);
      fireEvent.blur(minLatitudeInput);
      await user.type(maxLatitudeInput, validMaxLat);
      fireEvent.blur(maxLatitudeInput);
      await user.type(minLongitudeInput, validMinLong);
      fireEvent.blur(minLongitudeInput);
      await user.type(maxLongitudeInput, validMaxLong);
      fireEvent.blur(maxLongitudeInput);

      // Wait for all validations to settle
      await waitFor(() => {
        expect(screen.queryByText(commonInvalidErrorKey)).not.toBeInTheDocument();
        expect(screen.queryByText('common.required_field')).not.toBeInTheDocument();
        expect(screen.queryByText('common.max_must_be_greater_than_min')).not.toBeInTheDocument();
      });

      fireEvent.submit(screen.getByTestId('municipality-form'));

      await waitFor(() => {
        expect(screen.queryByText(commonInvalidErrorKey)).not.toBeInTheDocument();
        expect(screen.queryByText('common.required_field')).not.toBeInTheDocument();
        expect(screen.queryByText('common.max_must_be_greater_than_min')).not.toBeInTheDocument();
      });

      const saveButton = screen.getByRole('button', { name: 'common.save' });
      await user.click(saveButton);

      const dialog = await within(baseElement).findByRole('dialog', {
        name: 'save.saveTitle',
      });

      const confirmSaveButton = within(dialog).getByRole('button', {
        name: 'common.save',
      });
      await user.click(confirmSaveButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Test Municipality',
            region: 'Test Region',
            geographicalBoundary: {
              minLatitude: parseFloat(validMinLat),
              minLongitude: parseFloat(validMinLong),
              maxLatitude: parseFloat(validMaxLat),
              maxLongitude: parseFloat(validMaxLong),
            },
          }),
        );
      });
    });

    it('should prevent form submission with invalid decimal places', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
      const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );
      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(nameInput, 'Test Municipality');
      await user.type(regionInput, 'Test Region');
      await user.type(minLatitudeInput, invalidMinLat); // Invalid
      await user.type(maxLatitudeInput, validMaxLat);
      await user.type(minLongitudeInput, validMinLong);
      await user.type(maxLongitudeInput, validMaxLong);

      fireEvent.submit(screen.getByTestId('municipality-form'));

      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
        expect(minLatitudeInput).toHaveAccessibleDescription(commonInvalidErrorKey);
      });
    });
  });

  describe('Special Characters Validation', () => {
    it('should display invalid characters error when name contains special characters', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
      await user.type(nameInput, 'Test#Municipality');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(nameInput).toHaveAccessibleDescription('common.invalid_characters');
      });
    });

    it('should display invalid characters error when region contains special characters', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
      await user.type(regionInput, 'Region@Test');
      fireEvent.blur(regionInput);

      await waitFor(() => {
        expect(regionInput).toHaveAccessibleDescription('common.invalid_characters');
      });
    });

    it('should accept names with accents and ñ', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
      await user.type(nameInput, 'Ángel García');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(nameInput).not.toHaveAccessibleDescription('common.invalid_characters');
      });

      const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
      await user.type(regionInput, 'España');
      fireEvent.blur(regionInput);

      await waitFor(() => {
        expect(regionInput).not.toHaveAccessibleDescription('common.invalid_characters');
      });
    });

    it('should prevent form submission when name has special characters', async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MunicipalitiesForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
        </ApiServiceContext.Provider>,
      );

      const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`);
      const regionInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.region`);
      const minLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`,
      );
      const maxLatitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`,
      );
      const minLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`,
      );
      const maxLongitudeInput = screen.getByLabelText(
        `${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`,
      );

      await user.type(nameInput, 'Test*Municipality');
      await user.type(regionInput, 'Test Region');
      await user.type(minLatitudeInput, '10');
      await user.type(maxLatitudeInput, '20');
      await user.type(minLongitudeInput, '30');
      await user.type(maxLongitudeInput, '40');

      fireEvent.submit(screen.getByTestId('municipality-form'));

      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
        expect(nameInput).toHaveAccessibleDescription('common.invalid_characters');
      });
    });
  });
});
