import { render, screen } from '@testing-library/react';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import PVDialog from '../../../../src/components/PVDialog/PVDialog';

describe('PVDialog', () => {
  const defaultProps = {
    open: true,
    title: 'Test Title',
    content: 'Test Content',
    buttons: [
      { text: 'Button 1', onClick: jest.fn() },
      { text: 'Button 2', onClick: jest.fn() },
    ],
  };

  it('renders the dialog with title and content', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
      />,
    );
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('renders buttons correctly', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
      />,
    );
    expect(screen.getByRole('button', { name: 'Button 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Button 2' })).toBeInTheDocument();
  });

  it('renders icon when dialogIcon is provided', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
        dialogIcon={<WarningAmberOutlinedIcon data-testid="warning-icon" />}
      />,
    );
    expect(screen.getByTestId('warning-icon')).toBeInTheDocument();
  });

  it('does not render icon when dialogIcon is omitted', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
      />,
    );
    expect(screen.queryByTestId('warning-icon')).not.toBeInTheDocument();
  });

  it('applies defaultProps correctly', () => {
    render(<PVDialog open title="Test" content="Content" buttons={[]} />);
    expect(PVDialog.defaultProps.width).toBe('auto');
    expect(PVDialog.defaultProps.height).toBe('auto');
    expect(PVDialog.defaultProps.dialogIcon).toBeNull();
  });
});
