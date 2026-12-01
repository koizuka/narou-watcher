import React, { useMemo } from 'react';

export function AutoLinkText({ text }: { text: string; }) {
  const items = useMemo(() => {
    const matches = text.matchAll(/(https?:\/\/[^\s]+)/g);
    let i = 0;
    const items: { text: string; href: string | undefined; }[] = [];
    for (const m of matches) {
      items.push({
        text: text.substring(i, m.index),
        href: m[1],
      });
      i = m.index + m[0].length;
    }
    if (i < text.length) {
      items.push({ text: text.substring(i), href: undefined });
    }
    return items;
  }, [text]);
  return (
    <>
      {items.map(
        // eslint-disable-next-line react/no-array-index-key -- items are derived from a single text via regex; order is stable
        (item, index) => <React.Fragment key={index}>
          {item.text}
          {item.href && <a href={item.href}>{item.href}</a>}
        </React.Fragment>
      )}
    </>
  );
}
