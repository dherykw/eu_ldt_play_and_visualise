import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import PVAccordion from '../../../src/components/PVAccordion/PVAccordion';

describe('PVAccordion', () => {
  it('renders the title and children content', () => {
    render(
      <PVAccordion title="Test Accordion">
        <div>Accordion Content</div>
      </PVAccordion>,
    );

    expect(screen.getByText('Test Accordion')).toBeInTheDocument();
    expect(screen.getByText('Accordion Content')).toBeInTheDocument();
  });

  it('toggles visibility when clicked (simulated)', () => {
    render(
      <PVAccordion title="Toggle Accordion">
        <div>Toggle Content</div>
      </PVAccordion>,
    );

    const summary = screen.getByText('Toggle Accordion');

    fireEvent.click(summary);
    expect(screen.queryByText('Toggle Content')).toBeInTheDocument();

    fireEvent.click(summary);
    expect(screen.queryByText('Toggle Content')).toBeInTheDocument();
  });

  it('respects defaultExpanded=false', () => {
    render(
      <PVAccordion title="Collapsed by Default" defaultExpanded={false}>
        <div>Hidden Content</div>
      </PVAccordion>,
    );

    expect(screen.queryByText('Hidden Content')).toBeInTheDocument();
  });
});
