import { Box, Typography, List, ListItem, ListItemText } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { DataSource } from '../../models/datasources.model';

interface DataListProps {
  data: DataSource[] | undefined;
}

function DataList({ data }: DataListProps) {
  const { t } = useTranslation();

  return (
    <Box sx={{ p: 2, mb: 2 }}>
      <Typography component="h2" variant="h6">
        {t('dataSources.dataList.title', 'Data List')}
      </Typography>
      <List>
        {data?.map((dataSource: DataSource) => (
          <ListItem key={dataSource.id}>
            <ListItemText primary={dataSource.name} />
          </ListItem>
        ))}
      </List>
    </Box>
  );
}

export default DataList;
