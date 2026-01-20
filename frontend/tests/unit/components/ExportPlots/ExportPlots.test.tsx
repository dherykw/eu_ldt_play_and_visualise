// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ExportPlots from '../../../../src/components/ExportPlots/ExportPlots';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { MapPlot } from '../../../../src/models/maps.model';
import { IApiService } from '../../../../src/services/api';

type ExportPlotsProps = {
  open: boolean;
  onClose: () => void;
  plot: MapPlot | null;
};

// eslint-disable-next-line react/display-name, react/function-component-definition
jest.mock('../../../../src/components/ExportPlots/ExportImageForm', () => () => (
  <div data-testid="image-form">IMAGE_FORM</div>
));
// eslint-disable-next-line react/display-name, react/function-component-definition
jest.mock('../../../../src/components/ExportPlots/ExportDataForm', () => () => (
  <div data-testid="data-form">DATA_FORM</div>
));

// Mock for ExportTypeTaps
function MockExportTypeTaps({
  value,
  onChange,
}: {
  readonly value: boolean;
  readonly onChange: (val: boolean) => void;
}) {
  return (
    <button type="button" data-testid="type-tabs" onClick={() => onChange(!value)}>
      {value ? 'IMAGE' : 'DATA'}
    </button>
  );
}

jest.mock('../../../../src/components/ExportPlots/ExportTypeTaps', () => MockExportTypeTaps);

const mockPlot: MapPlot = {
  id: 'plot-1',
  configuration: {
    key: 'plot-key-1',
    name: 'Sample Plot',
    visibility: true,
    dataLayerId: 'layer-42',
  },
};

// Mock ApiService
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
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    requestMock.mockReset();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    globalThis.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
    globalThis.URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    jest.restoreAllMocks();
  });

  it('shows the default export type (image)', () => {
    renderComponent();
    expect(screen.getByTestId('type-tabs')).toHaveTextContent('IMAGE');
    expect(screen.getByTestId('image-form')).toBeInTheDocument();
    expect(screen.queryByTestId('data-form')).not.toBeInTheDocument();
  });

  it('clicking tabs changes the form type', () => {
    renderComponent();
    fireEvent.click(screen.getByTestId('type-tabs'));
    expect(screen.getByTestId('type-tabs')).toHaveTextContent('DATA');
    expect(screen.getByTestId('data-form')).toBeInTheDocument();
    expect(screen.queryByTestId('image-form')).not.toBeInTheDocument();
  });

  it('clicking export should execute the corresponding flow (image)', async () => {
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));
    renderComponent();

    const exportButton = screen.getByRole('button', { name: /export/i });
    fireEvent.click(exportButton);
    await waitFor(() => expect(requestMock).toHaveBeenCalledTimes(1));

    const url = requestMock.mock.calls[0][0];
    expect(url).toContain('/export/image');
  });

  it('switching to data and exporting executes data flow', async () => {
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'text/csv' }));
    renderComponent();

    fireEvent.click(screen.getByTestId('type-tabs'));
    const exportButton = screen.getByRole('button', { name: /export/i });
    fireEvent.click(exportButton);
    await waitFor(() => expect(requestMock).toHaveBeenCalledTimes(1));
    const url = requestMock.mock.calls[0][0];
    expect(url).toContain('/export?format=');
  });

  it('shows an error message if the API fails', async () => {
    requestMock.mockRejectedValueOnce(new Error('Oh no!'));
    renderComponent();

    const exportButton = screen.getByRole('button', { name: /export/i });
    fireEvent.click(exportButton);
    await waitFor(() => expect(screen.getByText('domains.plots.export.error')).toBeInTheDocument());
  });

  it('shows "exporting..." while exporting', async () => {
    let resolver: ((value: Blob) => void) | undefined;
    requestMock.mockImplementation(
      () =>
        // eslint-disable-next-line implicit-arrow-linebreak
        new Promise((res) => {
          resolver = res;
        }),
    );
    renderComponent();

    const exportButton = screen.getByRole('button', { name: /export/i });
    fireEvent.click(exportButton);
    expect(screen.getByText(/exporting/i)).toBeInTheDocument();
    if (resolver) resolver(new Blob(['blob']));
  });

  it('closes the dialog correctly', () => {
    const onClose = jest.fn();
    renderComponent({ onClose });
    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelButton);
    expect(onClose).toHaveBeenCalled();
  });

  it('does not render when open is false', () => {
    renderComponent({ open: false });
    expect(screen.queryByTestId('plot-export-form')).not.toBeInTheDocument();
  });

  it('handles null plot gracefully', () => {
    renderComponent({ plot: null });
    expect(screen.getByTestId('plot-export-form')).toBeInTheDocument();
  });

  it('exports with correct filename format (image)', async () => {
    const createObjectURLSpy = jest.fn(() => 'blob:mock-url');
    const revokeObjectURLSpy = jest.fn();
    globalThis.URL.createObjectURL = createObjectURLSpy;
    globalThis.URL.revokeObjectURL = revokeObjectURLSpy;

    const createElementSpy = jest.spyOn(document, 'createElement');
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent();
    const exportButton = screen.getByRole('button', { name: /export/i });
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
    fireEvent.click(screen.getByTestId('type-tabs'));
    const exportButton = screen.getByRole('button', { name: /export/i });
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
    const exportButton = screen.getByRole('button', { name: /export/i });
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

    const exportButton = screen.getByRole('button', { name: /export/i });
    fireEvent.click(exportButton);
    await waitFor(() => {
      expect(screen.getByText(/domains\.plots\.export\.error/i)).toBeInTheDocument();
    });
  });

  it('handles export when plot is null', async () => {
    renderComponent({ plot: null });

    const exportButton = screen.getByRole('button', { name: /export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(requestMock).not.toHaveBeenCalled();
    });
  });

  it('calls onClose after successful export (image)', async () => {
    const onCloseMock = jest.fn();
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'image/png' }));

    renderComponent({ onClose: onCloseMock });
    const exportButton = screen.getByRole('button', { name: /export/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(onCloseMock).toHaveBeenCalled();
    });
  });

  it('calls onClose after successful export (data)', async () => {
    const onCloseMock = jest.fn();
    requestMock.mockResolvedValueOnce(new Blob(['blob'], { type: 'text/csv' }));

    renderComponent({ onClose: onCloseMock });
    fireEvent.click(screen.getByTestId('type-tabs'));
    const exportButton = screen.getByRole('button', { name: /export/i });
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
    const exportButton = screen.getByRole('button', { name: /export/i });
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
    const exportButton = screen.getByRole('button', { name: /export/i });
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
    const exportButton = screen.getByRole('button', { name: /export/i });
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
    fireEvent.click(screen.getByTestId('type-tabs'));
    const exportButton = screen.getByRole('button', { name: /export/i });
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
    const exportButton = screen.getByRole('button', { name: /export/i });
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

    const exportButton = screen.getByRole('button', { name: /export/i });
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
    it('renders image form with width and height controls', () => {
      renderComponent();
      expect(screen.getByTestId('image-form')).toBeInTheDocument();
    });
  });

  describe('Aspect ratio validation', () => {
    it('validates aspect ratio within acceptable range', () => {
      renderComponent();
      expect(screen.queryByText(/invalidRatio/i)).not.toBeInTheDocument();
    });
  });

  describe('Format switching', () => {
    it('shows image form by default', () => {
      renderComponent();
      expect(screen.getByTestId('image-form')).toBeInTheDocument();
      expect(screen.queryByTestId('data-form')).not.toBeInTheDocument();
    });

    it('shows data form when switching to data export', () => {
      renderComponent();
      fireEvent.click(screen.getByTestId('type-tabs'));
      expect(screen.getByTestId('data-form')).toBeInTheDocument();
      expect(screen.queryByTestId('image-form')).not.toBeInTheDocument();
    });

    it('switches back to image form', () => {
      renderComponent();
      fireEvent.click(screen.getByTestId('type-tabs'));
      expect(screen.getByTestId('data-form')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('type-tabs'));
      expect(screen.getByTestId('image-form')).toBeInTheDocument();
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
      const exportButton = screen.getByRole('button', { name: /export/i });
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
      const exportButton = screen.getByRole('button', { name: /export/i });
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
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      requestMock.mockRejectedValueOnce(new Error('Export failed'));

      renderComponent();
      const exportButton = screen.getByRole('button', { name: /export/i });

      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith('Error exporting plot as image:', expect.any(Error));
      });

      errorSpy.mockRestore();
    });
  });

  describe('Close button (X)', () => {
    it('calls onClose when close button (X) is clicked', () => {
      const onCloseMock = jest.fn();
      renderComponent({ onClose: onCloseMock });

      const closeButton = screen.getByRole('button', { name: 'close' });
      fireEvent.click(closeButton);

      expect(onCloseMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error handling in export data', () => {
    it('handles error when exporting as data file fails', async () => {
      requestMock.mockRejectedValueOnce(new Error('Data export failed'));
      renderComponent();

      fireEvent.click(screen.getByTestId('type-tabs'));

      const exportButton = screen.getByRole('button', { name: /export/i });
      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText('domains.plots.export.error')).toBeInTheDocument();
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          'Error exporting plot as data file:',
          expect.any(Error),
        );
      });
    });

    it('logs error when export handler catches exception', async () => {
      requestMock.mockImplementation(() => {
        throw new Error('Unexpected error');
      });

      renderComponent();
      const exportButton = screen.getByRole('button', { name: /export/i });
      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalled();
      });
    });
  });
});
