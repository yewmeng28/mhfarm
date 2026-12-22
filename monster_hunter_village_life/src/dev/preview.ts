/** Sets up the scenario named in the address, or a page listing them. */
import type { DevHooks } from '../game/devHooks';
import { createMonster, preloadMonster } from './monsters';
import { SCENARIOS, type Scenario } from './scenarios';

function showIndex() {
  const page = document.createElement('main');
  page.className = 'menu dev-index';
  page.innerHTML = `<h1>Dev previews</h1><p>Nothing here touches your saved game.</p><ul>${SCENARIOS.map(
    ({ id, title }) => `<li><a href="?dev=${id}">?dev=${id}</a> – ${title}</li>`,
  ).join('')}</ul><p><a href="?">Back to the real game</a></p>`;
  document.body.replaceChildren(page);
  document.body.style.cssText = 'overflow:auto';
}

function banner(scenario: Scenario) {
  const link = document.createElement('a');
  link.className = 'dev-banner';
  link.href = '?dev';
  link.textContent = `Dev: ${scenario.title} (nothing is saved) · all previews`;
  document.body.append(link);
}

export function openPreview(id: string): { scenario: Scenario; hooks: DevHooks } | null {
  const scenario = SCENARIOS.find((candidate) => candidate.id === id);
  if (!scenario) {
    showIndex();
    return null;
  }
  banner(scenario);
  const { area, monster, ashore } = scenario;
  return {
    scenario,
    hooks: {
      area,
      preload: (scene) => monster && preloadMonster(scene),
      create: (scene) => (monster ? createMonster(scene, monster, ashore) : undefined),
    },
  };
}
