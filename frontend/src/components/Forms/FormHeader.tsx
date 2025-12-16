// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Box, Typography } from '@mui/material';
import React from 'react';
import FormButtons, { FormButtonsProps } from './FormButtons';

export interface FormHeaderProps extends FormButtonsProps {
  readonly formTitle: string;
}

function FormHeader({
  formTitle,
  onCancel,
  onSave,
  isLoading,
  isSubmitDisabled,
  isReadOnly,
  onShowCancel,
  onValidate,
}: FormHeaderProps): React.ReactElement {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: '24px',
        paddingBottom: '16px',
        paddingLeft: '24px',
        paddingRight: '24px',
      }}
      data-testid="form-header"
    >
      <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold' }}>
        {formTitle}
      </Typography>
      <FormButtons
        onCancel={onCancel}
        onSave={onSave}
        isLoading={isLoading}
        isSubmitDisabled={isSubmitDisabled}
        isReadOnly={isReadOnly}
        onShowCancel={onShowCancel}
        onValidate={onValidate}
      />
    </Box>
  );
}

export default FormHeader;
