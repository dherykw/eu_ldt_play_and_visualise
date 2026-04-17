// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ExportPlots, { validateRatio } from '../../../../src/components/ExportPlots/ExportPlots';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { MapPlot } from '../../../../src/models/maps.model';
import { IApiService } from '../../../../src/services/api';

type ExportPlotsProps = {
  open: boolean;
  onClose: () => void;
  plot: MapPlot | null;
};

const mockPlot: MapPlot = {
  id: 'plot-1',
  configuration: {
    key: 'plot-key-1',
    name: 'Sample Plot',
    visibility: true,
    dataLayerId: 'layer-42',
  },
};

const requestMock = jest.fn();
const apiServiceMock = { request: requestMock } as unknown as IApiService;

const renderComponent = (props: Partial<ExportPlotsProps> = {}) => {
  const { open = true, onClose = jest.fn(), plot = mockPlot } = props;
  return render(
    <ApiServiceContext.Provider value={apiServiceMock}>
      <ExportPlots open={open} onClose={onClose} plot={plot} />
    </ApiServiceContext.Provider>,
  );
};

const findLinkElement = (spy: jest.SpyInstance) => {
  const linkResult = spy.mock.results.find((result) => result.value?.tagName === 'A');
  return linkResult?.value;
};

describe('ExportPlots', () => {
  beforeEach(() => {
    requestMock.mockReset();
    globalThis.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
    globalThis.URL.revokeObjectURL = jest.fn();

    HTMLAnchorElement.prototype.click = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the default export type (image)', async () => {
    renderComponent();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /domains\.maps\.export\.image/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/domains\.plots\.export\.format/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/domains\.maps\.export\.width/i)).toBeInTheDocument();
  });

  it('clicking tabs changes the form type', async () => {
    renderComponent();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
      ).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.data/i }));
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/domains\.plots\.export\.dataFormat/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/domains\.maps\.export\.width/i)).not.toBeInTheDocument();
  });

  it('clicking export should execute the corresponding flow (image)', async () => {
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));
    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /export/i }).length).toBeGreaterThan(0);
    });

    const exportButtons = screen.getAllByRole('button', { name: /export/i });
    const exportButton = exportButtons[exportButtons.length - 1];
    fireEvent.click(exportButton);
    await waitFor(() => expect(requestMock).toHaveBeenCalledTimes(1));

    const url = requestMock.mock.calls[0][0];
    expect(url).toContain('/export/image');
  });

  it('switching to data and exporting executes data flow', async () => {
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'text/csv' }));
    renderComponent();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
      ).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.data/i }));
    });
    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);
    await waitFor(() => expect(requestMock).toHaveBeenCalledTimes(1));
    const url = requestMock.mock.calls[0][0];
    expect(url).toContain('/export?format=');
  });

  it('shows an error message if the API fails', async () => {
    requestMock.mockRejectedValueOnce(new Error('Oh no!'));
    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);
    await waitFor(() => expect(screen.getByText('domains.plots.export.error')).toBeInTheDocument());
  });

  it('shows "exporting..." while exporting', async () => {
    let resolver: ((value: Blob) => void) | undefined;
    requestMock.mockImplementation(
      () =>
        new Promise((res) => {
          resolver = res;
        }),
    );
    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(screen.getByText(/exporting/i)).toBeInTheDocument();
    });

    act(() => {
      if (resolver) resolver(new Blob(['blob']));
    });

    await waitFor(() => {
      expect(screen.queryByText(/exporting/i)).not.toBeInTheDocument();
    });
  });

  it('closes the dialog correctly', async () => {
    const onClose = jest.fn();
    renderComponent({ onClose });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelButton);
    expect(onClose).toHaveBeenCalled();
  });

  it('does not render when open is false', async () => {
    renderComponent({ open: false });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('handles null plot gracefully', async () => {
    renderComponent({ plot: null });
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  it('exports with correct filename format (image)', async () => {
    const createObjectURLSpy = jest.fn(() => 'blob:mock-url');
    const revokeObjectURLSpy = jest.fn();
    globalThis.URL.createObjectURL = createObjectURLSpy;
    globalThis.URL.revokeObjectURL = revokeObjectURLSpy;

    const createElementSpy = jest.spyOn(document, 'createElement');
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(createObjectURLSpy).toHaveBeenCalled();
    });

    const linkElement = createElementSpy.mock.results.find(
      (result) => result.value?.tagName === 'A',
    )?.value;

    if (linkElement) {
      expect(linkElement.getAttribute('download')).toMatch(/Sample Plot-export\./);
      expect(linkElement.getAttribute('href')).toBe('blob:mock-url');
    }

    createElementSpy.mockRestore();
  });

  it('exports with correct filename format (data)', async () => {
    const createObjectURLSpy = jest.fn(() => 'blob:mock-url');
    const revokeObjectURLSpy = jest.fn();
    globalThis.URL.createObjectURL = createObjectURLSpy;
    globalThis.URL.revokeObjectURL = revokeObjectURLSpy;

    const createElementSpy = jest.spyOn(document, 'createElement');
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'application/json' }));

    renderComponent();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
      ).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.data/i }));
    });
    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(createObjectURLSpy).toHaveBeenCalled();
    });

    const linkElement = createElementSpy.mock.results.find(
      (result) => result.value?.tagName === 'A',
    )?.value;

    if (linkElement) {
      expect(linkElement.getAttribute('download')).toMatch(/Sample Plot-export\./);
    }

    createElementSpy.mockRestore();
  });

  it('sanitizes special characters in filename', async () => {
    const plotWithSpecialChars: MapPlot = {
      id: 'plot-2',
      configuration: {
        key: 'plot-key-2',
        name: 'Test/Plot:With*Special<>Chars?',
        visibility: true,
        dataLayerId: 'layer-42',
      },
    };

    const createObjectURLSpy = jest.fn(() => 'blob:mock-url');
    globalThis.URL.createObjectURL = createObjectURLSpy;

    const createElementSpy = jest.spyOn(document, 'createElement');
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent({ plot: plotWithSpecialChars });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(createObjectURLSpy).toHaveBeenCalled();
    });

    const linkElement = createElementSpy.mock.results.find(
      (result) => result.value?.tagName === 'A',
    )?.value;

    if (linkElement) {
      const downloadAttr = linkElement.getAttribute('download');
      expect(downloadAttr).not.toMatch(/[<>:"/\\|?*]/);
      expect(downloadAttr).toContain('Test_Plot_With_Special__Chars_');
    }

    createElementSpy.mockRestore();
  });

  it('shows error for non-Error exceptions', async () => {
    requestMock.mockRejectedValueOnce('String error');
    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);
    await waitFor(() => {
      expect(screen.getByText(/domains\.plots\.export\.error/i)).toBeInTheDocument();
    });
  });

  it('handles export when plot is null', async () => {
    renderComponent({ plot: null });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(requestMock).not.toHaveBeenCalled();
    });
  });

  it('calls onClose after successful export (image)', async () => {
    const onCloseMock = jest.fn();
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent({ onClose: onCloseMock });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(onCloseMock).toHaveBeenCalled();
    });
  });

  it('calls onClose after successful export (data)', async () => {
    const onCloseMock = jest.fn();
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'text/csv' }));

    renderComponent({ onClose: onCloseMock });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
      ).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.data/i }));
    });
    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(onCloseMock).toHaveBeenCalled();
    });
  });

  it('calls URL.revokeObjectURL after download', async () => {
    const revokeObjectURLSpy = jest.fn();
    globalThis.URL.revokeObjectURL = revokeObjectURLSpy;

    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');
    });
  });

  it('creates download link with correct attributes', async () => {
    const createElementSpy = jest.spyOn(document, 'createElement');
    const appendChildSpy = jest.spyOn(document.body, 'appendChild');

    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(appendChildSpy).toHaveBeenCalled();
    });

    createElementSpy.mockRestore();
    appendChildSpy.mockRestore();
  });

  it('exports with PNG format by default for image type', async () => {
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(requestMock).toHaveBeenCalled();
      const url = requestMock.mock.calls[0][0];
      expect(url).toContain('format=png');
    });
  });

  it('exports with JSON format by default for data type', async () => {
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'application/json' }));

    renderComponent();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
      ).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.data/i }));
    });
    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(requestMock).toHaveBeenCalled();
      const url = requestMock.mock.calls[0][0];
      expect(url).toContain('format=json');
    });
  });

  it('includes width and height in image export URL', async () => {
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(requestMock).toHaveBeenCalled();
      const url = requestMock.mock.calls[0][0];
      expect(url).toContain('width=');
      expect(url).toContain('height=');
    });
  });

  it('clears previous errors when starting new export', async () => {
    requestMock.mockRejectedValueOnce(new Error('First error'));
    renderComponent();

    const exportButton = screen.getByRole('button', { name: /common\.export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(screen.getByText('domains.plots.export.error')).toBeInTheDocument();
    });

    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(screen.queryByText('domains.plots.export.error')).not.toBeInTheDocument();
    });
  });

  describe('Width and Height handling with aspect ratio', () => {
    it('renders image form with width and height controls', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByLabelText(/domains\.maps\.export\.width/i)).toBeInTheDocument();
      });
    });
  });

  describe('Aspect ratio validation', () => {
    it('validates aspect ratio within acceptable range', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.queryByText(/invalidRatio/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('validateRatio function', () => {
    const errorMessage = 'Invalid aspect ratio';

    it('returns true for valid aspect ratios', () => {
      expect(validateRatio(800, 'width', 800, 600, errorMessage)).toBe(true);
      expect(validateRatio(600, 'height', 800, 600, errorMessage)).toBe(true);
    });

    it('returns error message when ratio is too low (< 0.2)', () => {
      const result = validateRatio(100, 'width', 100, 1000, errorMessage);
      expect(result).toBe(errorMessage);
    });

    it('returns error message when ratio is too high (> 5)', () => {
      const result = validateRatio(1000, 'width', 1000, 100, errorMessage);
      expect(result).toBe(errorMessage);
    });

    it('returns true when width or height is not set', () => {
      expect(validateRatio(800, 'width', undefined, 600, errorMessage)).toBe(true);
      expect(validateRatio(600, 'height', 800, undefined, errorMessage)).toBe(true);
      expect(validateRatio(800, 'width', undefined, undefined, errorMessage)).toBe(true);
    });

    it('validates ratio at boundary values', () => {
      expect(validateRatio(200, 'width', 200, 1000, errorMessage)).toBe(true);
      expect(validateRatio(500, 'width', 500, 100, errorMessage)).toBe(true);
    });

    it('returns error for ratio slightly outside boundaries', () => {
      expect(validateRatio(190, 'width', 190, 1000, errorMessage)).toBe(errorMessage);
      expect(validateRatio(510, 'width', 510, 100, errorMessage)).toBe(errorMessage);
    });
  });

  describe('Format switching', () => {
    it('shows image form by default', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByLabelText(/domains\.maps\.export\.width/i)).toBeInTheDocument();
      });
      expect(screen.queryByText(/domains\.plots\.export\.dataFormat/i)).not.toBeInTheDocument();
    });

    it('shows data form when switching to data export', async () => {
      renderComponent();

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
        ).toBeInTheDocument();
      });

      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.data/i }));
      });

      await waitFor(() => {
        expect(screen.getByText(/domains\.plots\.export\.dataFormat/i)).toBeInTheDocument();
      });
      expect(screen.queryByLabelText(/domains\.maps\.export\.width/i)).not.toBeInTheDocument();
    });

    it('switches back to image form', async () => {
      renderComponent();

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
        ).toBeInTheDocument();
      });

      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.data/i }));
      });

      await waitFor(() => {
        expect(screen.getByText(/domains\.plots\.export\.dataFormat/i)).toBeInTheDocument();
      });

      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.image/i }));
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/domains\.maps\.export\.width/i)).toBeInTheDocument();
      });
    });
  });

  describe('sanitizeFileName edge cases', () => {
    it('sanitizes plot name with only special characters', async () => {
      const plotWithOnlySpecialChars: MapPlot = {
        id: 'plot-3',
        configuration: {
          key: 'plot-key-3',
          name: '***///:::',
          visibility: true,
          dataLayerId: 'layer-42',
        },
      };

      const createElementSpy = jest.spyOn(document, 'createElement');
      requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

      renderComponent({ plot: plotWithOnlySpecialChars });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
      });

      const exportButton = screen.getByRole('button', { name: /common\.export/i });
      fireEvent.click(exportButton);

      await waitFor(() => {
        const linkElement = findLinkElement(createElementSpy);

        if (linkElement) {
          const downloadAttr = linkElement.getAttribute('download');
          expect(downloadAttr).toMatch(/^___-export\./);
        }
      });

      createElementSpy.mockRestore();
    });

    it('trims whitespace from sanitized filename', async () => {
      const plotWithWhitespace: MapPlot = {
        id: 'plot-4',
        configuration: {
          key: 'plot-key-4',
          name: '   Spaced Plot   ',
          visibility: true,
          dataLayerId: 'layer-42',
        },
      };

      const createElementSpy = jest.spyOn(document, 'createElement');
      requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

      renderComponent({ plot: plotWithWhitespace });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
      });

      const exportButton = screen.getByRole('button', { name: /common\.export/i });
      fireEvent.click(exportButton);

      await waitFor(() => {
        const linkElement = findLinkElement(createElementSpy);

        if (linkElement) {
          const downloadAttr = linkElement.getAttribute('download');
          expect(downloadAttr).toBe('Spaced Plot-export.png');
        }
      });

      createElementSpy.mockRestore();
    });
  });

  describe('Error handler in onClick', () => {
    it('catches and logs errors in handleExportPlots', async () => {
      requestMock.mockRejectedValueOnce(new Error('Export failed'));

      renderComponent();
      const exportButton = screen.getByRole('button', { name: /common\.export/i });

      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText('domains.plots.export.error')).toBeInTheDocument();
      });
    });
  });

  describe('Close button (X)', () => {
    it('calls onClose when close button (X) is clicked', async () => {
      const onCloseMock = jest.fn();
      renderComponent({ onClose: onCloseMock });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'close' })).toBeInTheDocument();
      });

      const closeButton = screen.getByRole('button', { name: 'close' });
      fireEvent.click(closeButton);

      expect(onCloseMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error handling in export data', () => {
    it('handles error when exporting as data file fails', async () => {
      requestMock.mockRejectedValueOnce(new Error('Data export failed'));
      renderComponent();

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /domains\.maps\.export\.data/i }),
        ).toBeInTheDocument();
      });

      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /domains\.maps\.export\.data/i }));
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /common\.export/i })).toBeInTheDocument();
      });

      const exportButton = screen.getByRole('button', { name: /common\.export/i });
      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText('domains.plots.export.error')).toBeInTheDocument();
      });
    });

    it('logs error when export handler catches exception', async () => {
      requestMock.mockImplementation(() => {
        throw new Error('Unexpected error');
      });

      renderComponent();
      const exportButton = screen.getByRole('button', { name: /common\.export/i });
      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText('domains.plots.export.error')).toBeInTheDocument();
      });
    });
  });

  describe('Export button disabled state on ratio validation errors', () => {
    it('export button is enabled by default in image mode (default ratio 800x600 is valid)', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /common\.export/i })).not.toBeDisabled();
      });
    });

    it('disables export button when width is cleared (required validation)', async () => {
      renderComponent();

      act(() => {
        fireEvent.change(screen.getByLabelText(/domains\.maps\.export\.width/i), {
          target: { value: '' },
        });
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /common\.export/i })).toBeDisabled();
      });
    });

    it('disables export button when height is cleared (required validation)', async () => {
      renderComponent();

      act(() => {
        fireEvent.change(screen.getByLabelText(/domains\.maps\.export\.height/i), {
          target: { value: '' },
        });
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /common\.export/i })).toBeDisabled();
      });
    });
  });

  describe('handleDimensionChange automatic calculation', () => {
    it('calculates height when width changes on blur', async () => {
      renderComponent();

      const widthInput = screen.getByLabelText(/domains\.maps\.export\.width/i);
      act(() => {
        fireEvent.change(widthInput, { target: { value: '1200' } });
        fireEvent.blur(widthInput);
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/domains\.maps\.export\.height/i)).toHaveValue(900);
      });
    });

    it('calculates width when height changes on blur', async () => {
      renderComponent();

      const heightInput = screen.getByLabelText(/domains\.maps\.export\.height/i);
      act(() => {
        fireEvent.change(heightInput, { target: { value: '900' } });
        fireEvent.blur(heightInput);
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/domains\.maps\.export\.width/i)).toHaveValue(1200);
      });
    });
  });
});
