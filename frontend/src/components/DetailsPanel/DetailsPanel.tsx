import ClearIcon from '@mui/icons-material/Clear';
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import { Box, IconButton, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import ViewProperties from '../ViewProperties/ViewProperties';

interface DetailsPanelProps {
  readonly properties: Record<string, unknown>;
  readonly onClose: () => void;
}
function DetailsPanel({ properties, onClose }: DetailsPanelProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  const propertyRows = Object.entries(properties).map(([key, value], index) => {
    let safeValue: string | number | null | undefined;
    if (value === null || value === undefined) {
      safeValue = value;
    } else if (typeof value === 'string' || typeof value === 'number') {
      safeValue = value;
    } else {
      safeValue = JSON.stringify(value);
    }
    return {
      id: index + 1,
      property: key,
      value: safeValue,
    };
  });
  const propertyColumns = [
    {
      field: 'property',
      headerName: t(`${TRANSLATION_PREFIX}.mapDetails.key`),
      width: 150,
      flex: 1,
    },
    {
      field: 'value',
      headerName: t(`${TRANSLATION_PREFIX}.mapDetails.value`),
      width: 200,
      flex: 2,
    },
  ];

  return (
    <Box
      sx={{
        width: '300px',
        backgroundColor: '#f6f8fa',
        height: 'calc(100% - 60px)',
        borderRadius: '10px',
        padding: '16px',
        marginTop: '56px',
        marginLeft: '8px',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <InfoOutlineIcon />
          <Typography
            variant="body1"
            component="h6"
            sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center' }}
          >
            {t(`${TRANSLATION_PREFIX}.mapDetails.title`)}
          </Typography>
        </Box>
        <IconButton>
          <ClearIcon onClick={onClose} />
        </IconButton>
      </Box>

      <ViewProperties rows={propertyRows} columns={propertyColumns} />
    </Box>
  );
}
export default DetailsPanel;
