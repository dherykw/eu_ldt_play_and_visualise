// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import React from 'react';
import MapSummaryDialog from '../../../../src/components/MapSummary/MapSummaryDialog';

// Mock PVDialog component
jest.mock('../../../../src/components/PVDialog/PVDialog', () => ({
  __esModule: true,
  default: function MockPVDialog({
    open,
    title,
    content,
    onClose,
    buttons,
    variants,
  }: {
    open: boolean;
    title: string;
    content: React.ReactElement;
    onClose: () => void;
    buttons: unknown[];
    variants: { scope: string };
  }) {
    return open ? (
      <div data-testid="pv-dialog">
        <div data-testid="dialog-title">{title}</div>
        <div data-testid="dialog-content">{content}</div>
        <div data-testid="dialog-variant">{variants.scope}</div>
        <button onClick={onClose} aria-label="close">
          Close
        </button>
        <div data-testid="buttons-count">{buttons.length}</div>
      </div>
    ) : null;
  },
}));

describe('MapSummaryDialog', () => {
  const mockTranslation = jest.fn((key: string) => key);
  const mockOnClose = jest.fn();
  const mockContent = <div data-testid="mock-content">Test Content</div>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders nothing when dialog is closed', () => {
    const { container } = render(
      <MapSummaryDialog
        open={false}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders dialog when open is true', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(screen.getByTestId('pv-dialog')).toBeInTheDocument();
  });

  it('calls translation function with correct key for title', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(mockTranslation).toHaveBeenCalledWith('maps.summary');
  });

  it('displays translated title', () => {
    const customTranslation = (key: string) => {
      if (key === 'maps.summary') return 'Map Summary';
      return key;
    };

    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={customTranslation}
      />,
    );

    expect(screen.getByTestId('dialog-title')).toHaveTextContent('Map Summary');
  });

  it('renders provided content', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(screen.getByTestId('mock-content')).toBeInTheDocument();
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('passes onClose handler correctly', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    const closeButton = screen.getByLabelText('close');
    closeButton.click();

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('passes empty buttons array to PVDialog', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(screen.getByTestId('buttons-count')).toHaveTextContent('0');
  });

  it('passes export variant to PVDialog', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(screen.getByTestId('dialog-variant')).toHaveTextContent('summary');
  });

  it('passes compactSummary variant when hasError is true', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
        hasError={true}
      />,
    );

    expect(screen.getByTestId('dialog-variant')).toHaveTextContent('compactSummary');
  });

  it('passes compactSummary variant when isLoading is true', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
        isLoading={true}
      />,
    );

    expect(screen.getByTestId('dialog-variant')).toHaveTextContent('compactSummary');
  });

  it('handles complex content elements', () => {
    const complexContent = (
      <div>
        <h1>Complex Title</h1>
        <p>Paragraph content</p>
        <ul>
          <li>Item 1</li>
          <li>Item 2</li>
        </ul>
      </div>
    );

    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={complexContent}
        translation={mockTranslation}
      />,
    );

    expect(screen.getByText('Complex Title')).toBeInTheDocument();
    expect(screen.getByText('Paragraph content')).toBeInTheDocument();
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });

  it('does not call onClose on initial render', () => {
    render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('toggles visibility when open prop changes', () => {
    const { rerender, container } = render(
      <MapSummaryDialog
        open={true}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(screen.getByTestId('pv-dialog')).toBeInTheDocument();

    rerender(
      <MapSummaryDialog
        open={false}
        onClose={mockOnClose}
        content={mockContent}
        translation={mockTranslation}
      />,
    );

    expect(container.firstChild).toBeNull();
  });
});
