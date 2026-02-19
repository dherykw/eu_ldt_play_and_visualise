// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { FeatureColor, LayerConfiguration } from '../../models/maps.model';
import { getDefaultLayerColor, parseColorConfig } from '../../utils/getFeatureColor';
import { truncateJson } from '../../utils/truncateJson';
import { ColorSwatch } from '../ColorSwatch/ColorSwatch';

interface DefaultColorSectionProps {
  readonly color: string;
  readonly colorType: string;
}

interface CategoryColorsSectionProps {
  readonly colors: unknown;
  readonly propField?: string;
}

interface ValueColorsSectionProps {
  readonly colorProperties: FeatureColor;
}

interface ColorTooltipContentProps {
  readonly configuration: LayerConfiguration;
}

const DefaultColorSection = ({
  color,
  colorType,
}: DefaultColorSectionProps): React.ReactElement => {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>Default Color:</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ColorSwatch color={color} />
          <Typography sx={{ ...theme.typography.bodyMedium }}>{color}</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>Color Type:</Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>
          {t(`domains.maps.colorTypes.${colorType}`)}
        </Typography>
      </Box>
    </Box>
  );
};

const CategoryColorsSection = ({
  colors,
  propField,
}: CategoryColorsSectionProps): React.ReactElement => {
  const theme = useTheme();
  return (
    <Box>
      <Typography sx={{ ...theme.typography.bodyMediumBold }}>Category Colors:</Typography>
      <Box
        sx={{
          padding: '8px',
          borderRadius: '4px',
          fontSize: '0.75rem',
          fontFamily: 'monospace',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {truncateJson(colors)}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>Field Property:</Typography>
        <Box>{propField}</Box>
      </Box>
    </Box>
  );
};

const ValueColorsSection = ({ colorProperties }: ValueColorsSectionProps): React.ReactElement => {
  const theme = useTheme();
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>Min - Max Colors:</Typography>
        <ColorSwatch color={colorProperties.default} />
        <Typography sx={{ ...theme.typography.bodyMedium }}>{colorProperties.default}</Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>-</Typography>
        <ColorSwatch color={colorProperties.maxColor!} />
        <Typography sx={{ ...theme.typography.bodyMedium }}>{colorProperties.maxColor}</Typography>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>Min - Max Value:</Typography>
        <Box>
          {colorProperties.minValue} - {colorProperties.maxValue}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>Field Property:</Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>{colorProperties.propField}</Typography>
      </Box>
    </Box>
  );
};

export const ColorTooltipContent = ({
  configuration,
}: ColorTooltipContentProps): React.ReactElement => {
  const colorProperties = parseColorConfig(configuration.color);
  const defaultColor = getDefaultLayerColor(configuration?.color);
  const colorType = colorProperties.type;
  const byCategoryColors = colorProperties.catColors;
  const byValueColors = colorProperties.maxColor;

  return (
    <Box>
      {defaultColor && <DefaultColorSection color={defaultColor} colorType={colorType} />}
      {byCategoryColors && (
        <CategoryColorsSection colors={byCategoryColors} propField={colorProperties.propField} />
      )}
      {byValueColors && <ValueColorsSection colorProperties={colorProperties} />}
    </Box>
  );
};
