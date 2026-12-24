// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameStore } from '../../app/gameStore';
import type { Cloud } from '../../persistence/cloudSync';
import { SAVE_VERSION, serialize } from '../../persistence/saveData';
import { createSaveManager } from '../../persistence/saveManager';
import { CloudPanel } from './CloudPanel';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('cloud panel', () => {
  let container: HTMLDivElement;
  let root: Root;
  const game = createGameStore();
  const remote = serialize({ ...game.get(), money: 500 }, 0);
  const cloud: Cloud = {
    user: async () => 'farmer@example.com',
    signIn: vi.fn(),
    signUp: vi.fn(async () => 'confirm' as const),
    signOut: vi.fn(),
    download: vi.fn(async () => ({ text: remote, updatedAt: '' })),
    upload: vi.fn(),
  };

  const click = async (label: string) => {
    const button = [...container.querySelectorAll('button')].find((b) => b.textContent === label);
    if (!button) throw new Error(`No button "${label}"`);
    await act(async () => button.click());
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    game.reset();
    const saves = await createSaveManager(game, null);
    container = document.createElement('div');
    root = createRoot(container);
    await act(async () => root.render(<CloudPanel cloud={cloud} saves={saves} />));
  });

  afterEach(() => act(() => root.unmount()));

  it('uploads only after confirming', async () => {
    await click('Upload to cloud');
    expect(container.textContent).toContain('500c');
    await click('Cancel');
    expect(cloud.upload).not.toHaveBeenCalled();

    await click('Upload to cloud');
    await click('Yes, overwrite cloud');
    expect(cloud.upload).toHaveBeenCalledTimes(1);
  });

  it('will not write over a save from a newer version of the game', async () => {
    const newer = JSON.stringify({ ...JSON.parse(remote), version: SAVE_VERSION + 1 });
    vi.mocked(cloud.download).mockResolvedValueOnce({ text: newer, updatedAt: '' });
    await click('Upload to cloud');
    expect(container.textContent).toContain('newer version');
    expect(container.textContent).not.toContain('Yes, overwrite cloud');
    expect(cloud.upload).not.toHaveBeenCalled();
  });

  it('replaces the local save only after confirming', async () => {
    await click('Download from cloud');
    expect(game.get().money).toBe(90);
    await click('Yes, overwrite this device');
    expect(game.get().money).toBe(500);
  });
});
