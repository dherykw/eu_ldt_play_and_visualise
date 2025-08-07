import Plot from 'react-plotly.js';
import getBarDiagramData from './plots.utils';

export default function PlotPreview() {
  const plotData = [
    { Mes: 'Ene', 2024: 5, 2025: 8 },
    { Mes: 'Feb', 2024: 10, 2025: 6 },
    { Mes: 'Mar', 2024: 7, 2025: 12 },
    { Mes: 'April', 2024: 11, 2025: 15 },
  ];

  const configuration = {
    title: 'Distribución de Ventas por Mes',
    categories: 'Mes',
    values: '[2024, 2025]',
  };

  const expectedResponse = [
    {
      type: 'pie',
      labels: ['Tokio', 'Murcia'],
      values: [153, 167],
      marker: {
        colors: ['red', 'blue', 'green'],
      },
    },
  ];

  // const configuration = {
  //   title: 'Plot Men/Women Average per City',
  //   values: '["Men", "Women"]',
  //   legend: 'City',
  // };

  // const plotData = [
  //   { City: 'Tokio', Men: 153, Women: 185, Total: 338 },
  //   { City: 'Murcia', Men: 167, Women: 161, Total: 328 },
  // ];

  const { title, data } = getBarDiagramData(configuration, plotData);

  return (
    <Plot
      data={data}
      layout={{
        width: 400,
        height: 400,
        barmode: 'group',
        title: {
          text: title,
        },
      }}
    />
  );
}
