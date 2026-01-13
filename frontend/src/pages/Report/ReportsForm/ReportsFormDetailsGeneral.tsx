// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
} from '@mui/material';
import React from 'react';
import { Control, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ReportsFormData, ReportSchedule } from '../../../models/reports.model';
import { formatDateTime, formatDate } from '../../../utils/dateUtils';

interface ReportsFormDetailsGeneralProps {
  readonly control: Control<ReportsFormData>;
  readonly mapImage: string | null;
  readonly isLoadingMap: boolean;
  readonly updatedAt?: Date;
}

function ReportsFormDetailsGeneral({
  control,
  mapImage,
  isLoadingMap,
  updatedAt,
}: ReportsFormDetailsGeneralProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';

  const name = useWatch({ control, name: 'name' });
  const description = useWatch({ control, name: 'description' });
  const scope = useWatch({ control, name: 'scope' });
  const frecuency = useWatch({ control, name: 'frecuency' });

  const getScopeLabel = (scopeValue: string) => {
    switch (scopeValue) {
      case 'PRIVATE':
        return t(`${TRANSLATION_PREFIX}.scope.private`);
      case 'RESTRICTED':
        return t(`${TRANSLATION_PREFIX}.scope.restricted`);
      case 'PUBLIC':
        return t(`${TRANSLATION_PREFIX}.scope.public`);
      default:
        return scopeValue;
    }
  };

  const getFrequencyLabel = (freq: ReportSchedule | undefined): string => {
    if (!freq?.freqType) return '-';

    let freqLabel = '';
    switch (freq.freqType) {
      case 'ONE_TIME':
        freqLabel = t(`${TRANSLATION_PREFIX}.frequency.oneTime`);
        break;
      case 'WEEKLY':
        freqLabel = t(`${TRANSLATION_PREFIX}.frequency.weekly`);
        break;
      case 'MONTHLY':
        freqLabel = t(`${TRANSLATION_PREFIX}.frequency.monthly`);
        break;
      case 'CUSTOM':
        freqLabel = t(`${TRANSLATION_PREFIX}.frequency.custom`);
        break;
      default:
        freqLabel = freq.freqType;
    }

    let result = freqLabel;
    if (freq.startDate) {
      result += ` - ${t('common.from')}: ${formatDate(freq.startDate)}`;
    }
    if (freq.endDate) {
      result += ` ${t('common.to')}: ${formatDate(freq.endDate)}`;
    }

    return result;
  };

  const dateToDisplay = formatDateTime(updatedAt ?? new Date());

  const labelCellStyle = {
    fontWeight: 600,
    fontSize: '12px',
    color: '#52585B',
    backgroundColor: '#F6F8FA',
    width: '160px',
    padding: '8px',
  };

  const valueCellStyle = {
    fontWeight: 400,
    fontSize: '12px',
    color: '#696F72',
    padding: '8px',
    width: '471px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  };

  const descriptionCellStyle = {
    ...valueCellStyle,
    whiteSpace: 'normal',
    wordBreak: 'break-word',
  };

  return (
    <Box sx={{ mb: 3, mt: '24px' }}>
      <Typography
        sx={{
          fontWeight: 700,
          fontSize: '16px',
          color: '#52585B',
        }}
      >
        {t(`${TRANSLATION_PREFIX}.sections.information`)}
      </Typography>
      <Box
        sx={{
          display: 'flex',
          gap: 2,
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: 'center',
        }}
      >
        <TableContainer
          sx={{
            width: '631px',
            height: 'auto',
            maxHeight: '240px',
            border: '1px solid #D2D7DB',
            borderRadius: '8px',
          }}
          data-testid={'report-form-details-table'}
        >
          <Table>
            <TableBody>
              <TableRow>
                <TableCell
                  sx={{
                    ...labelCellStyle,
                    borderBottom: '1px solid #D2D7DB',
                  }}
                >
                  {t('common.date')}
                </TableCell>
                <TableCell
                  sx={{
                    ...valueCellStyle,
                    borderBottom: '1px solid #D2D7DB',
                  }}
                >
                  {dateToDisplay}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell
                  sx={{
                    ...labelCellStyle,
                    borderBottom: '1px solid #D2D7DB',
                  }}
                >
                  {t(`${TRANSLATION_PREFIX}.fields.name`)}
                </TableCell>
                <TableCell
                  sx={{
                    ...valueCellStyle,
                    borderBottom: '1px solid #D2D7DB',
                  }}
                >
                  {name || '-'}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell
                  sx={{
                    ...labelCellStyle,
                    borderBottom: '1px solid #D2D7DB',
                  }}
                >
                  {t(`${TRANSLATION_PREFIX}.fields.description`)}
                </TableCell>
                <TableCell
                  sx={{
                    ...descriptionCellStyle,
                    borderBottom: '1px solid #D2D7DB',
                  }}
                >
                  {description || '-'}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell
                  sx={{
                    ...labelCellStyle,
                    borderBottom: '1px solid #D2D7DB',
                  }}
                >
                  {t(`${TRANSLATION_PREFIX}.fields.scope`)}
                </TableCell>
                <TableCell
                  sx={{
                    ...valueCellStyle,
                    borderBottom: '1px solid #D2D7DB',
                  }}
                >
                  {getScopeLabel(scope)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell
                  sx={{
                    ...labelCellStyle,
                    borderBottom: 'none',
                  }}
                >
                  {t(`${TRANSLATION_PREFIX}.fields.frequency`)}
                </TableCell>
                <TableCell
                  sx={{
                    ...valueCellStyle,
                    borderBottom: 'none',
                  }}
                >
                  {getFrequencyLabel(frecuency)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
        {!isLoadingMap && mapImage && (
          <Box>
            <img
              src={mapImage}
              alt="Map"
              style={{
                width: '615px',
                height: '316px',
                borderRadius: '8px',
                border: '1px solid #ccc',
              }}
            />
          </Box>
        )}
      </Box>
    </Box>
  );
}

export default ReportsFormDetailsGeneral;
