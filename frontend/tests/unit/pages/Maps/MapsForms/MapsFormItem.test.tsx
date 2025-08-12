import { render, screen, fireEvent } from '@testing-library/react';
import { CustomError } from '../../../../../src/services/api';
import MapsFormItem from '../../../../../src/pages/Maps/MapsForms/MapsFormItem';

describe('MapsFormItem', () => {
  it('should render correctly with a name prop', () => {
    render(<MapsFormItem name="Test Item" errors={[]} />);
    expect(screen.getByText('Test Item')).toBeInTheDocument();
  });

  it('should render correctly with a name and type prop', () => {
    render(<MapsFormItem name="Test Item" type="Layer" errors={[]} />);
    expect(screen.getByText('Test Item')).toBeInTheDocument();
    expect(screen.getByText('[Layer]')).toBeInTheDocument();
  });

  it('should render with a custom color prop', () => {
    render(<MapsFormItem name="Test Item" color="#FF0000" errors={[]} />);
    const colorBar = screen.getByTestId('color-bar');
    expect(colorBar).toHaveStyle('background-color: #FF0000');
  });

  it('should render all three action buttons (Zoom, Toggle Visibility, Options)', () => {
    render(<MapsFormItem name="Test Item" errors={[]} />);
    expect(screen.getByLabelText('Zoom to item')).toBeInTheDocument();
    expect(screen.getByLabelText('Toggle visibility')).toBeInTheDocument();
    expect(screen.getByLabelText('Options')).toBeInTheDocument();
  });

  it('should display the correct tooltips for each button', async () => {
    render(<MapsFormItem name="Test Item" errors={[]} />);
    fireEvent.mouseOver(screen.getByLabelText('Zoom to item'));
    expect(await screen.findByText('Zoom to item')).toBeInTheDocument();

    fireEvent.mouseOver(screen.getByLabelText('Toggle visibility'));
    expect(await screen.findByText('Toggle visibility')).toBeInTheDocument();

    fireEvent.mouseOver(screen.getByLabelText('Options'));
    expect(await screen.findByText('Options')).toBeInTheDocument();
  });

  it('should call the onZoom callback when the "Zoom to item" button is clicked', () => {
    const mockOnZoom = jest.fn();
    render(<MapsFormItem name="Test Item" onZoom={mockOnZoom} errors={[]} />);
    fireEvent.click(screen.getByLabelText('Zoom to item'));
    expect(mockOnZoom).toHaveBeenCalledTimes(1);
  });

  it('should call the onToggleVisibility callback when the "Toggle visibility" button is clicked', () => {
    const mockOnToggleVisibility = jest.fn();
    render(
      <MapsFormItem name="Test Item" onToggleVisibility={mockOnToggleVisibility} errors={[]} />,
    );
    fireEvent.click(screen.getByLabelText('Toggle visibility'));
    expect(mockOnToggleVisibility).toHaveBeenCalledTimes(1);
  });

  it('should call the onMenuClick callback when the "Options" button is clicked', () => {
    const mockOnMenuClick = jest.fn();
    render(<MapsFormItem name="Test Item" onMenuClick={mockOnMenuClick} errors={[]} />);
    fireEvent.click(screen.getByLabelText('Options'));
    expect(mockOnMenuClick).toHaveBeenCalledTimes(1);
  });

  it('should use the default color if not provided', () => {
    render(<MapsFormItem name="Test Item" errors={[]} />);
    const colorBar = screen.getByTestId('color-bar');
    expect(colorBar).toHaveStyle('background-color: #1E88E5');
  });

  it('should not display the type if not provided', () => {
    render(<MapsFormItem name="Test Item" errors={[]} />);
    expect(screen.queryByText(/\[.*\]/)).not.toBeInTheDocument();
  });

  it('should not throw errors if optional callback props are not provided', () => {
    expect(() => render(<MapsFormItem name="Test Item" errors={[]} />)).not.toThrow();
  });

  it('should display errors when provided', () => {
    const errors = [
      {
        id: 'error1',
        type: 'layer' as const,
        error: new CustomError('Layer error message', 'LAYER_ERROR_CODE_1'),
      },
      {
        id: 'error2',
        type: 'layer' as const,
        error: new CustomError('Layer error message', 'LAYER_ERROR_CODE_2'),
      },
    ];
    render(<MapsFormItem name="Test Item" errors={errors} />);
    expect(screen.getByText('Error layer (error1): Layer error message')).toBeInTheDocument();
    expect(screen.getByText('Error layer (error2): Layer error message')).toBeInTheDocument();
  });

  it('should not display errors when errors array is empty', () => {
    render(<MapsFormItem name="Test Item" errors={[]} />);
    expect(screen.queryByText(/Error/)).not.toBeInTheDocument();
  });

  it('should not display errors when errors prop is not provided', () => {
    render(<MapsFormItem name="Test Item" errors={[]} />);
    expect(screen.queryByText(/Error/)).not.toBeInTheDocument();
  });
});
