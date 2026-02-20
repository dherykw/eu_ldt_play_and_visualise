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
  readonly translation: (key: string) => string;
}

interface CategoryColorsSectionProps {
  readonly colors: unknown;
  readonly propField?: string;
  readonly translation: (key: string) => string;
}

interface ValueColorsSectionProps {
  readonly colorProperties: FeatureColor;
  readonly translation: (key: string) => string;
}

interface ColorTooltipContentProps {
  readonly configuration: LayerConfiguration;
}

const DefaultColorSection = ({
  color,
  colorType,
  translation,
}: DefaultColorSectionProps): React.ReactElement => {
  const theme = useTheme();
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>
          {translation('domains.maps.layers.defaultColor') + ':'}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ColorSwatch color={color} />
          <Typography sx={{ ...theme.typography.bodyMedium }}>{color}</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>
          {translation('domains.maps.layers.type') + ':'}
        </Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>
          {translation(`domains.maps.colorTypes.${colorType}`)}
        </Typography>
      </Box>
    </Box>
  );
};

const CategoryColorsSection = ({
  colors,
  propField,
  translation,
}: CategoryColorsSectionProps): React.ReactElement => {
  const theme = useTheme();
  return (
    <Box>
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
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>
          {translation('domains.maps.fields.propField') + ':'}
        </Typography>
        <Box>{propField}</Box>
      </Box>
    </Box>
  );
};

const ValueColorsSection = ({
  colorProperties,
  translation,
}: ValueColorsSectionProps): React.ReactElement => {
  const theme = useTheme();
  return (
    <Box>
      <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', mb: 1 }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>
          {translation('domains.maps.fields.minValue') + ':'}
        </Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>{colorProperties.minValue}</Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>-</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
          <ColorSwatch color={colorProperties.default} />
          <Typography sx={{ ...theme.typography.bodyMedium }}>{colorProperties.default}</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', mb: 1 }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>
          {translation('domains.maps.fields.maxValue') + ':'}
        </Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>{colorProperties.maxValue}</Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>-</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
          <ColorSwatch color={colorProperties.maxColor!} />
          <Typography sx={{ ...theme.typography.bodyMedium }}>
            {colorProperties.maxColor}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Typography sx={{ ...theme.typography.bodyMediumBold }}>
          {translation('domains.maps.fields.propField') + ':'}
        </Typography>
        <Typography sx={{ ...theme.typography.bodyMedium }}>{colorProperties.propField}</Typography>
      </Box>
    </Box>
  );
};

export const ColorTooltipContent = ({
  configuration,
}: ColorTooltipContentProps): React.ReactElement => {
  const { t } = useTranslation();
  const colorProperties = parseColorConfig(configuration.color);
  const defaultColor = getDefaultLayerColor(configuration?.color);
  const colorType = colorProperties.type;
  const byCategoryColors = colorProperties.catColors;
  const byValueColors = colorProperties.maxColor;

  return (
    <Box>
      {defaultColor && (
        <DefaultColorSection color={defaultColor} colorType={colorType} translation={t} />
      )}
      {byCategoryColors && (
        <CategoryColorsSection
          colors={byCategoryColors}
          propField={colorProperties.propField}
          translation={t}
        />
      )}
      {byValueColors && <ValueColorsSection colorProperties={colorProperties} translation={t} />}
    </Box>
  );
};
