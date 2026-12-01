import { Alert, AlertTitle, Box, Button, Link } from '@mui/material';
import { useEffect } from 'react';

const NarouTopURL = 'https://syosetu.com/';

export function MaintenanceNotice() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'なろう メンテナンス中';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  return <Box sx={{ p: 2 }} data-testid="maintenance-notice">
    <Alert severity="info">
      <AlertTitle>小説家になろうはメンテナンス中です</AlertTitle>
      メンテナンスが終わると自動的に表示が更新されます。メンテナンス時間などは<Link href={NarouTopURL} target="_blank" rel="noopener noreferrer">小説家になろう</Link>で確認できます。
      <Box sx={{ mt: 1 }}>
        <Button variant="outlined" size="small" onClick={() => { window.location.reload(); }}>再読み込み</Button>
      </Box>
    </Alert>
  </Box>;
}
