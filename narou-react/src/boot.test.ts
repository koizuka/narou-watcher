import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import html from '../index.html?raw';

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});

function boot(storage: Pick<Storage, 'getItem' | 'setItem'> = sessionStorage) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const script = doc.querySelector('head script:not([src])');
  const card = doc.getElementById('boot-error');
  const button = card?.querySelector('button');
  if (!script || !card || !button) throw new Error('起動時のスクリプトまたはエラー画面がありません');
  Object.defineProperty(doc, 'visibilityState', { value: 'visible' });

  // jsdom の location.reload は置換できないため、ページごとに独立した window を渡す。
  const reload = vi.fn();
  const page = Object.assign(new EventTarget(), { location: { reload } });
  // リポジトリ内のインラインスクリプトをそのまま検証する。
  // oxlint-disable-next-line typescript/no-implied-eval
  const run = new Function('window', 'document', 'sessionStorage', script.textContent) as
    (page: EventTarget, doc: Document, storage: Pick<Storage, 'getItem' | 'setItem'>) => void;
  run(page, doc, storage);
  const error = new Event('error');
  Object.defineProperty(error, 'target', { value: doc.querySelector('script[src]') });
  page.dispatchEvent(error);
  return { reload, card, button };
}

it('初回の失敗は無表示で再読み込みし、再度失敗したら手動操作に切り替える', () => {
  const first = boot();
  expect(first.reload).toHaveBeenCalledTimes(1);
  expect(first.card.classList.contains('visible')).toBe(false);
  const second = boot();
  expect(second.reload).not.toHaveBeenCalled();
  expect(second.card.classList.contains('visible')).toBe(true);
});

it('自動再読み込みで遷移しない場合は5秒後に手動操作を提供する', () => {
  const { card, button, reload } = boot();
  vi.advanceTimersByTime(5000);
  expect(card.classList.contains('visible')).toBe(true);
  button.click();
  expect(reload).toHaveBeenCalledTimes(2);
});

it.each(['getItem', 'setItem'] as const)('%s が失敗すると自動再読み込みせず手動操作を提供する', method => {
  const storage = { getItem: () => null, setItem: vi.fn() };
  vi.spyOn(storage, method).mockImplementation(() => { throw new Error('blocked'); });
  const { card, button, reload } = boot(storage);
  expect(reload).not.toHaveBeenCalled();
  expect(card.classList.contains('visible')).toBe(true);
  button.click();
  expect(reload).toHaveBeenCalledTimes(1);
});
