// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { MapsFormData } from '../../../../../src/models/maps.model';
import MapsFormMap from '../../../../../src/pages/Maps/MapsForms/MapsFormMap';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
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
}

function TestWrapper({
  defaultValues,
  validateNameMock,
  isReadOnly = false,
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
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.description`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.style`)).toBeInTheDocument();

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
    const scopeSelect = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope`);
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

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toBeDisabled();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.description`)).toBeDisabled();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope`)).toBeDisabled();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.style`)).toBeDisabled();
  });

  describe('Special Characters Validation', () => {
    it('should pass validateName prop to component', async () => {
      const mockValidateName = jest.fn();

      await act(async () => {
        render(<TestWrapper validateNameMock={mockValidateName} />);
      });

      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toBeInTheDocument();
    });

    it('should accept validateName function that returns true for valid characters', async () => {
      const mockValidateName = jest.fn().mockResolvedValue(true);

      await act(async () => {
        render(<TestWrapper validateNameMock={mockValidateName} />);
      });

      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toBeInTheDocument();
    });

    it('should accept validateName function that returns error for invalid characters', async () => {
      const mockValidateName = jest.fn().mockResolvedValue('common.invalid_characters');

      await act(async () => {
        render(<TestWrapper validateNameMock={mockValidateName} />);
      });

      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toBeInTheDocument();
    });
  });
});
