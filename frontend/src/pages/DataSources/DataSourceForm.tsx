import React, { useEffect } from 'react';
import { useForm, SubmitHandler, Control } from 'react-hook-form';
import { Box, Button } from '@mui/material';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import ControlledTextField from '../../components/Forms/ControlledTextField';

export interface DataSourceFormData {
  name: string;
  description?: string;
}

interface DataSourceFormProps {
  initialData?: Partial<DataSourceFormData>;
  onSubmit: SubmitHandler<DataSourceFormData>;
  onCancel: () => void;
  isLoading: boolean;
}

function DataSourceForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
}: DataSourceFormProps): React.ReactElement {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, dirtyFields },
  } = useForm<DataSourceFormData>({
    mode: 'onChange',
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
    },
  });

  useEffect(() => {
    reset({ name: initialData?.name || '', description: initialData?.description || '' });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const hasInitialName: boolean = initialData?.name !== undefined;
  const hasInitialDescription: boolean = initialData?.description !== undefined;
  const isEditContext: boolean = !!initialData && (hasInitialName || hasInitialDescription);
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState;

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box>
          <ControlledTextField
            name="name"
            control={control as Control<DataSourceFormData>}
            label="Name"
            rules={{ required: 'Name is required' }}
          />
        </Box>
        <Box>
          <ControlledTextField
            name="description"
            control={control as Control<DataSourceFormData>}
            label="Description"
            muiProps={{ multiline: true, rows: 3 }}
          />
        </Box>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3, gap: 1 }}>
        <Button onClick={onCancel} disabled={actualIsSubmitting} variant="outlined">
          Cancel
        </Button>
        <Button type="submit" variant="contained" color="primary" disabled={isSubmitDisabled}>
          {actualIsSubmitting ? 'Saving...' : 'Save'}
        </Button>
      </Box>
    </Box>
  );
}

DataSourceForm.defaultProps = {
  initialData: { name: '', description: '' },
};

export function DataSourceFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
}: FormComponentRenderProps<DataSourceFormData>): React.ReactElement {
  return (
    <DataSourceForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
    />
  );
}

export default DataSourceForm;
