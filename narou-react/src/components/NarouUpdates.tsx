import {
  AppBar,
  Backdrop,
  Badge,
  Box,
  Button,
  CircularProgress,
  Fab,
  FormControlLabel,
  Switch,
  Toolbar
} from '@mui/material';
import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { getAppBadge } from '../hooks/getAppBadge';
import { getClientBadge } from "../hooks/getClientBadge";
import { useBookmark } from '../hooks/useBookmark';
import { useHotKeys } from '../hooks/useHotKeys';
import { useProactiveNovelCheck } from '../hooks/useProactiveNovelCheck';
import { IsNoticeListItem } from "../narouApi/IsNoticeListItem";
import { NarouApi } from '../narouApi/NarouApi';
import { clearCache, useIsNoticeList } from '../narouApi/useIsNoticeList';
import { useNotification } from '../narouApi/useNotification';
import { BEWARE_TIME, InitialItemsState, itemsStateReducer, SelectCommand } from '../reducer/ItemsState';
import { AutoLinkText } from './AutoLinkText';
import { BookmarkSelector } from './BookmarkSelector';
import { MaintenanceNotice } from './MaintenanceNotice';
import { NarouLoginForm } from './NarouLoginForm';
import { NarouUpdateList } from './NarouUpdateList';
import { OpenConfirmDialog } from './OpenConfirmDialog';
import { WaitingForNovelDialog } from './WaitingForNovelDialog';

const UserTopURL = 'https://syosetu.com/user/top/';
const UserTopName = 'ユーザーホーム';
const R18UserTopURL = 'https://syosetu.com/xuser/top/';
const R18UserTopName = 'Xユーザーホーム';

function maxPageValue(sw: boolean): number {
  return sw ? 2 : 1;
}

function R18SwitchRaw({ enableR18, setEnableR18 }: {
  enableR18: boolean;
  setEnableR18: (enableR18: boolean) => void;
}) {
  return (
    <FormControlLabel
      label="R18"
      control={
        <Switch
          checked={enableR18}
          onChange={event => { setEnableR18(event.target.checked); }}
        />}
    />
  );
}
const R18Switch = React.memo(R18SwitchRaw);

function NarouUpdateScreen({ server, onUnauthorized }: { server: NarouApi, onUnauthorized: () => void }) {
  const [enableR18, setEnableR18] = useState(false);
  const [maxPage, setMaxPage] = useState(() => maxPageValue(false));

  const [bookmark, setBookmark, bookmarks] = useBookmark(server, enableR18);
  const { data: rawItems, error } = useIsNoticeList(server, { isR18: enableR18, maxPage, bookmark });

  const [{ items, numNewItems, selectedIndex }, dispatch] = useReducer(itemsStateReducer, InitialItemsState)

  useEffect(() => {
    dispatch({ type: 'set', items: rawItems, bookmark: bookmark !== 0 })
  }, [bookmark, rawItems]);
  const setSelectedIndex = useCallback((index: number) => { dispatch({ type: 'select', index }); }, []);
  const selectCommand = useCallback((command: SelectCommand) => { dispatch({ type: 'select-command', command }); }, []);
  const selectDefault = useCallback(() => { selectCommand('default'); }, [selectCommand]);

  const [confirm, setConfirm] = useState<IsNoticeListItem | undefined>(undefined);
  const [waiting, setWaiting] = useState<IsNoticeListItem | undefined>(undefined);

  const { setAppBadge, clearAppBadge } = getAppBadge();
  const { setClientBadge, clearClientBadge } = getClientBadge();

  const userTopURL = enableR18 ? R18UserTopURL : UserTopURL;
  // 一覧の取得が終わるまで通知の取得を始めない(起動時の同時接続数を抑える)
  const { hasNotification } = useNotification(server, rawItems !== undefined);

  useEffect(() => {
    if (numNewItems !== null) {
      document.title = `なろう 未読:${numNewItems}`;
      if (numNewItems) {
        void setAppBadge(numNewItems);
        void setClientBadge(numNewItems);
      } else {
        void clearAppBadge();
        void clearClientBadge();
      }
    }
  }, [clearAppBadge, clearClientBadge, numNewItems, setAppBadge, setClientBadge]);

  const defaultRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (selectedIndex === -1) {
      defaultRef.current?.focus();
    }
  }, [selectedIndex]);

  useHotKeys(useMemo(() => ({
    'r': () => { setEnableR18(v => !v); },
    '1': () => { setMaxPage(v => maxPageValue(v === maxPageValue(false))); },
    'h': () => window.open(userTopURL, '_blank'),
  }), [userTopURL]));

  const onClose = useCallback(() => { setConfirm(undefined); }, []);
  const onWaitingClose = useCallback(() => { setWaiting(undefined); }, []);
  const onNovelAccessible = useCallback((item: IsNoticeListItem) => {
    dispatch({ type: 'clear-beware', baseUrl: item.base_url });
  }, []);

  // Proactively check the first beware item
  const firstBewareItem = useMemo(() => {
    return items?.find(item => item.bewareNew);
  }, [items]);

  useProactiveNovelCheck(server, firstBewareItem, onNovelAccessible);

  // Manage beware timer
  useEffect(() => {
    if (!items) return;

    const bewareItems = items.filter(item => item.bewareNew);
    if (bewareItems.length === 0) return;

    // Find the earliest beware end time
    const earliestEndTime = Math.min(
      ...bewareItems.map(item => item.update_time.getTime() + BEWARE_TIME)
    );
    const now = Date.now();
    const delay = Math.max(0, earliestEndTime - now);

    // Schedule refresh for next tick or later
    const timer = setTimeout(() => {
      dispatch({ type: 'refresh-beware' });
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [items]);

  if (error) {
    console.log(`error = ${error.toString()}`);
    if (error.status === 401) {
      onUnauthorized();
    }
    if (error.isMaintenance) {
      return <MaintenanceNotice />;
    }
    return <div>
      Server({JSON.stringify(server.baseUrl)}) is not working...?
      <button onClick={() => { window.location.reload(); }}>reload</button>
      <p>status: {error.status}</p>
      <code><AutoLinkText text={error.message} /></code>
    </div>;
  }
  if (!items) {
    return <Backdrop sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }} open={true}>
      <CircularProgress color="inherit" />
    </Backdrop>
  }

  return <>
    <OpenConfirmDialog api={server} item={confirm} onClose={onClose} />
    <WaitingForNovelDialog api={server} item={waiting} onClose={onWaitingClose} onAccessible={onNovelAccessible} />
    <AppBar position="sticky">
      <Toolbar>
        <Box>
          <R18Switch enableR18={enableR18} setEnableR18={setEnableR18} />
        </Box>
        <Box>
          <BookmarkSelector bookmarks={bookmarks} bookmark={bookmark} onChangeBookmark={setBookmark} />
        </Box>
        <Box sx={{ m: 2 }}>未読: {numNewItems ?? ''}</Box>
        <Button
          variant="contained"
          disabled={selectedIndex === 0}
          disableRipple={true}
          ref={defaultRef}
          onClick={selectDefault}>ESC</Button>
      </Toolbar>
    </AppBar>
    <Box sx={{ display: 'flex', alignItems: 'center', flexDirection: 'column', bgcolor: 'background.paper' }}>
      <Box sx={{ maxWidth: 600 }}>
        <NarouUpdateList items={items}
          selectedIndex={selectedIndex} setSelectedIndex={setSelectedIndex}
          selectCommand={selectCommand}
          onSecondaryAction={setConfirm}
          onWaitingAction={setWaiting}
        />
      </Box>
      <Box sx={{ position: 'fixed', right: '20px', bottom: '20px' }}>
        <Badge
          color="error"
          variant="dot"
          invisible={!hasNotification}
          sx={{
            '& .MuiBadge-badge': {
              transform: 'translate(-25%, 25%)',
              zIndex: (theme) => theme.zIndex.fab + 1,
            },
          }}
        >
          <Fab
            variant="extended"
            size="small"
            component="a"
            href={userTopURL}
            target="_blank"
            rel="noopener noreferrer"
          >{enableR18 ? R18UserTopName : UserTopName}</Fab>
        </Badge>
      </Box>
    </Box>
  </>;
}

export function NarouUpdates({ api }: { api: NarouApi }) {
  const [loginMode, setLoginMode] = useState(false);

  const onUnauthorized = useCallback(() => {
    setTimeout(() => {
      clearCache();
      setLoginMode(true)
    }, 0);
  }, []);

  const onLogout = useCallback(() => {
    void (async () => {
    await api.logout();
    clearCache();
    setLoginMode(true);
  })(); }, [api]);

  if (loginMode) {
    return <NarouLoginForm api={api} onLogin={() => {
      console.log('logged in!');
      clearCache();
      setLoginMode(false);
    }} />
  }

  return (
    <>
      <NarouUpdateScreen server={api}
        onUnauthorized={onUnauthorized} />
      <Button onClick={onLogout}>logout</Button>
    </>
  );
}
