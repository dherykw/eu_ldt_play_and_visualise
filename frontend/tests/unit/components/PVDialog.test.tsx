import { render, screen, fireEvent } from '@testing-library/react';
import PVDialog from '../../../src/components/PVDialog/PVDialog';

describe('PVDialog', () => {
  const mockProps = {
    open: true,
    title: 'Test Title',
    content: 'Test Content',
    buttons: [],
  };

  it('renders title and content correctly', () => {
    render(
      <PVDialog
        open={mockProps.open}
        title={mockProps.title}
        content={mockProps.content}
        buttons={[]}
      />,
    );
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('renders buttons correctly', () => {
    const handleButtonClick = jest.fn();
    const buttons = [
      { text: 'Ok', onClick: handleButtonClick },
      { text: 'Cancel', onClick: jest.fn() },
    ];
    render(
      <PVDialog
        open={mockProps.open}
        title={mockProps.title}
        content={mockProps.content}
        buttons={buttons}
      />,
    );
    expect(screen.getByText('Ok')).toBeInTheDocument();
    const cancelButton = screen.getAllByText('Cancel');
    expect(cancelButton.length).toBe(1);

    fireEvent.click(screen.getByText('Ok'));
    expect(handleButtonClick).toHaveBeenCalled();
  });

  it('renders only one button when only one button is provided', () => {
    const handleButtonClick = jest.fn();
    const buttons = [{ text: 'Ok', onClick: handleButtonClick }];
    render(
      <PVDialog
        open={mockProps.open}
        title={mockProps.title}
        content={mockProps.content}
        buttons={buttons}
      />,
    );
    expect(screen.getByText('Ok')).toBeInTheDocument();
    const cancelButton = screen.queryByText('Cancel');
    expect(cancelButton).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Ok'));
    expect(handleButtonClick).toHaveBeenCalled();
  });
});
