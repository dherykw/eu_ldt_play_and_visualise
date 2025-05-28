import React, { useState } from 'react';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { DataSourceModel } from '../../models/datasources.model';

interface PVActionsMenuProps {
  record: DataSourceModel;
  onEdit?: (record: DataSourceModel) => void;
  onRemove?: (record: DataSourceModel) => void;
}

function PVActionsMenu({ record, onEdit, onRemove }: PVActionsMenuProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const isMenuOpen = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleEditClick = () => {
    if (onEdit) {
      onEdit(record);
    }
    handleClose();
  };

  const handleRemoveClick = () => {
    if (onRemove) {
      onRemove(record);
    }
    handleClose();
  };

  return (
    <>
      <IconButton
        aria-label="more"
        id={`long-button-${record.id}`} // Unique ID for each row's menu
        aria-controls={isMenuOpen ? `long-menu-${record.id}` : undefined}
        aria-expanded={isMenuOpen ? 'true' : undefined}
        aria-haspopup="true"
        onClick={handleClick}
      >
        <MoreVertIcon />
      </IconButton>
      <Menu
        id={`long-menu-${record.id}`} // Unique ID for each row's menu
        anchorEl={anchorEl}
        open={isMenuOpen}
        onClose={handleClose}
        slotProps={{
          list: {
            'aria-labelledby': `long-button-${record.id}`,
          },
          paper: {
            style: {
              maxHeight: 48 * 4.5,
              width: '20ch',
            },
          },
        }}
      >
        {onEdit && (
          <MenuItem onClick={handleEditClick}>
            <EditIcon sx={{ mr: 1 }} /> Edit
          </MenuItem>
        )}
        {onRemove && (
          <MenuItem onClick={handleRemoveClick}>
            <DeleteIcon sx={{ mr: 1 }} /> Delete
          </MenuItem>
        )}
      </Menu>
    </>
  );
}

PVActionsMenu.defaultProps = {
  onEdit: undefined,
  onRemove: undefined,
};

export default PVActionsMenu;
