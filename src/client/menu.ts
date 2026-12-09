// Front-end game entry screen. This module owns presentation only; world rules stay in the sim.
import type { GameState } from '../sim/types';
import { generateWorld } from '../sim/world/generate';

export type StartOptions =
  | { mode: 'new'; seed: number; spawnId: string }
  | { mode: 'load'; state: GameState };

const SETTINGS_KEY = 'makedo.settings.v1';
export const AUTOSAVE_KEY = 'makedo.save.autosave.v1';
export const MANUAL_SAVE_KEY = 'makedo.save.manual.v1';

interface SaveEnvelope { version: 1; savedAt: number; state: GameState; }

function readSave(key: string): SaveEnvelope | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null') as SaveEnvelope | null;
    if (value?.version !== 1 || !value.state?.world || !Array.isArray(value.state.world.vehicles) || !value.state.player) return undefined;
    return value;
  } catch { return undefined; }
}

export function writeSave(key: string, state: GameState): boolean {
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, savedAt: Date.now(), state } satisfies SaveEnvelope));
    return true;
  } catch { return false; }
}

function saveLabel(save: SaveEnvelope): string {
  return new Date(save.savedAt).toLocaleString();
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function randomSeed(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] >>> 0;
}

function readTextScale(): number {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    return typeof saved.textScale === 'number' ? Math.min(1.5, Math.max(0.8, saved.textScale)) : 1;
  } catch {
    return 1;
  }
}

function applyTextScale(value: number) {
  const safe = Math.min(1.5, Math.max(0.8, value));
  document.documentElement.style.setProperty('--text-scale', String(safe));
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ textScale: safe }));
  } catch {
    // Settings remain usable for this session if browser storage is unavailable.
  }
}

export function showStartMenu(): Promise<StartOptions> {
  return new Promise((resolve) => {
    applyTextScale(readTextScale());
    const root = element('main', 'menu-screen');
    const panel = element('section', 'menu-panel');
    root.appendChild(panel);
    document.body.appendChild(root);

    const autosave = readSave(AUTOSAVE_KEY);
    const manualSave = readSave(MANUAL_SAVE_KEY);
    const renderHome = () => {
      panel.innerHTML = `
        <p class="menu-eyebrow">A survival-crafting world</p>
        <h1>Make Do</h1>
        <p class="menu-subtitle">A Yorkshire world, rebuilding one useful thing at a time.</p>
        <div class="menu-actions">
          <button class="menu-primary" data-action="new">New Game</button>
          <button data-action="continue" ${autosave ? '' : 'disabled'}>Continue${autosave ? ` · ${saveLabel(autosave)}` : ''}</button>
          <button data-action="load" ${manualSave ? '' : 'disabled'}>Load Game${manualSave ? ` · ${saveLabel(manualSave)}` : ''}</button>
          <button disabled title="Mod support is planned">Mods</button>
          <button data-action="settings">Settings</button>
        </div>
        <p class="menu-footnote">Prototype build · Graft test region</p>
      `;
      panel.querySelector<HTMLButtonElement>('[data-action="new"]')!.onclick = renderNewGame;
      panel.querySelector<HTMLButtonElement>('[data-action="settings"]')!.onclick = renderSettings;
      panel.querySelector<HTMLButtonElement>('[data-action="continue"]')!.onclick = () => {
        if (!autosave) return;
        root.remove(); resolve({ mode: 'load', state: autosave.state });
      };
      panel.querySelector<HTMLButtonElement>('[data-action="load"]')!.onclick = () => {
        if (!manualSave) return;
        root.remove(); resolve({ mode: 'load', state: manualSave.state });
      };
    };

    const renderNewGame = () => {
      panel.innerHTML = `
        <button class="menu-back" data-action="back">← Main menu</button>
        <p class="menu-eyebrow">World setup</p>
        <h2>New Game</h2>
        <label class="menu-label" for="world-seed">World seed</label>
        <div class="seed-row">
          <input id="world-seed" inputmode="numeric" autocomplete="off" value="${randomSeed()}" />
          <button data-action="random">Random</button>
        </div>
        <div class="seed-row">
          <input id="seed-import" aria-label="Paste an exported seed" placeholder="Paste an exported seed…" />
          <button data-action="import">Import</button>
        </div>
        <label class="menu-label" for="start-profile">Starting preference</label>
        <select id="start-profile" class="menu-select">
          <option value="balanced">Balanced recommendation</option>
          <option value="safe">Safer start</option>
          <option value="resources">More resources</option>
          <option value="access">Better access</option>
          <option value="community">Closer community</option>
          <option value="custom">Custom preferences</option>
        </select>
        <div class="start-weights">
          <label>Safety <input id="weight-safety" type="range" min="0" max="5" value="1" /><output id="value-safety">1</output></label>
          <label>Resources <input id="weight-resources" type="range" min="0" max="5" value="1" /><output id="value-resources">1</output></label>
          <label>Access <input id="weight-access" type="range" min="0" max="5" value="1" /><output id="value-access">1</output></label>
          <label>Community <input id="weight-community" type="range" min="0" max="5" value="1" /><output id="value-community">1</output></label>
        </div>
        <p id="start-recommendation" class="menu-info"></p>
        <label class="menu-label" for="spawn-location">Starting location (you can override the recommendation)</label>
        <select id="spawn-location" class="menu-select"></select>
        <p id="spawn-description" class="menu-info"></p>
        <p class="menu-info">The same seed always creates the same region. Remote starts move your plot and broken van; Graft's wreck field remains available to explore.</p>
        <div class="menu-actions">
          <button data-action="export">Copy seed</button>
          <button class="menu-primary" data-action="start">Start Game</button>
        </div>
        <p class="menu-message" aria-live="polite"></p>
      `;
      panel.querySelector<HTMLButtonElement>('[data-action="back"]')!.onclick = renderHome;
      const seedInput = panel.querySelector<HTMLInputElement>('#world-seed')!;
      const message = panel.querySelector<HTMLElement>('.menu-message')!;
      const spawnSelect = panel.querySelector<HTMLSelectElement>('#spawn-location')!;
      const spawnDescription = panel.querySelector<HTMLElement>('#spawn-description')!;
      const profileSelect = panel.querySelector<HTMLSelectElement>('#start-profile')!;
      const recommendation = panel.querySelector<HTMLElement>('#start-recommendation')!;
      const dimensions = ['safety', 'resources', 'access', 'community'] as const;
      type Dimension = typeof dimensions[number];
      let weights: Record<Dimension, number> = { safety: 1, resources: 1, access: 1, community: 1 };
      const presets: Record<string, Record<Dimension, number>> = {
        balanced: { safety: 1, resources: 1, access: 1, community: 1 },
        safe: { safety: 5, resources: 1, access: 1, community: 2 },
        resources: { safety: 1, resources: 5, access: 1, community: 1 },
        access: { safety: 1, resources: 1, access: 5, community: 2 },
        community: { safety: 1, resources: 1, access: 2, community: 5 },
      };
      const readWeights = () => {
        for (const dimension of dimensions) {
          const slider = panel.querySelector<HTMLInputElement>(`#weight-${dimension}`)!;
          weights[dimension] = Number(slider.value);
          panel.querySelector<HTMLOutputElement>(`#value-${dimension}`)!.value = slider.value;
        }
      };
      const writeWeights = (values: Record<Dimension, number>) => {
        weights = { ...values };
        for (const dimension of dimensions) {
          panel.querySelector<HTMLInputElement>(`#weight-${dimension}`)!.value = String(weights[dimension]);
          panel.querySelector<HTMLOutputElement>(`#value-${dimension}`)!.value = String(weights[dimension]);
        }
      };
      const refreshSpawnOptions = (preferredId?: string) => {
        const value = Number(seedInput.value);
        if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) return;
        const options = generateWorld(value >>> 0).region?.spawnOptions ?? [];
        const totalWeight = dimensions.reduce((sum, dimension) => sum + weights[dimension], 0);
        const score = (option: (typeof options)[number]) => totalWeight
          ? dimensions.reduce((sum, dimension) => sum + option.factors[dimension] * weights[dimension], 0) / totalWeight
          : dimensions.reduce((sum, dimension) => sum + option.factors[dimension], 0) / dimensions.length;
        const recommended = [...options].sort((a, b) => score(b) - score(a))[0];
        const selected = preferredId && options.some((option) => option.id === preferredId)
          ? preferredId : recommended?.id;
        spawnSelect.innerHTML = options.map((option) => {
          const f = option.factors;
          return `<option value="${option.id}">${option.name} · access ${f.access}/5 · resources ${f.resources}/5</option>`;
        }).join('');
        if (selected) spawnSelect.value = selected;
        if (recommended) recommendation.textContent = `Recommended for these preferences: ${recommended.name} (weighted score ${score(recommended).toFixed(1)}/5). Choose another location below to override it.`;
        const updateDescription = () => {
          const option = options.find((entry) => entry.id === spawnSelect.value);
          if (!option) return;
          const f = option.factors;
          spawnDescription.textContent = `${option.description} Safety ${f.safety}/5 · resources ${f.resources}/5 · access ${f.access}/5 · community ${f.community}/5.`;
        };
        spawnSelect.onchange = updateDescription;
        updateDescription();
      };
      profileSelect.onchange = () => {
        const preset = presets[profileSelect.value];
        if (preset) writeWeights(preset);
        refreshSpawnOptions();
      };
      for (const dimension of dimensions) {
        panel.querySelector<HTMLInputElement>(`#weight-${dimension}`)!.oninput = () => {
          profileSelect.value = 'custom';
          readWeights();
          refreshSpawnOptions();
        };
      }
      refreshSpawnOptions();
      panel.querySelector<HTMLButtonElement>('[data-action="random"]')!.onclick = () => {
        seedInput.value = String(randomSeed());
        refreshSpawnOptions(spawnSelect.value);
      };
      seedInput.onchange = () => refreshSpawnOptions(spawnSelect.value);
      panel.querySelector<HTMLButtonElement>('[data-action="import"]')!.onclick = () => {
        const value = Number(panel.querySelector<HTMLInputElement>('#seed-import')!.value.trim());
        if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
          message.textContent = 'Enter a valid unsigned 32-bit seed.';
          return;
        }
        seedInput.value = String(value);
        refreshSpawnOptions(spawnSelect.value);
        message.textContent = 'Seed imported.';
      };
      panel.querySelector<HTMLButtonElement>('[data-action="export"]')!.onclick = async () => {
        const value = Number(seedInput.value);
        if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
          message.textContent = 'Enter a valid unsigned 32-bit seed first.';
          return;
        }
        try {
          await navigator.clipboard.writeText(String(value));
          message.textContent = 'Seed copied. The seed also determines the surrounding communities and available starting plots.';
        } catch {
          message.textContent = 'Clipboard unavailable. Copy the seed from the field.';
          seedInput.focus();
          seedInput.select();
        }
      };
      panel.querySelector<HTMLButtonElement>('[data-action="start"]')!.onclick = () => {
        const value = Number(seedInput.value);
        if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
          message.textContent = 'Enter a valid unsigned 32-bit seed.';
          return;
        }
        root.remove();
        resolve({ mode: 'new', seed: value >>> 0, spawnId: spawnSelect.value || 'graft-yard' });
      };
    };

    const renderSettings = () => {
      const current = readTextScale();
      panel.innerHTML = `
        <button class="menu-back" data-action="back">← Main menu</button>
        <p class="menu-eyebrow">Accessibility</p>
        <h2>Settings</h2>
        <label class="menu-label" for="text-scale">Interface text size <output id="text-scale-value">${Math.round(current * 100)}%</output></label>
        <input id="text-scale" class="menu-range" type="range" min="80" max="150" step="5" value="${Math.round(current * 100)}" />
        <p class="menu-info">This setting is saved in this browser. More control and accessibility options will be added as their systems are implemented.</p>
      `;
      panel.querySelector<HTMLButtonElement>('[data-action="back"]')!.onclick = renderHome;
      const range = panel.querySelector<HTMLInputElement>('#text-scale')!;
      const output = panel.querySelector<HTMLOutputElement>('#text-scale-value')!;
      range.oninput = () => {
        output.value = `${range.value}%`;
        applyTextScale(Number(range.value) / 100);
      };
    };

    renderHome();
  });
}


export function showPauseMenu(onSave: () => boolean): Promise<'resume' | 'title'> {
  return new Promise((resolve) => {
    const root = element('div', 'menu-screen pause-screen');
    const panel = element('section', 'menu-panel');
    panel.innerHTML = `
      <p class="menu-eyebrow">Game paused</p>
      <h2>Pause</h2>
      <div class="menu-actions">
        <button class="menu-primary" data-action="resume">Resume</button>
        <button data-action="save">Save Game</button>
        <button data-action="title">Save & Return to Title</button>
      </div>
      <p class="menu-message" aria-live="polite"></p>
    `;
    root.appendChild(panel);
    document.body.appendChild(root);
    panel.querySelector<HTMLButtonElement>('[data-action="resume"]')!.onclick = () => { root.remove(); resolve('resume'); };
    panel.querySelector<HTMLButtonElement>('[data-action="save"]')!.onclick = () => {
      const ok = onSave();
      panel.querySelector<HTMLElement>('.menu-message')!.textContent = ok ? 'Game saved.' : 'Save failed. Browser storage may be full or unavailable.';
    };
    panel.querySelector<HTMLButtonElement>('[data-action="title"]')!.onclick = () => {
      if (!onSave()) {
        panel.querySelector<HTMLElement>('.menu-message')!.textContent = 'Save failed. The game has not been closed.';
        return;
      }
      root.remove(); resolve('title');
    };
  });
}
