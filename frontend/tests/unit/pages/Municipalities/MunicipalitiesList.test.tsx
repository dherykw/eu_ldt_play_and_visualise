import { render, screen, fireEvent } from '@testing-library/react';
import MunicipalitiesList from '../../../../src/pages/Municipalities/MunicipalitiesList';
import { MunicipalitiesModel } from '../../../../src/models/municipalities.model';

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

describe('MunicipalitiesList', () => {
  const mockMunicipalities: MunicipalitiesModel[] = [
    {
      id: '1',
      name: 'Municipality A',
      region: 'Region 1',
      geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
      dataSources: [],
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      name: 'Municipality B',
      region: 'Region 2',
      geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
      dataSources: [],
      createdAt: '',
      updatedAt: '',
    },
  ];

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with no data', () => {
    render(
      <MunicipalitiesList
        data={[]}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );
    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    // Expect "No rows" to be rendered when no data is provided
    expect(screen.getByText('No rows')).toBeInTheDocument();
    expect(screen.queryByText('Municipality A')).not.toBeInTheDocument();
  });

  it('renders with provided data and translated headers', () => {
    render(
      <MunicipalitiesList
        data={mockMunicipalities}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    // Check if headers are translated
    expect(screen.getByText('domains.municipalities.fields.name')).toBeInTheDocument();
    expect(screen.getByText('domains.municipalities.fields.region')).toBeInTheDocument();

    // Check if data is rendered
    expect(screen.getByText('Municipality A')).toBeInTheDocument();
    expect(screen.getByText('Region 1')).toBeInTheDocument();
    expect(screen.getByText('Municipality B')).toBeInTheDocument();
    expect(screen.getByText('Region 2')).toBeInTheDocument();

    // Check for visibility icon and PVActionsMenu for each row
    const visibilityIcons = screen.getAllByLabelText('view');
    expect(visibilityIcons).toHaveLength(mockMunicipalities.length);

    const pvActionsMenus = screen.getAllByTestId('pv-actions-menu');
    expect(pvActionsMenus).toHaveLength(mockMunicipalities.length);
  });

  it('does not render checkboxes when checkboxSelection is false', () => {
    render(
      <MunicipalitiesList
        data={mockMunicipalities}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );

    // Check that the checkbox for selecting all rows is not present
    expect(screen.queryByLabelText('Select all rows')).not.toBeInTheDocument();

    // Check that individual row checkboxes are not present
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('calls onEdit when edit button is clicked', () => {
    render(
      <MunicipalitiesList
        data={mockMunicipalities}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );

    const editButtons = screen.getAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockMunicipalities[0]);
  });

  it('calls onRemove when remove button is clicked', () => {
    render(
      <MunicipalitiesList
        data={mockMunicipalities}
        onEdit={mockOnEdit}
        onRemove={mockOnRemove}
        checkboxSelection={false}
      />,
    );

    const removeButtons = screen.getAllByTestId('remove-button');
    fireEvent.click(removeButtons[1]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockMunicipalities[1]);
  });
});
