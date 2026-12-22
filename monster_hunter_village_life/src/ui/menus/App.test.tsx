// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createScreenStore } from '../../app/screenStore';
import { DISCLAIMER } from '../../content/branding';
import { App } from './App';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('main menu', () => {
  let container: HTMLDivElement;
  let root: Root;
  const store = createScreenStore();

  const click = (label: string) => {
    const button = [...container.querySelectorAll('button')].find((b) => b.textContent === label);
    if (!button) throw new Error(`No button "${label}"`);
    act(() => button.click());
  };

  beforeEach(() => {
    store.set('menu');
    container = document.createElement('div');
    root = createRoot(container);
    act(() => root.render(<App store={store} />));
  });

  afterEach(() => act(() => root.unmount()));

  it('shows the disclaimer on the menu and in About / Credits', () => {
    expect(container.textContent).toContain(DISCLAIMER);
    click('About / Credits');
    expect(container.textContent).toContain(DISCLAIMER);
    click('Back');
    expect(container.textContent).toContain('Start');
  });

  it('goes to the farm and back', () => {
    click('Start');
    expect(store.get()).toBe('farm');
    click('Main menu');
    expect(store.get()).toBe('menu');
  });
});
