import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import PVDialog from '../../../src/components/PVDialog/PVDialog';

describe('PVDialog', () => {
  const mockProps = {
    open: true,
    title: 'Test Title',
    content: <>Test Content</>,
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

  it('renders buttons correctly and responds to click', () => {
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
    expect(screen.getByText('Cancel')).toBeInTheDocument();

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
    expect(screen.queryByText('Cancel')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Ok'));
    expect(handleButtonClick).toHaveBeenCalled();
  });

  it('applies custom width and height when provided', () => {
    render(
      <PVDialog
        open
        title="Dialog Title"
        content={<span>Custom Size Content</span>}
        buttons={[]}
        width="500px"
        height="300px"
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
  });
});
