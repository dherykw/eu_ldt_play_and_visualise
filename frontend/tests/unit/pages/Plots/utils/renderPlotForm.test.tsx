import { render, screen } from '@testing-library/react';
import React from 'react';
import { useForm } from 'react-hook-form';
import { PlotsFormData } from '../../../../../src/models/plots.model';
import BarDiagramForm from '../../../../../src/pages/Plots/utils/barDiagram/BarDiagramForm';
import HistogramForm from '../../../../../src/pages/Plots/utils/histogram/HistogramForm';
import PieDiagramForm from '../../../../../src/pages/Plots/utils/pieChart/PieDiagramForm';
import renderPlotForm from '../../../../../src/pages/Plots/utils/renderPlotForm';
import ScatterDiagramForm from '../../../../../src/pages/Plots/utils/scatterPlot/ScatterDiagramForm';
import { PlotType } from '../../../../../src/pages/Plots/utils/shared';
import TimeSeriesDiagramForm from '../../../../../src/pages/Plots/utils/timeSeries/TimesSeriesDiagramForm';

// Mock all form components
jest.mock('../../../../../src/pages/Plots/utils/barDiagram/BarDiagramForm');
jest.mock('../../../../../src/pages/Plots/utils/histogram/HistogramForm');
jest.mock('../../../../../src/pages/Plots/utils/pieChart/PieDiagramForm');
jest.mock('../../../../../src/pages/Plots/utils/scatterPlot/ScatterDiagramForm');
jest.mock('../../../../../src/pages/Plots/utils/timeSeries/TimesSeriesDiagramForm');

const mockedBarDiagramForm = BarDiagramForm as jest.MockedFunction<typeof BarDiagramForm>;
const mockedHistogramForm = HistogramForm as jest.MockedFunction<typeof HistogramForm>;
const mockedPieDiagramForm = PieDiagramForm as jest.MockedFunction<typeof PieDiagramForm>;
const mockedScatterDiagramForm = ScatterDiagramForm as jest.MockedFunction<
  typeof ScatterDiagramForm
>;
const mockedTimeSeriesDiagramForm = TimeSeriesDiagramForm as jest.MockedFunction<
  typeof TimeSeriesDiagramForm
>;

// Setup mock implementations
mockedBarDiagramForm.mockImplementation(() => (
  <div data-testid="bar-diagram-form">Bar Diagram Form</div>
));
mockedHistogramForm.mockImplementation(() => (
  <div data-testid="histogram-form">Histogram Form</div>
));
mockedPieDiagramForm.mockImplementation(() => (
  <div data-testid="pie-diagram-form">Pie Diagram Form</div>
));
mockedScatterDiagramForm.mockImplementation(() => (
  <div data-testid="scatter-diagram-form">Scatter Diagram Form</div>
));
mockedTimeSeriesDiagramForm.mockImplementation(() => (
  <div data-testid="time-series-form">Time Series Form</div>
));

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<PlotsFormData>>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm<PlotsFormData>();
  return <>{children(methods)}</>;
}

describe('renderPlotForm', () => {
  const mockT = jest.fn((key: string) => key);
  const mockProperties = ['property1', 'property2', 'property3'];

  beforeEach(() => {
    mockedBarDiagramForm.mockClear();
    mockedHistogramForm.mockClear();
    mockedPieDiagramForm.mockClear();
    mockedScatterDiagramForm.mockClear();
    mockedTimeSeriesDiagramForm.mockClear();
    mockT.mockClear();
  });

  describe('Plot type selection', () => {
    it('renders BarDiagramForm when BAR_DIAGRAM is selected', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.BAR_DIAGRAM, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('bar-diagram-form')).toBeInTheDocument();
      expect(screen.getByText('Bar Diagram Form')).toBeInTheDocument();
    });

    it('renders HistogramForm when HISTOGRAM is selected', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.HISTOGRAM, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('histogram-form')).toBeInTheDocument();
      expect(screen.getByText('Histogram Form')).toBeInTheDocument();
    });

    it('renders PieDiagramForm when PIE_CHART is selected', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.PIE_CHART, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pie-diagram-form')).toBeInTheDocument();
      expect(screen.getByText('Pie Diagram Form')).toBeInTheDocument();
    });

    it('renders ScatterDiagramForm when SCATTERPLOT is selected', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.SCATTERPLOT, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('scatter-diagram-form')).toBeInTheDocument();
      expect(screen.getByText('Scatter Diagram Form')).toBeInTheDocument();
    });

    it('renders TimeSeriesDiagramForm when TIME_SERIES_PLOT is selected', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.TIME_SERIES_PLOT, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('time-series-form')).toBeInTheDocument();
      expect(screen.getByText('Time Series Form')).toBeInTheDocument();
    });

    it('renders default message when no plot type is selected', () => {
      render(
        <TestWrapper>
          {({ control }) => <>{renderPlotForm('', control, mockT, mockProperties)}</>}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('common.select_plot_type');
      expect(screen.getByText('common.select_plot_type')).toBeInTheDocument();
    });

    it('renders default message when unknown plot type is selected', () => {
      render(
        <TestWrapper>
          {({ control }) => <>{renderPlotForm('UNKNOWN_TYPE', control, mockT, mockProperties)}</>}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('common.select_plot_type');
      expect(screen.getByText('common.select_plot_type')).toBeInTheDocument();
    });
  });

  describe('Props passing', () => {
    it('passes correct props to BarDiagramForm', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.BAR_DIAGRAM, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(mockedBarDiagramForm.mock.calls[0][0]).toMatchObject({
        t: mockT,
        properties: mockProperties,
      });
    });

    it('passes correct props to HistogramForm', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.HISTOGRAM, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(mockedHistogramForm.mock.calls[0][0]).toMatchObject({
        t: mockT,
        properties: mockProperties,
      });
    });

    it('passes correct props to PieDiagramForm', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.PIE_CHART, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(mockedPieDiagramForm.mock.calls[0][0]).toMatchObject({
        t: mockT,
        properties: mockProperties,
      });
    });

    it('passes correct props to ScatterDiagramForm', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.SCATTERPLOT, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(mockedScatterDiagramForm.mock.calls[0][0]).toMatchObject({
        t: mockT,
        properties: mockProperties,
      });
    });

    it('passes correct props to TimeSeriesDiagramForm', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(PlotType.TIME_SERIES_PLOT, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(mockedTimeSeriesDiagramForm.mock.calls[0][0]).toMatchObject({
        t: mockT,
        properties: mockProperties,
      });
    });
  });

  describe('Edge cases', () => {
    it('handles empty properties array', () => {
      render(
        <TestWrapper>
          {({ control }) => <>{renderPlotForm(PlotType.BAR_DIAGRAM, control, mockT, [])}</>}
        </TestWrapper>,
      );

      expect(mockedBarDiagramForm.mock.calls[0][0]).toMatchObject({
        properties: [],
      });
    });

    it('handles null plot type gracefully', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(null as unknown as string, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(screen.getByText('common.select_plot_type')).toBeInTheDocument();
    });

    it('handles undefined plot type gracefully', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <>{renderPlotForm(undefined as unknown as string, control, mockT, mockProperties)}</>
          )}
        </TestWrapper>,
      );

      expect(screen.getByText('common.select_plot_type')).toBeInTheDocument();
    });
  });

  describe('Default case rendering', () => {
    it('renders Box with correct styling in default case', () => {
      const { container } = render(
        <TestWrapper>
          {({ control }) => <>{renderPlotForm('', control, mockT, mockProperties)}</>}
        </TestWrapper>,
      );

      const box = container.querySelector('.MuiBox-root');
      expect(box).toBeInTheDocument();
    });

    it('renders Typography with correct variant in default case', () => {
      render(
        <TestWrapper>
          {({ control }) => <>{renderPlotForm('', control, mockT, mockProperties)}</>}
        </TestWrapper>,
      );

      const typography = screen.getByText('common.select_plot_type');
      expect(typography.tagName).toBe('P');
    });
  });
});
