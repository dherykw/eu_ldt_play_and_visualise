import { render, screen, fireEvent } from '@testing-library/react';
import DataLayersList from '../../../../src/pages/DataLayers/DataLayersList';
import { DataLayerModel } from '../../../../src/models/dataLayers.model';

jest.mock('../../../../src/components/PVDataGrid/PVActionsMenu', () => ({
  __esModule: true,
  default: jest.fn(({ record, onEdit, onRemove }) => (
    <div data-testid="pv-actions-menu">
      <button type="button" onClick={() => onEdit?.(record)} data-testid="edit-button">
        Edit
      </button>
      <button type="button" onClick={() => onRemove?.(record)} data-testid="remove-button">
        Remove
      </button>
    </div>
  )),
}));

describe('DataLayersList', () => {
  const mockDataLayers: DataLayerModel[] = [
    {
      id: '1',
      name: 'DataLayer A',
      owner: 'owner-id-1',
      dataSource: 'datasource-id-1',
      scope: { type: 'UNIVERSAL', municipality: 'mun-id-1' },
      type: 'BASE',
      configuration: {},
    },
    {
      id: '2',
      name: 'DataLayer B',
      owner: 'owner-id-2',
      dataSource: 'datasource-id-2',
      scope: { type: 'MUNICIPALITY', municipality: 'mun-id-2' },
      type: 'STATIC',
      configuration: {},
    },
  ];

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with no data', () => {
    render(
      <DataLayersList
        data={[]}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );
    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('No rows')).toBeInTheDocument();
    expect(screen.queryByText('DataLayer A')).not.toBeInTheDocument();
  });

  it('renders with provided data and translated headers', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.fields.name')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.fields.type')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.fields.dataSource')).toBeInTheDocument();

    expect(screen.getByText('DataLayer A')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.dataLayerTypes.BASE')).toBeInTheDocument();
    expect(screen.getByText('DataLayer B')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.dataLayerTypes.STATIC')).toBeInTheDocument();

    const visibilityIcons = screen.getAllByLabelText('view');
    expect(visibilityIcons).toHaveLength(mockDataLayers.length);

    const pvActionsMenus = screen.getAllByTestId('pv-actions-menu');
    expect(pvActionsMenus).toHaveLength(mockDataLayers.length);
  });

  it('does not render checkboxes when checkboxSelection is false', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );

    expect(screen.queryByLabelText('Select all rows')).not.toBeInTheDocument();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('calls onEdit when edit button is clicked', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );

    const editButtons = screen.getAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockDataLayers[0]);
  });

  it('calls onRemove when remove button is clicked', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );

    const removeButtons = screen.getAllByTestId('remove-button');
    fireEvent.click(removeButtons[1]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockDataLayers[1]);
  });
});
