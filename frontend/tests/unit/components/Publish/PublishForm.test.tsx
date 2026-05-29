// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PublishForm from '../../../../src/components/Publish/PublishForm';
import { CustomError } from '../../../../src/services/api/IApiService';
import { Category } from '../../../../src/hooks/usePublish';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('PublishForm', () => {
  it('allows user to fill in all fields', async () => {
    render(<PublishForm onSubmit={jest.fn()} />);

    await userEvent.type(screen.getByPlaceholderText('common.publish.placeholders.name'), 'My Map');
    await userEvent.type(
      screen.getByPlaceholderText('common.publish.placeholders.description'),
      'Map description',
    );
    await userEvent.type(screen.getByPlaceholderText('common.publish.placeholders.licence'), 'MIT');

    expect(screen.getByPlaceholderText('common.publish.placeholders.name')).toHaveValue('My Map');
    expect(screen.getByPlaceholderText('common.publish.placeholders.description')).toHaveValue(
      'Map description',
    );
    expect(screen.getByPlaceholderText('common.publish.placeholders.licence')).toHaveValue('MIT');
    expect(screen.getByText('15/160')).toBeInTheDocument();
  });

  it('displays server error to user', () => {
    const error = new CustomError('Network failure', 'PUBLISH_ERROR');

    render(<PublishForm onSubmit={jest.fn()} error={error} />);

    expect(screen.getByText('Network failure')).toBeInTheDocument();
  });

  it('prevents category selection while loading', () => {
    render(<PublishForm onSubmit={jest.fn()} loadingCategories={true} />);

    const categoryField = screen.getByPlaceholderText('common.publish.placeholders.categories');
    expect(categoryField).toHaveClass('Mui-disabled');
  });

  it('shows prefilled data for existing resource', () => {
    render(
      <PublishForm
        onSubmit={jest.fn()}
        initialName="Existing Map"
        initialDescription="Current description"
      />,
    );

    expect(screen.getByPlaceholderText('common.publish.placeholders.name')).toHaveValue(
      'Existing Map',
    );
    expect(screen.getByPlaceholderText('common.publish.placeholders.description')).toHaveValue(
      'Current description',
    );
  });

  it('allows optional price field to remain empty', () => {
    render(<PublishForm onSubmit={jest.fn()} />);

    const priceField = screen.getByPlaceholderText('common.publish.placeholders.price');
    expect(priceField).toHaveValue('');
  });

  it('displays categories with name and description', async () => {
    const categories: Category[] = [
      {
        id: '1',
        name: 'Transport',
        description: 'Roads and highways',
        lifecycleStatus: 'active',
        isRoot: true,
        parentId: null,
      },
      {
        id: '2',
        name: 'Environment',
        lifecycleStatus: 'active',
        isRoot: true,
        parentId: null,
      },
    ];

    render(<PublishForm onSubmit={jest.fn()} categories={categories} />);

    const categoryField = screen.getByPlaceholderText('common.publish.placeholders.categories');
    await userEvent.click(categoryField);

    expect(screen.getByText('Transport - Roads and highways')).toBeInTheDocument();
    expect(screen.getByText('Environment')).toBeInTheDocument();
  });

  it('displays error message when no categories are available', () => {
    render(<PublishForm onSubmit={jest.fn()} categories={[]} loadingCategories={false} />);

    expect(
      screen.getByText('common.publish.categoriesError. common.try_again_later'),
    ).toBeInTheDocument();
  });
});
