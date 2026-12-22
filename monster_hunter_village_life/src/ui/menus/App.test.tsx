// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFarmUiStore } from '../../app/farmUiStore';
import { createGameStore } from '../../app/gameStore';
import { placePrompt, plotPrompt } from '../../app/prompts';
import { createSaveManager, type SaveManager } from '../../persistence/saveManager';
import { createScreenStore } from '../../app/screenStore';
import { DISCLAIMER } from '../../content/branding';
import { farmInteractables } from '../../content/farmInteractables';
import { App } from './App';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('main menu', () => {
  let container: HTMLDivElement;
  let root: Root;
  const store = createScreenStore();
  const farm = createFarmUiStore();
  let game = createGameStore();
  let saves: SaveManager;
  const well = farmInteractables.find((item) => item.id === 'well')!;
  const press = (key: string) => act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key })));

  const click = (label: string) => {
    const button = [...container.querySelectorAll('button')].find((b) => b.textContent === label);
    if (!button) throw new Error(`No button "${label}"`);
    act(() => button.click());
  };

  beforeEach(async () => {
    // Node has a localStorage of its own that hides the page's, so tests bring one.
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    });
    store.set('menu');
    farm.reset();
    game = createGameStore();
    saves = await createSaveManager(game, null);
    container = document.createElement('div');
    root = createRoot(container);
    act(() => root.render(<App store={store} farm={farm} game={game} saves={saves} />));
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

  it('offers to look at something nearby, by button or key', () => {
    click('Start');
    expect(container.textContent).not.toContain(well.label);
    act(() => farm.setNear(well));

    click(`${well.label} E`);
    expect(container.textContent).toContain(well.message);
    click('Close');
    expect(container.textContent).not.toContain(well.message);

    press('e');
    expect(container.textContent).toContain(well.message);
    press('Escape');
    expect(container.textContent).not.toContain(well.message);
  });

  it('ignores the interaction keys once back on the menu', () => {
    click('Start');
    act(() => farm.setNear(well));
    click('Main menu');
    press('e');
    expect(farm.get().open).toBeNull();
  });

  it('plants from the prompt and updates the HUD', () => {
    click('Start');
    expect(container.textContent).toContain('Day 1 06:00');
    act(() => farm.setNear(plotPrompt(game, '3,11')));

    click('Plant Herb seed E');
    expect(container.textContent).toContain('Seeds 7');
    act(() => farm.setNear(plotPrompt(game, '3,11')));
    press('e');
    expect(game.get().plots['3,11']?.watered).toBe(true);
    act(() => farm.setNear(plotPrompt(game, '3,11')));
    expect(container.textContent).toContain('Herb is growing');
    act(() => game.tick(60));
    expect(container.textContent).toContain('Day 1 07:00');
  });

  it('folds the status panel away and back', () => {
    click('Start');
    const summary = () => container.querySelector<HTMLButtonElement>('.summary')!;
    act(() => summary().click());
    expect(summary().getAttribute('aria-expanded')).toBe('false');
    expect(container.textContent).not.toContain('Newcomer');
    expect(container.textContent).toContain('Orders 0/3 ready');
    act(() => summary().click());
    expect(container.textContent).toContain('Newcomer');
  });

  it('asks before starting a new game', async () => {
    game.plant('3,11');
    click('Save data');
    click('New game');
    expect(game.get().seeds).toBe(7);
    await act(async () => click('Replace progress'));
    expect(game.get().seeds).toBe(8);
  });

  it('fertilises with the second action', () => {
    click('Start');
    game.plant('3,11');
    act(() => farm.setNear(plotPrompt(game, '3,11')));
    press('f');
    expect(game.get().plots['3,11']?.stage).toBe(2);
    expect(container.textContent).toContain('Fertiliser 1');
  });

  it('delivers an order at the crate for money', () => {
    click('Start');
    expect(container.textContent).toContain('Order: 2 Herb for the village cook');
    game.load({ ...game.get(), produce: 2 });
    act(() => farm.setNear(placePrompt(game, 'crate')));
    click('Deliver 2 Herb (80z) E');
    expect(game.get().money).toBe(170);
    // A new order takes its place at once.
    expect(game.get().orders).toHaveLength(3);
  });

  it('shows the sleep screen until clicked', () => {
    click('Start');
    act(() => {
      game.sleep();
      farm.setSleeping(true);
    });
    const screen = container.querySelector<HTMLButtonElement>('.sleep')!;
    expect(screen.textContent).toContain('Day 2');
    act(() => screen.click());
    expect(container.querySelector('.sleep')).toBeNull();
  });

  it('keeps the game going after missed orders', () => {
    click('Start');
    act(() => {
      for (let i = 0; i < 40; i++) game.sleep();
    });
    expect(game.get().trust).toBe(0);
    expect(game.get().orderCount).toBeGreaterThan(3);
    expect(container.textContent).toContain('Newcomer');
    act(() => void game.plant('3,11'));
    expect(game.get().seeds).toBe(7);
  });
});
