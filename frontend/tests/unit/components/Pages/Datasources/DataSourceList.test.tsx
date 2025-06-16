import { render, screen } from '@testing-library/react';
import { DataSourceModel } from '../../../../../src/models/datasources.model';
import DataSourceList from '../../../../../src/pages/DataSources/DataSourceList';

describe('DataSourceList', () => {
  const mockData: DataSourceModel[] = [
    { id: '1', name: 'Test Data Source 1' },
    { id: '2', name: 'Test Data Source 2' },
  ];

  it('renders correctly with provided data', () => {
    render(<DataSourceList data={mockData} />);
    const dataGrid = screen.getByRole('grid');
    expect(dataGrid).toBeInTheDocument();
    expect(screen.getByText('Test Data Source 1')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source 2')).toBeInTheDocument();
  });

  it('renders correctly when data prop is undefined', () => {
    render(<DataSourceList data={undefined} />);
    const dataGrid = screen.getByRole('grid');
    expect(dataGrid).toBeInTheDocument();
  });

  it('renders correctly when data prop is an empty array', () => {
    render(<DataSourceList data={[]} />);
    const dataGrid = screen.getByRole('grid');
    expect(dataGrid).toBeInTheDocument();
  });
});
