import React from 'react';
import { Paper, Box, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

export interface FormManagerProps<TData, TInitData = Partial<TData>> {
  FormComponent: React.ComponentType<FormComponentRenderProps<TData>>;
  initialData?: TInitData | null;
  onSubmit: (formData: TData, originalData?: TInitData | null) => Promise<void> | void;
  isLoading: boolean;
  isOpen: boolean;
  onRequestClose: () => void;
  createTitle?: string;
  editTitle?: string;
  onChange?: (formData: TData) => void;
}

export interface FormComponentRenderProps<TData> {
  initialData?: Partial<TData>;
  onSubmit: (data: TData) => void;
  onCancel: () => void;
  isLoading: boolean;
  formTitle: string;
  onChange?: (formData: TData) => void;
}

const defaultCreateTitleText = 'Create New';
const defaultEditTitleText = 'Edit Record';

function FormManager<TData, TInitData = Partial<TData>>({
  FormComponent,
  initialData,
  onSubmit,
  isLoading,
  isOpen,
  onRequestClose,
  createTitle,
  editTitle,
  onChange,
}: FormManagerProps<TData, TInitData>): React.ReactElement | null {
  const isEditMode = initialData !== undefined && initialData !== null;
  const currentTitle = isEditMode ? editTitle : createTitle;

  const handleFormSubmit = (formDataFromComponent: TData): void => {
    onSubmit(formDataFromComponent, initialData);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <Paper elevation={3} sx={{ p: 2, mb: 2, position: 'relative' }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2,
        }}
      >
        <Typography variant="h6" component="h2">
          {currentTitle}
        </Typography>
        <IconButton onClick={onRequestClose} aria-label="Close form" disabled={isLoading}>
          <CloseIcon />
        </IconButton>
      </Box>
      <FormComponent
        initialData={initialData as Partial<TData>}
        onSubmit={handleFormSubmit}
        onCancel={onRequestClose}
        isLoading={isLoading}
        formTitle=""
        onChange={onChange}
      />
    </Paper>
  );
}

FormManager.defaultProps = {
  initialData: null,
  createTitle: defaultCreateTitleText,
  editTitle: defaultEditTitleText,
  onChange: () => {},
};

export default FormManager;
