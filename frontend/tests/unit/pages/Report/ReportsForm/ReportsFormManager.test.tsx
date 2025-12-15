// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { FormComponentRenderProps } from '../../../../../src/components/Forms/FormManager';
import ReportsFormManager from '../../../../../src/pages/Report/ReportsForm/ReportsFormManager';

interface TestData {
  name: string;
  description: string;
}

const MockFormComponent = jest.fn(
  ({
    initialData,
    onSubmit,
    onCancel,
    isLoading,
    formTitle,
    onChange,
  }: FormComponentRenderProps<TestData>) => (
    <div data-testid="mock-form-component">
      <span data-testid="initial-data">{JSON.stringify(initialData)}</span>
      <span data-testid="is-loading">{String(isLoading)}</span>
      <span data-testid="form-title">{formTitle}</span>
      <button
        type="button"
        onClick={() => {
          onSubmit({
            name: 'test',
            description: 'test desc',
          });
        }}
      >
        Submit
      </button>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          onChange?.({
            name: 'changed',
            description: 'changed desc',
          });
        }}
      >
        Change
      </button>
    </div>
  ),
);

describe('ReportsFormManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const defaultProps = {
    FormComponent: MockFormComponent,
    onSubmit: jest.fn(),
    isLoading: false,
    isOpen: true,
    onRequestClose: jest.fn(),
  };

  it('renders FormComponent when isOpen is true', () => {
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        formTitle="Create Report"
      />,
    );
    expect(screen.getByTestId('mock-form-component')).toBeInTheDocument();
  });

  it('does not render FormComponent when isOpen is false', () => {
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={false}
        onRequestClose={defaultProps.onRequestClose}
        formTitle="Create Report"
      />,
    );
    expect(screen.queryByTestId('mock-form-component')).not.toBeInTheDocument();
  });

  it('passes initialData to FormComponent', () => {
    const initialData = { name: 'initial report', description: 'initial description' };
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        initialData={initialData}
        formTitle="Edit Report"
      />,
    );
    expect(screen.getByTestId('initial-data')).toHaveTextContent(JSON.stringify(initialData));
  });

  it('passes isLoading to FormComponent', () => {
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        formTitle="Create Report"
      />,
    );
    expect(screen.getByTestId('is-loading')).toHaveTextContent('true');
  });

  it('passes formTitle to FormComponent', () => {
    const testTitle = 'Report Form Title';
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        formTitle={testTitle}
      />,
    );
    expect(screen.getByTestId('form-title')).toHaveTextContent(testTitle);
  });

  it('calls onSubmit with formData and originalData when FormComponent submits', () => {
    const initialData = { name: 'initial report', description: 'initial description' };
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        initialData={initialData}
        formTitle="Edit Report"
      />,
    );
    fireEvent.click(screen.getByText('Submit'));
    expect(defaultProps.onSubmit).toHaveBeenCalledWith(
      {
        name: 'test',
        description: 'test desc',
      },
      initialData,
    );
  });

  it('calls onRequestClose when FormComponent cancels', () => {
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        formTitle="Create Report"
      />,
    );
    fireEvent.click(screen.getByText('Cancel'));
    expect(defaultProps.onRequestClose).toHaveBeenCalledTimes(1);
  });

  it('calls onChange when FormComponent triggers change', () => {
    const handleChange = jest.fn();
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        onChange={handleChange}
        formTitle="Create Report"
      />,
    );
    fireEvent.click(screen.getByText('Change'));
    expect(handleChange).toHaveBeenCalledWith({
      name: 'changed',
      description: 'changed desc',
    });
  });

  it('does not call onChange if not provided', () => {
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        onChange={undefined}
        formTitle="Create Report"
      />,
    );
    fireEvent.click(screen.getByText('Change'));
  });

  it('uses default onChange function when onChange prop is not provided', () => {
    render(
      <ReportsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        formTitle="Create Report"
      />,
    );

    expect(() => {
      fireEvent.click(screen.getByText('Change'));
    }).not.toThrow();
  });
});
