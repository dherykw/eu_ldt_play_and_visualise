// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { SxProps, Theme } from '@mui/material/styles';
import SearchFilterField from '../../components/Filters/SearchFilterField';

interface InstancesSearchFieldProps {
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly width?: SxProps<Theme>;
  readonly onFilterIconClick?: () => void;
}

const defaultWidthValue: SxProps<Theme> = { xs: '100%', sm: '300px', md: '350px' };

function InstancesSearchField(props: InstancesSearchFieldProps) {
  const { value, onChange, placeholder, width = defaultWidthValue, onFilterIconClick } = props;

  return (
    <SearchFilterField
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      width={width}
      onFilterIconClick={onFilterIconClick}
    />
  );
}

InstancesSearchField.defaultProps = {
  placeholder: '',
  width: defaultWidthValue,
  onFilterIconClick: undefined,
};

export default InstancesSearchField;
