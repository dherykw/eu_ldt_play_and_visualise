// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */

interface ColorConfig {
  type: 'FIX' | 'NUM' | 'CAT';
  default: string;
  maxColor?: string;
  propField?: string;
  minValue?: string;
  maxValue?: string;
  catColors?: Record<string, string>;
}

function parseColorConfig(colorString: string): ColorConfig {
  try {
    const parsed = JSON.parse(colorString);
    return parsed as ColorConfig;
  } catch {
    return {
      type: 'FIX',
      default: '#000000',
    };
  }
}

function getGradientId(label: string): string {
  return label.toLowerCase().replace(/\s+/g, '_');
}

function getGradientColors(colorConfig: ColorConfig): string[] | null {
  if (colorConfig.type === 'NUM' && colorConfig.maxColor) {
    return [colorConfig.default, colorConfig.maxColor];
  }

  if (colorConfig.catColors && Object.keys(colorConfig.catColors).length >= 1) {
    const defaultColor =
      colorConfig.catColors['default'] ?? colorConfig.default;
    const otherColors = Object.keys(colorConfig.catColors)
      .filter((k) => k !== 'default')
      .map((k) => colorConfig.catColors![k]);

    if (otherColors.length === 0) return null;
    if (otherColors.length === 1) return [defaultColor, otherColors[0]];
    return [otherColors[0], defaultColor, otherColors[1]];
  }

  return null;
}

function createGradientDef(gradientId: string, colors: string[]): string {
  const stops = colors
    .map((color, index) => {
      const offset =
        colors.length === 1 ? 0 : (index / (colors.length - 1)) * 100;
      return `<stop offset="${offset}%" stop-color="${color}"/>`;
    })
    .join('\n');

  return `<linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="100%">
${stops}
</linearGradient>`;
}

function buildGradientDefs(
  columns: { label: string; color: string }[][]
): string {
  const gradients: string[] = [];

  for (const column of columns) {
    for (const item of column) {
      const colorConfig = parseColorConfig(item.color);
      const colors = getGradientColors(colorConfig);
      if (colors) {
        const gradientId = getGradientId(item.label);
        gradients.push(createGradientDef(gradientId, colors));
      }
    }
  }

  const defsContent = `
    <defs>
      ${gradients.join('\n')}
    </defs>`;

  const result = gradients.length === 0 ? '' : defsContent;

  return result;
}

function resolveFillColor(colorString: string, label: string): string {
  const colorConfig = parseColorConfig(colorString);
  const colors = getGradientColors(colorConfig);
  if (colors) {
    return `url(#${getGradientId(label)})`;
  }

  return colorConfig.default;
}

export function getLegendSVG(
  columns: { label: string; color: string }[][],
  dimensions: { width: number; height: number },
  config: {
    itemHeight: number;
    padding: number;
    boxSize: number;
    textLeftMargin: number;
    columnGap: number;
    charWidthMultiplier: number;
  }
): string {
  const {
    itemHeight,
    padding,
    boxSize,
    textLeftMargin,
    columnGap,
    charWidthMultiplier,
  } = config;
  const { width: finalWidth, height: finalHeight } = dimensions;

  const defs = buildGradientDefs(columns);

  let svgContent = '';
  let currentXOffset = padding;

  columns.forEach((column) => {
    column.forEach((item, index) => {
      const y = padding + index * itemHeight;
      const textX = currentXOffset + boxSize + textLeftMargin;
      const fillColor = resolveFillColor(item.color, item.label);

      svgContent += `
        <rect x="${currentXOffset}" y="${y}" width="${boxSize}" height="${boxSize}" fill="${fillColor}" />
        <text x="${textX}" y="${y + boxSize * 0.8}" font-family="Liberation Sans" font-size="12" fill="black">${item.label}</text>
      `;
    });

    const longestLabelInColumn = Math.max(
      ...column.map((item) => item.label.length)
    );
    const textWidth = longestLabelInColumn * charWidthMultiplier;
    currentXOffset += boxSize + textLeftMargin + textWidth + columnGap;
  });

  const legendSVG = `<svg width="${finalWidth}" height="${finalHeight}" xmlns="http://www.w3.org/2000/svg">${defs}
      <rect x="0" y="0" width="${finalWidth}" height="${finalHeight}" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />
      ${svgContent}
    </svg>`;

  return legendSVG;
}
