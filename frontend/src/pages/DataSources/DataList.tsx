import { Box, Typography, List, ListItem, ListItemText } from '@mui/material';
import { DataSource } from '../../models/datasources.model';

interface DataListProps {
  data: DataSource[] | undefined;
}

function DataList({ data }: DataListProps) {
  return (
    <Box sx={{ p: 2, mb: 2 }} data-testid="data-list-container">
      <Typography component="h2" variant="h6">
        Data List
      </Typography>
      <List data-testid="data-list">
        {data?.map((dataSource: DataSource) => (
          <ListItem key={dataSource.id} data-testid="data-list-item">
            <ListItemText primary={dataSource.name} />
          </ListItem>
        ))}
      </List>
    </Box>
  );
}

export default DataList;
