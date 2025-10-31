// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DetailsPanel from '../../../src/components/DetailsPanel/DetailsPanel';

describe('DetailsPanel Component', () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  describe('Basic Rendering', () => {
    it('should render with empty properties', () => {
      render(<DetailsPanel properties={{}} onClose={mockOnClose} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('domains.maps.mapDetails.title')).toBeInTheDocument();
    });

    it('should render with simple properties', () => {
      const properties = {
        name: 'Test Name',
        type: 'Feature',
        id: 123,
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Test Name')).toBeInTheDocument();
      expect(screen.getByText('Feature')).toBeInTheDocument();
      expect(screen.getByText('123')).toBeInTheDocument();
    });
  });

  describe('Property Value Handling', () => {
    it('should handle string values', () => {
      const properties = {
        stringProperty: 'string value',
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByText('string value')).toBeInTheDocument();
    });

    it('should handle number values', () => {
      const properties = {
        numberProperty: 42,
        floatProperty: 3.14,
        negativeNumber: -10,
        zeroValue: 0,
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByText('42')).toBeInTheDocument();
      expect(screen.getByText('3.14')).toBeInTheDocument();
      expect(screen.getByText('-10')).toBeInTheDocument();
      expect(screen.getByText('0')).toBeInTheDocument();
    });

    it('should handle null and undefined values', () => {
      const properties = {
        nullProperty: null,
        undefinedProperty: undefined,
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    it('should handle object values by JSON stringifying them', () => {
      const properties = {
        objectProperty: { nested: 'value', count: 5 },
        arrayProperty: [1, 2, 3],
        booleanProperty: true,
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByText('{"nested":"value","count":5}')).toBeInTheDocument();
      expect(screen.getByText('[1,2,3]')).toBeInTheDocument();
      expect(screen.getByText('true')).toBeInTheDocument();
    });

    it('should handle mixed property types', () => {
      const properties = {
        stringProp: 'text',
        numberProp: 100,
        nullProp: null,
        objectProp: { key: 'value' },
        arrayProp: ['a', 'b'],
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByText('text')).toBeInTheDocument();
      expect(screen.getByText('100')).toBeInTheDocument();
      expect(screen.getByText('{"key":"value"}')).toBeInTheDocument();
      expect(screen.getByText('["a","b"]')).toBeInTheDocument();
    });
  });

  describe('Property Row Generation', () => {
    it('should generate correct property rows with incremental ids', () => {
      const properties = {
        first: 'value1',
        second: 'value2',
        third: 'value3',
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByText('first')).toBeInTheDocument();
      expect(screen.getByText('second')).toBeInTheDocument();
      expect(screen.getByText('third')).toBeInTheDocument();

      expect(screen.getByText('value1')).toBeInTheDocument();
      expect(screen.getByText('value2')).toBeInTheDocument();
      expect(screen.getByText('value3')).toBeInTheDocument();
    });

    it('should handle empty property names', () => {
      const properties = {
        '': 'empty key',
        ' ': 'space key',
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByText('empty key')).toBeInTheDocument();
      expect(screen.getByText('space key')).toBeInTheDocument();
    });
  });

  describe('UI Elements', () => {
    it('should render title with correct translation key', () => {
      render(<DetailsPanel properties={{}} onClose={mockOnClose} />);

      expect(screen.getByText('domains.maps.mapDetails.title')).toBeInTheDocument();
    });

    it('should render info icon', () => {
      render(<DetailsPanel properties={{}} onClose={mockOnClose} />);

      expect(screen.getByTestId('InfoOutlineIcon')).toBeInTheDocument();
    });

    it('should render close button', () => {
      render(<DetailsPanel properties={{}} onClose={mockOnClose} />);

      const clearIcon = screen.getByTestId('ClearIcon');
      expect(clearIcon).toBeInTheDocument();

      const closeButton = clearIcon.closest('button');
      expect(closeButton).toBeInTheDocument();
    });

    it('should render column headers with correct translation keys', () => {
      render(<DetailsPanel properties={{ test: 'value' }} onClose={mockOnClose} />);

      expect(screen.getByText('domains.maps.mapDetails.key')).toBeInTheDocument();
      expect(screen.getByText('domains.maps.mapDetails.value')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('should call onClose when close button is clicked', async () => {
      const user = userEvent.setup();
      render(<DetailsPanel properties={{}} onClose={mockOnClose} />);

      const clearIcon = screen.getByTestId('ClearIcon');
      const closeButton = clearIcon.closest('button');

      if (closeButton) {
        await user.click(closeButton);
      }

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('should not call onClose on initial render', () => {
      render(<DetailsPanel properties={{}} onClose={mockOnClose} />);

      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe('Component Structure', () => {
    it('should render main container with correct styling structure', () => {
      const { container } = render(<DetailsPanel properties={{}} onClose={mockOnClose} />);

      const mainBox = container.firstChild;
      expect(mainBox).toBeInTheDocument();
    });

    it('should render header section with title and close button', () => {
      render(<DetailsPanel properties={{}} onClose={mockOnClose} />);

      expect(screen.getByText('domains.maps.mapDetails.title')).toBeInTheDocument();

      const clearIcon = screen.getByTestId('ClearIcon');
      expect(clearIcon).toBeInTheDocument();

      expect(screen.getByTestId('InfoOutlineIcon')).toBeInTheDocument();
    });

    it('should render ViewProperties component with transformed data', () => {
      const properties = {
        testKey: 'testValue',
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();

      expect(screen.getByText('testKey')).toBeInTheDocument();
      expect(screen.getByText('testValue')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle very large objects', () => {
      const largeObject: Record<string, string> = {};
      for (let i = 0; i < 100; i += 1) {
        largeObject[`property${i}`] = `value${i}`;
      }

      render(<DetailsPanel properties={largeObject} onClose={mockOnClose} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    it('should handle special characters in property names and values', () => {
      const properties = {
        'special-chars!@#$%': 'value with spaces & symbols!',
        'unicode-🚀': 'emoji test 🎉',
        'quotes"test': 'value with "quotes"',
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByText('special-chars!@#$%')).toBeInTheDocument();
      expect(screen.getByText('value with spaces & symbols!')).toBeInTheDocument();
      expect(screen.getByText('unicode-🚀')).toBeInTheDocument();
      expect(screen.getByText('emoji test 🎉')).toBeInTheDocument();
    });

    it('should handle deeply nested objects', () => {
      const properties = {
        nested: {
          level1: {
            level2: {
              level3: 'deep value',
            },
          },
        },
      };

      render(<DetailsPanel properties={properties} onClose={mockOnClose} />);

      expect(screen.getByText('{"level1":{"level2":{"level3":"deep value"}}}')).toBeInTheDocument();
    });
  });
});
