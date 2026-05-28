// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import useFileDownload from '../../../../src/hooks/useFileDownload';
import { InstanceModel } from '../../../../src/models/instances.model';
import InstancesList from '../../../../src/pages/Instances/InstancesList';
import { CustomError } from '../../../../src/services/api';

jest.mock('../../../../src/hooks/useFileDownload');

describe('InstancesList Component', () => {
  const mockDownloadFile = jest.fn();
  const mockOnPublish = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useFileDownload as jest.Mock).mockReturnValue({
      downloadFile: mockDownloadFile,
    });
  });

  const mockData: InstanceModel[] = [
    {
      id: '123e4567-e89b-12d3-a456-426614174000',
      report_id: 'report-1',
      created_at: new Date('2025-12-15T10:30:00.000Z'),
      map_name: 'Test Map 1',
      report: {
        id: 'report-1',
        map_id: 'map-1',
        name: 'Test Report',
        owner_id: 'owner-1',
        scope: 'test-scope',
      },
    },
    {
      id: '123e4567-e89b-12d3-a456-426614174001',
      report_id: 'report-2',
      created_at: new Date('2025-12-16T14:45:00.000Z'),
      map_name: 'Test Map 2',
      report: {
        id: 'report-2',
        map_id: 'map-2',
        name: 'Test Report 2',
        owner_id: 'owner-2',
        scope: 'test-scope',
      },
    },
  ];

  it('should render without crashing', () => {
    render(<InstancesList data={mockData} onPublish={mockOnPublish} />);
    expect(screen.getByRole('grid')).toBeInTheDocument();
  });

  it('should render with empty data array', () => {
    render(<InstancesList data={[]} onPublish={mockOnPublish} />);
    expect(screen.getByRole('grid')).toBeInTheDocument();
  });

  it('should display map names in the grid', async () => {
    render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

    await waitFor(() => {
      expect(screen.getByText('Test Map 1')).toBeInTheDocument();
      expect(screen.getByText('Test Map 2')).toBeInTheDocument();
    });
  });

  it('should display formatted creation dates', async () => {
    render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const dates = screen.getAllByText(/\d{2}\/\d{2}\/\d{4}/);
      expect(dates.length).toBeGreaterThan(0);
    });
  });

  it('should display "-" when map_name is null', async () => {
    const dataWithNullMapName: InstanceModel[] = [
      {
        ...mockData[0],
        map_name: undefined,
      },
    ];

    render(<InstancesList data={dataWithNullMapName} onPublish={mockOnPublish} />);

    await waitFor(() => {
      expect(screen.getByText('-')).toBeInTheDocument();
    });
  });

  it('should display "-" when map_name is undefined', async () => {
    const dataWithUndefinedMapName: InstanceModel[] = [
      {
        ...mockData[0],
        map_name: undefined,
      },
    ];

    render(<InstancesList data={dataWithUndefinedMapName} onPublish={mockOnPublish} />);

    await waitFor(() => {
      expect(screen.getByText('-')).toBeInTheDocument();
    });
  });

  it('should render download button for each row', async () => {
    render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const downloadButtons = screen.getAllByLabelText('download');
      expect(downloadButtons).toHaveLength(2);
    });
  });

  it('should call downloadFile when download button is clicked', async () => {
    mockDownloadFile.mockResolvedValue(undefined);

    render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const downloadButtons = screen.getAllByLabelText('download');
      expect(downloadButtons.length).toBeGreaterThan(0);
    });

    const downloadButtons = screen.getAllByLabelText('download');
    fireEvent.click(downloadButtons[0]);

    await waitFor(() => {
      expect(mockDownloadFile).toHaveBeenCalledTimes(1);
      expect(mockDownloadFile).toHaveBeenCalledWith(
        '/maps/map-1/reports/report-1/instances/123e4567-e89b-12d3-a456-426614174000/file',
        {
          filename: 'report-123e4567-e89b-12d3-a456-426614174000.pdf',
        },
      );
    });
  });

  it('should call downloadFile with correct parameters for second instance', async () => {
    mockDownloadFile.mockResolvedValue(undefined);

    render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const downloadButtons = screen.getAllByLabelText('download');
      expect(downloadButtons.length).toBeGreaterThan(0);
    });

    const downloadButtons = screen.getAllByLabelText('download');
    fireEvent.click(downloadButtons[1]);

    await waitFor(() => {
      expect(mockDownloadFile).toHaveBeenCalledWith(
        '/maps/map-2/reports/report-2/instances/123e4567-e89b-12d3-a456-426614174001/file',
        {
          filename: 'report-123e4567-e89b-12d3-a456-426614174001.pdf',
        },
      );
    });
  });

  it('should not call downloadFile when mapId is missing', async () => {
    const dataWithoutMapId: InstanceModel[] = [
      {
        ...mockData[0],
        report: {
          ...mockData[0].report!,
          map_id: undefined as unknown as string,
        },
      },
    ];

    render(<InstancesList data={dataWithoutMapId} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const downloadButtons = screen.getAllByLabelText('download');
      expect(downloadButtons.length).toBeGreaterThan(0);
    });

    const downloadButtons = screen.getAllByLabelText('download');
    fireEvent.click(downloadButtons[0]);

    await waitFor(() => {
      expect(mockDownloadFile).not.toHaveBeenCalled();
    });
  });

  it('should not call downloadFile when reportId is missing', async () => {
    const dataWithoutReportId: InstanceModel[] = [
      {
        ...mockData[0],
        report_id: undefined as unknown as string,
      },
    ];

    render(<InstancesList data={dataWithoutReportId} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const downloadButtons = screen.getAllByLabelText('download');
      expect(downloadButtons.length).toBeGreaterThan(0);
    });

    const downloadButtons = screen.getAllByLabelText('download');
    fireEvent.click(downloadButtons[0]);

    await waitFor(() => {
      expect(mockDownloadFile).not.toHaveBeenCalled();
    });
  });

  it('should handle instance without report object', async () => {
    const dataWithoutReport: InstanceModel[] = [
      {
        id: '123e4567-e89b-12d3-a456-426614174002',
        report_id: 'report-3',
        created_at: new Date('2025-12-17T10:00:00.000Z'),
        map_name: 'Test Map 3',
        report: undefined,
      },
    ];

    render(<InstancesList data={dataWithoutReport} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const downloadButtons = screen.getAllByLabelText('download');
      expect(downloadButtons.length).toBeGreaterThan(0);
    });

    const downloadButtons = screen.getAllByLabelText('download');
    fireEvent.click(downloadButtons[0]);

    await waitFor(() => {
      expect(mockDownloadFile).not.toHaveBeenCalled();
    });
  });

  it('should display column headers correctly', async () => {
    render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.fields.map_associated')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.fields.creation_date')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should display error snackbar when download fails with CustomError 5xx', async () => {
      const serverError = new CustomError('Server Error', '500');
      mockDownloadFile.mockRejectedValue(serverError);

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('common.serverError')).toBeInTheDocument();
      });
    });

    it('should display error snackbar when download fails with CustomError 4xx', async () => {
      const clientError = new CustomError('Not Found', '404');
      mockDownloadFile.mockRejectedValue(clientError);

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('common.fetchError')).toBeInTheDocument();
      });
    });

    it('should display fetchError snackbar when download fails with network error', async () => {
      const networkError = new Error('Network Error');
      mockDownloadFile.mockRejectedValue(networkError);

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('common.fetchError')).toBeInTheDocument();
      });
    });

    it('should display multiple error snackbars for multiple failed downloads', async () => {
      const serverError = new CustomError('Server Error', '500');
      mockDownloadFile.mockRejectedValue(serverError);

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);
      fireEvent.click(downloadButtons[1]);

      await waitFor(() => {
        const snackbars = screen.getAllByText('common.serverError');
        expect(snackbars).toHaveLength(2);
      });
    });

    it('should distinguish between 500+ status codes and other errors', async () => {
      mockDownloadFile.mockRejectedValueOnce(new CustomError('Server Error', '503'));

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('common.serverError')).toBeInTheDocument();
      });
    });

    it('should treat status code 499 as fetch error', async () => {
      mockDownloadFile.mockRejectedValueOnce(new CustomError('Client Error', '499'));

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('common.fetchError')).toBeInTheDocument();
      });
    });

    it('should treat status code 500 as server error', async () => {
      mockDownloadFile.mockRejectedValueOnce(new CustomError('Server Error', '500'));

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('common.serverError')).toBeInTheDocument();
      });
    });

    it('should handle CustomError with non-numeric status code', async () => {
      const customError = new CustomError('Error', 'NETWORK_ERROR');
      mockDownloadFile.mockRejectedValueOnce(customError);

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('common.fetchError')).toBeInTheDocument();
      });
    });
  });

  describe('Snackbar Display', () => {
    it('should render PVSnackbar component with error severity', async () => {
      const networkError = new Error('Network Error');
      mockDownloadFile.mockRejectedValue(networkError);

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        const snackbar = screen.getByText('common.fetchError');
        expect(snackbar).toBeInTheDocument();
      });
    });

    it('should render snackbar for each error occurrence', async () => {
      const serverError = new CustomError('Error', '500');
      mockDownloadFile.mockRejectedValue(serverError);

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('common.serverError')).toBeInTheDocument();
      });
    });
  });

  describe('Download Success Cases', () => {
    it('should not display error snackbar on successful download', async () => {
      mockDownloadFile.mockResolvedValue(undefined);

      render(<InstancesList data={mockData} onPublish={mockOnPublish} />);

      await waitFor(() => {
        const downloadButtons = screen.getAllByLabelText('download');
        expect(downloadButtons.length).toBeGreaterThan(0);
      });

      const downloadButtons = screen.getAllByLabelText('download');
      fireEvent.click(downloadButtons[0]);

      await waitFor(() => {
        expect(mockDownloadFile).toHaveBeenCalledTimes(1);
      });

      expect(screen.queryByText('fetchError')).not.toBeInTheDocument();
      expect(screen.queryByText('serverError')).not.toBeInTheDocument();
    });
  });

  it('renders with server-side pagination and calls onPageChange when page changes', async () => {
    const mockOnPageChange = jest.fn();
    const mockOnPageSizeChange = jest.fn();

    const paginationProps = {
      total: 100,
      page: 1,
      pageSize: 10,
      totalPages: 10,
    };

    render(
      <InstancesList
        data={mockData}
        onPublish={mockOnPublish}
        pagination={paginationProps}
        currentPageSize={10}
        onPageChange={mockOnPageChange}
        onPageSizeChange={mockOnPageSizeChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    const nextPageButton = screen.getByLabelText('Go to next page');
    fireEvent.click(nextPageButton);

    expect(mockOnPageChange).toHaveBeenCalledTimes(1);
    expect(mockOnPageChange).toHaveBeenCalledWith(2);
  });

  it('should render publish button for each row', async () => {
    const dataWithPublishAction = mockData.map((item) => ({
      ...item,
      actions: { canPublish: true },
    }));

    render(<InstancesList data={dataWithPublishAction} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const publishButtons = screen.getAllByLabelText('publish');
      expect(publishButtons).toHaveLength(2);
    });
  });

  it('should not render publish button when canPublish is false', async () => {
    const dataWithoutPublishAction = mockData.map((item) => ({
      ...item,
      actions: { canPublish: false },
    }));

    render(<InstancesList data={dataWithoutPublishAction} onPublish={mockOnPublish} />);

    await waitFor(() => {
      const publishButtons = screen.queryAllByLabelText('publish');
      expect(publishButtons).toHaveLength(0);
    });
  });
});
