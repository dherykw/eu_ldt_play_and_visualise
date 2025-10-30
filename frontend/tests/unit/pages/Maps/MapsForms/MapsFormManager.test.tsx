// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen, fireEvent } from '@testing-library/react';
import MapsFormManager, {
  FormComponentRenderProps,
} from '../../../../../src/pages/Maps/MapsForms/MapsFormManager';
import { MapsFormData } from '../../../../../src/models/maps.model';

const MockFormComponent = jest.fn(
  ({
    initialData,
    onSubmit,
    onCancel,
    isLoading,
    formTitle,
    onChange,
  }: FormComponentRenderProps<MapsFormData>) => (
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
            layers: [],
            plots: [],
            scope: 'PUBLIC',
            style_url: 'positron',
            map_image: 'some_image',
            municipalities: [],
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
            layers: [],
            plots: [],
            scope: 'PUBLIC',
            style_url: 'positron',
            map_image: 'some_image',
            municipalities: [],
          });
        }}
      >
        Change
      </button>
    </div>
  ),
);

describe('MapsFormManager', () => {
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
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
      />,
    );
    expect(screen.getByTestId('mock-form-component')).toBeInTheDocument();
  });

  it('does not render FormComponent when isOpen is false', () => {
    render(
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={false}
        onRequestClose={defaultProps.onRequestClose}
      />,
    );
    expect(screen.queryByTestId('mock-form-component')).not.toBeInTheDocument();
  });

  it('passes initialData to FormComponent', () => {
    const initialData = { name: 'initial map', description: 'initial description' };
    render(
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        initialData={initialData}
      />,
    );
    expect(screen.getByTestId('initial-data')).toHaveTextContent(JSON.stringify(initialData));
  });

  it('passes isLoading to FormComponent', () => {
    render(
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
      />,
    );
    expect(screen.getByTestId('is-loading')).toHaveTextContent('true');
  });

  it('passes an empty string as formTitle to FormComponent', () => {
    render(
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
      />,
    );
    expect(screen.getByTestId('form-title')).toHaveTextContent('');
  });

  it('calls onSubmit with formData and originalData when FormComponent submits', () => {
    const initialData = { name: 'initial map', description: 'initial description' };
    render(
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        initialData={initialData}
      />,
    );
    fireEvent.click(screen.getByText('Submit'));
    expect(defaultProps.onSubmit).toHaveBeenCalledWith(
      {
        name: 'test',
        description: 'test desc',
        layers: [],
        plots: [],
        scope: 'PUBLIC',
        style_url: 'positron',
        map_image: 'some_image',
        municipalities: [],
      },
      initialData,
    );
  });

  it('calls onRequestClose when FormComponent cancels', () => {
    render(
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
      />,
    );
    fireEvent.click(screen.getByText('Cancel'));
    expect(defaultProps.onRequestClose).toHaveBeenCalledTimes(1);
  });

  it('calls onChange when FormComponent triggers change', () => {
    const handleChange = jest.fn();
    render(
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        onChange={handleChange}
      />,
    );
    fireEvent.click(screen.getByText('Change'));
    expect(handleChange).toHaveBeenCalledWith({
      name: 'changed',
      description: 'changed desc',
      layers: [],
      plots: [],
      scope: 'PUBLIC',
      style_url: 'positron',
      map_image: 'some_image',
      municipalities: [],
    });
  });

  it('does not call onChange if not provided', () => {
    render(
      <MapsFormManager
        FormComponent={defaultProps.FormComponent}
        onSubmit={defaultProps.onSubmit}
        isLoading={defaultProps.isLoading}
        isOpen={defaultProps.isOpen}
        onRequestClose={defaultProps.onRequestClose}
        onChange={undefined}
      />,
    );
    fireEvent.click(screen.getByText('Change'));
    // Expect no error and onChange not to be called (as it's undefined)
    // This test primarily ensures no crash when onChange is not provided.
  });
});
