import React, { render, screen } from '@testing-library/react';
import { act } from 'react';
import { expect, test } from 'vitest';
import { AutoLinkText } from './AutoLinkText';

const text = "this is https://example.com https://example2.com";

test('AutoLinkText', async () => {
  await act(() => {
    render(
      <div data-testid="target">
        <AutoLinkText text={text} />
      </div>
    );
    return Promise.resolve();
  });

  const target = screen.getByTestId('target');
  expect(target).toBeInTheDocument();

  expect(target.textContent).toBe(text);

  const a = target.querySelectorAll('a');
  expect(a.length).toBe(2);
  expect(a[0].href).toBe('https://example.com/');
  expect(a[1].href).toBe('https://example2.com/');
});

test.each([
  ['plain text without URL', 'Internal Server Error: something', 0],
  ['text after the last URL', 'see https://example.com for details\n', 1],
])('AutoLinkText keeps %s', async (_, text, links) => {
  let target!: HTMLElement;
  await act(() => {
    target = render(<AutoLinkText text={text} />).container;
    return Promise.resolve();
  });

  expect(target.textContent).toBe(text);
  expect(target.querySelectorAll('a').length).toBe(links);
});
