// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import { MapScopeEnum, MapsFormData } from '../../../../../src/models/maps.model';
import MapsFormMap from '../../../../../src/pages/Maps/MapsForms/MapsFormMap';
import { IApiService } from '../../../../../src/services/api';

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

interface TestWrapperProps {
  // eslint-disable-next-line react/require-default-props
  readonly defaultValues?: MapsFormData;
  // eslint-disable-next-line react/require-default-props
  readonly validateNameMock?: (value: string) => Promise<boolean | string>;
  // eslint-disable-next-line react/require-default-props
  readonly isReadOnly?: boolean;
  // eslint-disable-next-line react/require-default-props
  readonly readOnlyMunicipalityNames?: string[];
  // eslint-disable-next-line react/require-default-props
  readonly readOnlyStyleName?: string;
}

function TestWrapper({
  defaultValues,
  validateNameMock,
  isReadOnly = false,
  readOnlyMunicipalityNames,
  readOnlyStyleName,
}: TestWrapperProps): React.ReactElement {
  const { control, handleSubmit } = useForm<MapsFormData>({ defaultValues });
  const onSubmit = jest.fn();

  return (
    <ApiServiceContext.Provider value={mockApiService}>
      <form onSubmit={handleSubmit(onSubmit)} data-testid="maps-form-map">
        <MapsFormMap
          control={control}
          validateName={validateNameMock ?? jest.fn().mockResolvedValue(true)}
          isReadOnly={isReadOnly}
          readOnlyMunicipalityNames={readOnlyMunicipalityNames}
          readOnlyStyleName={readOnlyStyleName}
        />
        <button type="submit">Submit</button>
      </form>
    </ApiServiceContext.Provider>
  );
}

describe('MapsFormMap Component', () => {
  jest.setTimeout(10000);
  const TRANSLATION_PREFIX = 'domains.maps';
  const user = userEvent.setup();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing and display all fields', async () => {
    await act(async () => {
      render(<TestWrapper />);
    });

    // Verify accordion titles
    expect(screen.getByText(`${TRANSLATION_PREFIX}.sections.mapInformation`)).toBeInTheDocument();
    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.mapStyleInformation`),
    ).toBeInTheDocument();

    // Verify input fields
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.description *`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope *`)).toBeInTheDocument();

    // Verify default expanded state of accordions
    const mapInformationAccordion = screen
      .getByText(`${TRANSLATION_PREFIX}.sections.mapInformation`)
      .closest('.MuiAccordion-root');
    const mapStyleInformationAccordion = screen
      .getByText(`${TRANSLATION_PREFIX}.sections.mapStyleInformation`)
      .closest('.MuiAccordion-root');
    expect(mapInformationAccordion).toHaveClass('Mui-expanded');
    expect(mapStyleInformationAccordion).toHaveClass('Mui-expanded');
  });

  it('should allow selecting options for Scope field', async () => {
    await act(async () => {
      render(<TestWrapper />);
    });
    const scopeSelect = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope *`);
    await user.click(scopeSelect); // Open the select dropdown

    const publicOption = screen.getByRole('option', {
      name: `${TRANSLATION_PREFIX}.scopeTypes.PUBLIC`,
    });
    await user.click(publicOption);
    expect(scopeSelect).toHaveDisplayValue(`${TRANSLATION_PREFIX}.scopeTypes.PUBLIC`);

    await user.click(scopeSelect); // Re-open
    const restrictedOption = screen.getByRole('option', {
      name: `${TRANSLATION_PREFIX}.scopeTypes.RESTRICTED`,
    });
    await user.click(restrictedOption);
    expect(scopeSelect).toHaveDisplayValue(`${TRANSLATION_PREFIX}.scopeTypes.RESTRICTED`);

    await user.click(scopeSelect); // Re-open
    const privateOption = screen.getByRole('option', {
      name: `${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`,
    });
    await user.click(privateOption);
    expect(scopeSelect).toHaveDisplayValue(`${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`);
  });

  it('should disable input fields when isReadOnly is true', async () => {
    await act(async () => {
      render(<TestWrapper isReadOnly />);
    });

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeDisabled();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.description *`)).toBeDisabled();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope *`)).toBeDisabled();
  });

  it('should render the description character counter with initial value 0/160', async () => {
    await act(async () => {
      render(<TestWrapper />);
    });

    expect(screen.getByText('0/160')).toBeInTheDocument();
  });

  it('should update the description character counter as the user types', async () => {
    await act(async () => {
      render(<TestWrapper />);
    });

    const descriptionField = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.description *`);
    await user.type(descriptionField, 'Hello');

    expect(screen.getByText('5/160')).toBeInTheDocument();
  });

  it('should display read-only municipality names when isReadOnly is true', async () => {
    await act(async () => {
      render(
        <TestWrapper isReadOnly readOnlyMunicipalityNames={['Madrid', 'Barcelona', 'Valencia']} />,
      );
    });

    const municipalityField = screen.getByLabelText('maps.municipalities');
    expect(municipalityField).toBeDisabled();
    expect(municipalityField).toHaveValue('Madrid, Barcelona, Valencia');
  });

  it('should display read-only style name when isReadOnly is true', async () => {
    await act(async () => {
      render(<TestWrapper isReadOnly readOnlyStyleName="Positron Style" />);
    });

    const styleField = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.style *`);
    expect(styleField).toBeDisabled();
    expect(styleField).toHaveValue('Positron Style');
  });

  it('should display empty values in read-only fields when no data is provided', async () => {
    await act(async () => {
      render(<TestWrapper isReadOnly />);
    });

    const municipalityField = screen.getByLabelText('maps.municipalities');
    expect(municipalityField).toBeDisabled();
    expect(municipalityField).toHaveValue('');

    const styleField = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.style *`);
    expect(styleField).toBeDisabled();
    expect(styleField).toHaveValue('');
  });

  it('should display restricted_read and restricted_write fields when scope is RESTRICTED', async () => {
    await act(async () => {
      render(<TestWrapper defaultValues={{ scope: MapScopeEnum.RESTRICTED } as MapsFormData} />);
    });

    expect(screen.getByPlaceholderText('common.restricted_read_placeholder')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('common.restricted_write_placeholder')).toBeInTheDocument();
  });

  it('should not display restricted_read and restricted_write fields when scope is PUBLIC', async () => {
    await act(async () => {
      render(<TestWrapper defaultValues={{ scope: MapScopeEnum.PUBLIC } as MapsFormData} />);
    });

    expect(
      screen.queryByPlaceholderText('common.restricted_read_placeholder'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('common.restricted_write_placeholder'),
    ).not.toBeInTheDocument();
  });

  it('should not display restricted_read and restricted_write fields when scope is PRIVATE', async () => {
    await act(async () => {
      render(<TestWrapper defaultValues={{ scope: MapScopeEnum.PRIVATE } as MapsFormData} />);
    });

    expect(
      screen.queryByPlaceholderText('common.restricted_read_placeholder'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('common.restricted_write_placeholder'),
    ).not.toBeInTheDocument();
  });

  it('should display scope info message when PUBLIC scope is selected', async () => {
    await act(async () => {
      render(<TestWrapper defaultValues={{ scope: MapScopeEnum.PUBLIC } as MapsFormData} />);
    });

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.scopesInfo.public.description`),
    ).toBeInTheDocument();
  });

  it('should display scope info message when RESTRICTED scope is selected', async () => {
    await act(async () => {
      render(<TestWrapper defaultValues={{ scope: MapScopeEnum.RESTRICTED } as MapsFormData} />);
    });

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.scopesInfo.restricted.description`),
    ).toBeInTheDocument();
  });

  it('should display scope info message when PRIVATE scope is selected', async () => {
    await act(async () => {
      render(<TestWrapper defaultValues={{ scope: MapScopeEnum.PRIVATE } as MapsFormData} />);
    });

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.scopesInfo.private.description`),
    ).toBeInTheDocument();
  });

  it('should not display scope info message when no scope is selected', async () => {
    await act(async () => {
      render(<TestWrapper defaultValues={{ scope: undefined } as unknown as MapsFormData} />);
    });

    expect(
      screen.queryByText(`${TRANSLATION_PREFIX}.scopesInfo.public.description`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(`${TRANSLATION_PREFIX}.scopesInfo.restricted.description`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(`${TRANSLATION_PREFIX}.scopesInfo.private.description`),
    ).not.toBeInTheDocument();
  });

  it('should display scope info after selecting a scope', async () => {
    await act(async () => {
      render(<TestWrapper />);
    });

    expect(
      screen.queryByText(`${TRANSLATION_PREFIX}.scopesInfo.public.description`),
    ).not.toBeInTheDocument();

    const scopeSelect = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope *`);
    await user.click(scopeSelect);

    const publicOption = screen.getByRole('option', {
      name: `${TRANSLATION_PREFIX}.scopeTypes.PUBLIC`,
    });
    await user.click(publicOption);

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.scopesInfo.public.description`),
    ).toBeInTheDocument();
  });

  it('should filter overlapping permissions from restricted_read when restricted_write changes', async () => {
    const { result } = renderHook(() => {
      const formMethods = useForm<MapsFormData>({
        defaultValues: {
          scope: MapScopeEnum.RESTRICTED,
          restricted_read: ['perm1', 'perm2', 'perm3'],
          restricted_write: ['perm4'],
        } as MapsFormData,
      });

      return formMethods;
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapsFormMap
          control={result.current.control}
          validateName={jest.fn().mockResolvedValue(true)}
          isReadOnly={false}
        />
      </ApiServiceContext.Provider>,
    );

    await act(async () => {
      result.current.setValue('restricted_write', ['perm4', 'perm2']);
    });

    await waitFor(() => {
      expect(result.current.getValues('restricted_read')).toEqual(['perm1', 'perm3']);
    });
  });
});
