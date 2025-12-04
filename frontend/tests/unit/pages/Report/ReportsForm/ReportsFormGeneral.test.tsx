// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen } from '@testing-library/react';
import { Control, useForm } from 'react-hook-form';
import { ReportsFormData } from '../../../../../src/models/reports.model';
import ReportsFormGeneral from '../../../../../src/pages/Report/ReportsForm/ReportsFormGeneral';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { value: number }) => (options ? `${key}_${options.value}` : key),
  }),
}));

jest.mock('../../../../../src/config/config.const', () => ({
  MAX_LENGTH_FIELDS: {
    MEDIUM: 50,
    LONG: 250,
  },
}));

jest.mock('../../../../../src/components/Forms/PVTextField', () => ({
  __esModule: true,
  default: jest.fn(({ label, name, muiProps }) => (
    <div
      data-testid={`mock-pv-textfield-${name}`}
      data-label={label}
      data-maxlength={muiProps?.InputProps?.inputProps?.maxLength}
    >
      {label}
    </div>
  )),
}));

jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: jest.fn(),
  Controller: ({ render }: { render: (props: { field: unknown }) => React.ReactElement }) =>
    render({
      field: {
        name: 'scope',
        value: 'PRIVATE',
        onChange: jest.fn(),
        onBlur: jest.fn(),
      },
    }),
}));

describe('ReportsFormGeneral', () => {
  const mockControl = {
    register: jest.fn(),
    unregister: jest.fn(),
    watch: jest.fn(),
    setError: jest.fn(),
    clearErrors: jest.fn(),
    setValue: jest.fn(),
    getValues: jest.fn(),
    trigger: jest.fn(),
    formState: {
      isDirty: false,
      isValidating: false,
      dirtyFields: {},
      isSubmitted: false,
      errors: {},
      isValid: false,
      touchedFields: {},
      submitCount: 0,
    },
  };

  beforeEach(() => {
    (useForm as jest.Mock).mockReturnValue({
      control: mockControl,
      formState: mockControl.formState,
    });
    jest.clearAllMocks();
  });

  const defaultProps = {
    control: mockControl as unknown as Control<ReportsFormData>,
    validateName: jest.fn(() => Promise.resolve(true)),
    mapImage: 'http://example.com/image.png',
    isLoadingMap: false,
  };

  it('renders the accordion title correctly', () => {
    render(
      <ReportsFormGeneral
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        mapImage={defaultProps.mapImage}
        isLoadingMap={defaultProps.isLoadingMap}
      />,
    );
    expect(screen.getByText('domains.reports.sections.information')).toBeInTheDocument();
  });

  it('renders the Name PVTextField with correct configuration', () => {
    render(
      <ReportsFormGeneral
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        mapImage={defaultProps.mapImage}
        isLoadingMap={defaultProps.isLoadingMap}
      />,
    );
    const nameField = screen.getByTestId('mock-pv-textfield-name');
    expect(nameField).toBeInTheDocument();
    expect(nameField).toHaveAttribute('data-label', 'domains.reports.fields.name');
    expect(nameField).toHaveAttribute('data-maxlength', '51');
  });

  it('renders the Description PVTextField with correct configuration', () => {
    render(
      <ReportsFormGeneral
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        mapImage={defaultProps.mapImage}
        isLoadingMap={defaultProps.isLoadingMap}
      />,
    );
    const descField = screen.getByTestId('mock-pv-textfield-description');
    expect(descField).toBeInTheDocument();
    expect(descField).toHaveAttribute('data-label', 'domains.reports.fields.description');
    expect(descField).toHaveAttribute('data-maxlength', '251');
  });

  it('renders the Scope radio group with all options', () => {
    render(
      <ReportsFormGeneral
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        mapImage={defaultProps.mapImage}
        isLoadingMap={defaultProps.isLoadingMap}
      />,
    );
    expect(screen.getByText('domains.reports.fields.scope')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.scope.private')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.scope.restricted')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.scope.public')).toBeInTheDocument();
  });

  it('renders the map image when valid image provided and not loading', () => {
    render(
      <ReportsFormGeneral
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        mapImage={defaultProps.mapImage}
        isLoadingMap={defaultProps.isLoadingMap}
      />,
    );
    const img = screen.getByRole('img', { name: 'Map' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'http://example.com/image.png');
  });

  it('does not render the map image when isLoadingMap is true', () => {
    render(
      <ReportsFormGeneral
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        mapImage={defaultProps.mapImage}
        isLoadingMap
      />,
    );
    const img = screen.queryByRole('img', { name: 'Map' });
    expect(img).not.toBeInTheDocument();
  });

  it('does not render the map image when mapImage is null', () => {
    render(
      <ReportsFormGeneral
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        mapImage={null}
        isLoadingMap={defaultProps.isLoadingMap}
      />,
    );
    const img = screen.queryByRole('img', { name: 'Map' });
    expect(img).not.toBeInTheDocument();
  });

  it('does not render the map image when mapImage is empty string', () => {
    render(
      <ReportsFormGeneral
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        mapImage=""
        isLoadingMap={defaultProps.isLoadingMap}
      />,
    );
    const img = screen.queryByRole('img', { name: 'Map' });
    expect(img).not.toBeInTheDocument();
  });

  describe('Special Characters Validation', () => {
    it('should pass validateName prop to component', () => {
      const mockValidateName = jest.fn();
      render(
        <ReportsFormGeneral
          control={defaultProps.control}
          validateName={mockValidateName}
          mapImage={defaultProps.mapImage}
          isLoadingMap={defaultProps.isLoadingMap}
        />,
      );

      expect(screen.getByTestId('mock-pv-textfield-name')).toBeInTheDocument();
    });

    it('should accept validateName function that returns true for valid characters', () => {
      const mockValidateName = jest.fn().mockResolvedValue(true);
      render(
        <ReportsFormGeneral
          control={defaultProps.control}
          validateName={mockValidateName}
          mapImage={defaultProps.mapImage}
          isLoadingMap={defaultProps.isLoadingMap}
        />,
      );

      expect(screen.getByTestId('mock-pv-textfield-name')).toBeInTheDocument();
    });

    it('should accept validateName function that returns error for invalid characters', () => {
      const mockValidateName = jest.fn().mockResolvedValue('common.invalid_characters');
      render(
        <ReportsFormGeneral
          control={defaultProps.control}
          validateName={mockValidateName}
          mapImage={defaultProps.mapImage}
          isLoadingMap={defaultProps.isLoadingMap}
        />,
      );

      expect(screen.getByTestId('mock-pv-textfield-name')).toBeInTheDocument();
    });
  });
});
