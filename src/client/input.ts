// Keyboard and mouse. Keys are remappable: every control goes through KEYMAP,
// which is saved in the browser (a settings screen to change it comes later).

export type Control =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'run'
  | 'handbrake'
  | 'turnLeft'
  | 'turnRight'
  | 'interact'
  | 'inspect'
  | 'survey'
  | 'notebook'
  | 'inventory'
  | 'tow'
  | 'menu'
  | 'circuitSource'
  | 'circuitTarget'
  | 'circuitConnect'
  | 'buildMode'
  | 'buildPlace'
  | 'buildDismantle'
  | 'buildRepair'
  | 'buildPartNext'
  | 'buildPartPrevious'
  | 'buildRepairPart'
  | 'buildRemovePart'
  | 'buildReplacePart'
  | 'buildRotateLeft'
  | 'buildRotateRight'
  | 'buildPiece1'
  | 'buildPiece2'
  | 'buildPiece3'
  | 'buildPiece4';

export const DEFAULT_KEYMAP: Record<Control, string[]> = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA'],
  right: ['KeyD'],
  run: ['ShiftLeft', 'ShiftRight'],
  handbrake: ['Space'],
  turnLeft: ['ArrowLeft'],
  turnRight: ['ArrowRight'],
  interact: ['KeyE'],
  inspect: ['KeyF'],
  survey: ['KeyV'],
  notebook: ['Tab'],
  inventory: ['KeyI'],
  tow: ['KeyR'],
  menu: ['Escape'],
  circuitSource: ['KeyQ'],
  circuitTarget: ['KeyG'],
  circuitConnect: ['KeyH'],
  buildMode: ['KeyB'],
  buildPlace: ['KeyP'],
  buildDismantle: ['KeyX'],
  buildRepair: ['KeyU'],
  buildPartNext: ['KeyN'],
  buildPartPrevious: ['KeyM'],
  buildRepairPart: ['KeyL'],
  buildRemovePart: ['KeyK'],
  buildReplacePart: ['KeyJ'],
  buildRotateLeft: ['KeyZ'],
  buildRotateRight: ['KeyC'],
  buildPiece1: ['Digit1'],
  buildPiece2: ['Digit2'],
  buildPiece3: ['Digit3'],
  buildPiece4: ['Digit4'],
};

const STORAGE_KEY = 'makedo.keymap.v1';

function loadKeymap(): Record<Control, string[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_KEYMAP, ...JSON.parse(raw) };
  } catch {
    // Storage blocked or broken: use the defaults.
  }
  return { ...DEFAULT_KEYMAP };
}

export class Input {
  keymap = loadKeymap();
  private down = new Set<string>();
  private pressedNow = new Set<string>();
  /** Mouse movement since the last frame, in pixels. */
  mouseDX = 0;
  mouseDY = 0;
  locked = false;

  constructor(canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      // Stop Tab moving focus and arrows scrolling the page.
      if (this.isBound(e.code)) e.preventDefault();
      if (!e.repeat) this.pressedNow.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());

    canvas.addEventListener('click', () => {
      if (!this.locked) canvas.requestPointerLock?.();
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
  }

  private isBound(code: string) {
    return Object.values(this.keymap).some((keys) => keys.includes(code));
  }

  held(c: Control): boolean {
    return this.keymap[c].some((k) => this.down.has(k));
  }

  /** True once, on the frame the key went down. */
  pressed(c: Control): boolean {
    return this.keymap[c].some((k) => this.pressedNow.has(k));
  }

  /** Call at the end of every frame. */
  endFrame() {
    this.pressedNow.clear();
  }

  /** A short label for the first key bound to a control, e.g. "E". */
  label(c: Control): string {
    const code = this.keymap[c][0] ?? '?';
    return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/(Left|Right)$/, '') || code;
  }

  /** Read and reset the mouse movement. */
  takeMouse() {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }
}
