// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PublishDialog } from '../../../../src/components/Publish/PublishDialog';
import { CustomError } from '../../../../src/services/api/IApiService';

describe('PublishDialog', () => {
  it('opens with empty form ready to fill', () => {
    render(
      <PublishDialog
        resourceType="maps"
        isOpen={true}
        isPublishing={false}
        publishError={null}
        onSubmit={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.publish')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('common.publish.placeholders.name')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'common.publish.button' })).toBeInTheDocument();
  });

  it('cancels and closes without submitting', async () => {
    const handleClose = jest.fn();

    render(
      <PublishDialog
        resourceType="plots"
        isOpen={true}
        isPublishing={false}
        publishError={null}
        onSubmit={jest.fn()}
        onClose={handleClose}
      />,
    );

    expect(screen.getByText('domains.plots.publish')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    expect(handleClose).toHaveBeenCalled();
  });

  it('connects submit button to form', () => {
    render(
      <PublishDialog
        resourceType="instances"
        isOpen={true}
        isPublishing={false}
        publishError={null}
        onSubmit={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByText('domains.instances.publish')).toBeInTheDocument();

    const submitButton = screen.getByRole('button', { name: 'common.publish.button' });
    expect(submitButton).toHaveAttribute('form', 'publish-form');
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('shows publishing state with disabled button', () => {
    render(
      <PublishDialog
        resourceType="plots"
        isOpen={true}
        isPublishing={true}
        publishError={null}
        onSubmit={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByText('domains.plots.publish')).toBeInTheDocument();

    const button = screen.getByRole('button', { name: 'common.publish.publishing' });
    expect(button).toBeDisabled();
  });

  it('displays error and keeps dialog open', () => {
    const error = new CustomError('Network failure', 'PUBLISH_ERROR');

    render(
      <PublishDialog
        resourceType="instances"
        isOpen={true}
        isPublishing={false}
        publishError={error}
        onSubmit={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('domains.instances.publish')).toBeInTheDocument();
    expect(screen.getByText('Network failure')).toBeInTheDocument();
  });

  it('opens pre-filled with existing resource data', () => {
    render(
      <PublishDialog
        resourceType="plots"
        isOpen={true}
        isPublishing={false}
        publishError={null}
        onSubmit={jest.fn()}
        onClose={jest.fn()}
        initialName="Existing Map"
        initialDescription="Current description"
      />,
    );

    expect(screen.getByText('domains.plots.publish')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('common.publish.placeholders.name')).toHaveValue(
      'Existing Map',
    );
    expect(screen.getByPlaceholderText('common.publish.placeholders.description')).toHaveValue(
      'Current description',
    );
  });

  it('disables category field while loading', () => {
    render(
      <PublishDialog
        resourceType="instances"
        isOpen={true}
        isPublishing={false}
        publishError={null}
        onSubmit={jest.fn()}
        onClose={jest.fn()}
        loadingCategories={true}
      />,
    );

    expect(screen.getByText('domains.instances.publish')).toBeInTheDocument();

    const categoryField = screen.getByPlaceholderText('common.publish.placeholders.categories');
    expect(categoryField).toHaveClass('Mui-disabled');
  });

  it('disables submit button when no categories available', () => {
    render(
      <PublishDialog
        resourceType="maps"
        isOpen={true}
        isPublishing={false}
        publishError={null}
        onSubmit={jest.fn()}
        onClose={jest.fn()}
        categories={[]}
      />,
    );

    expect(screen.getByText('domains.maps.publish')).toBeInTheDocument();

    const submitButton = screen.getByRole('button', { name: 'common.publish.button' });
    expect(submitButton).toBeDisabled();
  });
});
