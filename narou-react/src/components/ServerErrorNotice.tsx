import CloudOff from '@mui/icons-material/CloudOff';
import { Box, Button, Paper, Typography } from '@mui/material';
import { AutoLinkText } from './AutoLinkText';

// index.html の起動失敗画面 (#boot-error) と見た目を揃えたカード
export function ServerErrorNotice({ server, status, message }: { server: string; status: number; message: string; }) {
  return <Box
    data-testid="server-error-notice"
    role="alert"
    sx={{ minHeight: '100vh', boxSizing: 'border-box', px: 2, py: 3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
  >
    <Paper elevation={3} sx={{ width: '100%', maxWidth: 400, px: 3, py: 3.5, borderRadius: 3, textAlign: 'center' }}>
      <CloudOff color="primary" sx={{ fontSize: 40 }} />
      <Typography component="h1" sx={{ mt: 1.5, mb: 1, fontSize: 18, fontWeight: 600 }}>
        サーバーに接続できません
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
        サーバーが停止している可能性があります。<br />しばらくしてから再読み込みしてください。
      </Typography>
      <Box
        component="dl"
        sx={{
          mt: 2, mb: 0, p: 1.5, borderRadius: 2, bgcolor: 'action.hover', textAlign: 'left',
          fontSize: 12, color: 'text.secondary', overflowWrap: 'anywhere',
          display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 1.5, rowGap: 0.5,
          '& dt': { fontWeight: 600 }, '& dd': { m: 0, fontFamily: 'monospace' },
        }}
      >
        <dt>server</dt><dd>{server}</dd>
        <dt>status</dt><dd>{status}</dd>
        {message && <><dt>message</dt><dd><AutoLinkText text={message} /></dd></>}
      </Box>
      <Button variant="contained" disableElevation sx={{ mt: 2.5, px: 3, fontWeight: 600 }} onClick={() => { window.location.reload(); }}>
        再読み込み
      </Button>
    </Paper>
  </Box>;
}
