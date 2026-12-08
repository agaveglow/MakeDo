// The 3D client: draws the sim's state and sends it actions. No game rules here.

import * as THREE from 'three';
import { rigStats, type RigProblem } from '../sim/rig';
import { MODULES, PARTS } from '../sim/data/modules';
import { RULES, Sim, clockParts } from '../sim/sim';
import { createSave, LEGACY_SAVE_KEYS, parseSave, SAVE_KEY } from '../sim/save';
import type { GameState } from '../sim/types';
import { shared } from './clearLine';
import { Input } from './input';
import { lightingAt } from './palette';
import { RopeView } from './rope';
import { buildRig } from './rigView';
import { buildCircuitView, disposeCircuitView } from './circuitView';
import { buildWorldView, personObject } from './worldView';

const SEED = 1;
const MPH = 2.237; // m/s to miles per hour
function circuitVisualSignature(board: GameState['circuit']): string {
  return JSON.stringify({
    components: board.components.map((part) => ({
      id: part.id,
      kind: part.kind,
      condition: part.condition,
      chargePercent: Math.round((part.charge ?? 0) * 100),
      resistanceOhms: part.resistanceOhms,
      closed: part.closed,
    })),
    connections: board.connections,
    sourceIndex: board.sourceIndex,
    targetIndex: board.targetIndex,
    test: board.lastTest ? { status: board.lastTest.status, message: board.lastTest.message } : null,
  });
}


/** What the dashboard says about each problem the sim reports. Order: most serious first. */
const PROBLEM_TEXT: Record<RigProblem, string> = {
  noEngine: 'there is no engine',
  noDrivetrain: 'there is no gearbox',
  batteryMissing: 'no battery',
  batteryFlat: 'the battery is flat (just a click)',
  tankEmpty: 'the tank is empty',
  wheelMissing: 'a wheel is missing',
  wheelWontFit: "a wheel doesn't fit the hub",
  brakesSeized: 'a brake is seized on',
  brakesWorn: 'the brakes are metal on metal',
  exhaustHoled: 'the exhaust is blowing',
  exhaustMissing: 'no exhaust',
};

async function start() {
  // Make sure the sign font is ready before signs are painted.
  try {
    await Promise.race([
      document.fonts.load('700 64px "Josefin Sans"'),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch {
    // Fall back to the default font.
  }

  let savedState: GameState | undefined;
  try {
    const current = localStorage.getItem(SAVE_KEY);
    savedState = current ? parseSave(current)?.state : undefined;
    if (!savedState) {
      for (const key of LEGACY_SAVE_KEYS) {
        const legacy = localStorage.getItem(key);
        savedState = legacy ? parseSave(legacy)?.state : undefined;
        if (savedState) break;
      }
    }
  } catch {
    // Storage can be disabled or full; the game remains playable without it.
  }
  const sim = await Sim.create(savedState?.world.seed ?? SEED, savedState);
  const app = document.getElementById('app')!;

  // ── Renderer, scene, camera ───────────────────────────────
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  app.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xdceff0, shared.uFogNear.value, shared.uFogFar.value);
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 600);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const view = buildWorldView(sim.state.world);
  scene.add(view.root);
  const generatorLampMaterial = new THREE.MeshStandardMaterial({
    color: sim.state.generator.running ? 0x39a9b5 : 0x96533f,
    emissive: sim.state.generator.running ? 0x39a9b5 : 0x301b1a,
    emissiveIntensity: 0.8,
  });
  const generatorLamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), generatorLampMaterial);
  generatorLamp.position.set(62.58, 0.98, -22.82);
  scene.add(generatorLamp);
  let generatorRunningVisual = sim.state.generator.running;
  let circuitView = buildCircuitView(sim.state.circuit);
  scene.add(circuitView);
  let circuitSignature = circuitVisualSignature(sim.state.circuit);

  // Sign boards are plain textured planes; collect their materials to tint at night.
  const signMats: THREE.MeshBasicMaterial[] = [];
  view.root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial) signMats.push(o.material);
  });

  const playerObj = personObject('terracotta');
  scene.add(playerObj);

  // ── HUD ───────────────────────────────────────────────────
  const input = new Input(renderer.domElement);
  const k = (c: Parameters<Input['label']>[0]) => `<kbd>${input.label(c)}</kbd>`;
  const hud = document.createElement('div');
  hud.className = 'hud';
  hud.innerHTML = `
    <div class="clock panel"><span class="day heading"></span><span class="time"></span><span class="mood"></span></div>
    <div class="place panel"></div>
    <div class="inventory panel">Materials: <span class="inventory-count"></span><span class="parts-count"></span></div>
    <div class="survey-readout panel hidden"></div>
    <div class="help panel walk-help">
      ${k('forward')}${k('left')}${k('back')}${k('right')} walk &nbsp; ${k('run')} run &nbsp;
      <kbd>V</kbd> survey area &nbsp; mouse or <kbd>←</kbd><kbd>→</kbd> look &nbsp; <kbd>Esc</kbd> free the mouse
    </div>
    <div class="help panel drive-help hidden">
      ${k('forward')} accelerate &nbsp; ${k('back')} brake / reverse &nbsp; ${k('left')}${k('right')} steer &nbsp;
      ${k('handbrake')} handbrake &nbsp; mouse to look back<br>Towing: get out, stand at the back of the van, ${k('tow')} hooks up the rope
    </div>
    <div class="prompt panel hidden"></div>
    <div class="dash panel hidden">
      <div class="speed"><span class="mph"></span><span class="unit">mph</span></div>
      <div class="fuel"><span class="fuel-label">Fuel</span><div class="fuel-bar"><div class="fuel-fill"></div></div><span class="fuel-text"></span></div>
      <div class="warn hidden"></div>
      <div class="towing hidden">&#9650; Towing: max 27 mph, double fuel</div>
    </div>
    <div class="click-to-play panel">
      <h1>Make Do</h1>
      <p>Get it running &middot; an empty yard on the edge of Graft &middot; prototype 0.1</p>
      <p><b>Click to start</b></p>
    </div>
  `;
  document.body.appendChild(hud);
  const q = (sel: string) => hud.querySelector(sel) as HTMLElement;
  const elDay = q('.day');
  const elTime = q('.time');
  const elMood = q('.mood');
  const elPlace = q('.place');
  const elInventory = q('.inventory-count');
  const elParts = q('.parts-count');
  const elSurvey = q('.survey-readout');
  let lastSurveyId = '';
  const elClick = q('.click-to-play');
  const elWalkHelp = q('.walk-help');
  const elDriveHelp = q('.drive-help');
  const elPrompt = q('.prompt');
  const elDash = q('.dash');
  const elMph = q('.mph');
  const elFuelFill = q('.fuel-fill');
  const elFuelText = q('.fuel-text');
  const elTowing = q('.towing');
  const elWarn = q('.warn');
  const rope = new RopeView(scene);

  // Name labels over people, shown when you're close.
  const labels = view.npcs.map(({ npc }) => {
    const el = document.createElement('div');
    el.className = 'label panel hidden';
    el.innerHTML = `<div class="name">${npc.name}</div><div class="role">${npc.role}</div>`;
    hud.appendChild(el);
    return el;
  });

  // ── Camera ────────────────────────────────────────────────
  let camYaw = sim.state.player.rot; // camera sits behind the player to start
  let camPitch = 0.32;
  let camDist = 6;
  let zoomDistance = 6;
  // Mouse wheel provides a deliberate inspection zoom without changing movement speed.
  renderer.domElement.addEventListener('wheel', (event) => {
    event.preventDefault();
    zoomDistance = THREE.MathUtils.clamp(zoomDistance + Math.sign(event.deltaY) * 0.8, 1.15, 14);
  }, { passive: false });
  let lastMouseLook = -1e9; // when the player last looked around with the mouse
  const MOUSE_SENS = 0.0028;
  const raycaster = new THREE.Raycaster();

  // ── Main loop ─────────────────────────────────────────────
  let last = performance.now();
  let lastSave = last;
  let acc = 0;
  let lastPlace = '';
  let lastPrompt = '';
  const target = new THREE.Vector3();
  const wanted = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const p = sim.state.player;
    const driving = p.inVehicle ? sim.vehicle(p.inVehicle) : undefined;

    // Look around.
    const m = input.takeMouse();
    if (m.dx !== 0 || m.dy !== 0) lastMouseLook = now;
    camYaw -= m.dx * MOUSE_SENS;
    camPitch = Math.max(-0.15, Math.min(1.2, camPitch + m.dy * MOUSE_SENS));
    if (input.held('turnLeft')) camYaw += 2.2 * dt;
    if (input.held('turnRight')) camYaw -= 2.2 * dt;

    // Controls: walking moves relative to the camera; driving uses the pedals and wheel.
    const ax = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    const az = (input.held('forward') ? 1 : 0) - (input.held('back') ? 1 : 0);
    if (driving) {
      sim.send({ type: 'move', dirX: 0, dirZ: 0, run: false });
      sim.send({ type: 'drive', throttle: az, steer: ax, handbrake: input.held('handbrake') });
    } else {
      const fwdX = Math.sin(camYaw);
      const fwdZ = Math.cos(camYaw);
      sim.send({
        type: 'move',
        dirX: fwdX * az - fwdZ * ax,
        dirZ: fwdZ * az + fwdX * ax,
        run: input.held('run'),
      });
    }
    if (input.pressed('interact')) sim.send({ type: 'interact' });
    if (input.pressed('inspect')) sim.send({ type: 'inspect' });
    if (input.pressed('survey')) sim.send({ type: 'survey' });
    if (input.pressed('tow')) sim.send({ type: 'tow' });
    if (input.pressed('circuitSource')) sim.send({ type: 'circuitSource' });
    if (input.pressed('circuitTarget')) sim.send({ type: 'circuitTarget' });
    if (input.pressed('circuitConnect')) sim.send({ type: 'circuitConnect' });
    input.endFrame();

    // Run the sim in fixed steps so it behaves the same on any machine.
    acc += dt;
    while (acc >= RULES.dt) {
      sim.step();
      acc -= RULES.dt;
    }
    if (sim.state.generator.running !== generatorRunningVisual) {
      generatorLampMaterial.color.set(sim.state.generator.running ? 0x39a9b5 : 0x96533f);
      generatorLampMaterial.emissive.set(sim.state.generator.running ? 0x39a9b5 : 0x301b1a);
      generatorRunningVisual = sim.state.generator.running;
    }
    const nextCircuitSignature = circuitVisualSignature(sim.state.circuit);
    if (nextCircuitSignature !== circuitSignature) {
      scene.remove(circuitView);
      disposeCircuitView(circuitView);
      circuitView = buildCircuitView(sim.state.circuit);
      scene.add(circuitView);
      circuitSignature = nextCircuitSignature;
    }

    // Save the complete simulation snapshot periodically. A page-hide save
    // below catches the final few seconds when the player closes the tab.
    if (now - lastSave >= 10_000) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(createSave(sim.state)));
        lastSave = now;
      } catch {
        // A full or unavailable storage area must never stop the game loop.
      }
    }

    const surveys = sim.state.surveys;
    const latestSurvey = surveys[surveys.length - 1];
    if (latestSurvey && latestSurvey.id !== lastSurveyId) {
      lastSurveyId = latestSurvey.id;
      const counts = latestSurvey.findings.reduce<Record<string, number>>((acc, finding) => {
        acc[finding.kind] = (acc[finding.kind] ?? 0) + 1;
        return acc;
      }, {});
      const summary = Object.entries(counts).map(([kind, count]) => `${count} ${kind}`).join(' · ');
      elSurvey.textContent = `SURVEY COMPLETE · ${latestSurvey.findings.length} RETURNS\\n${summary || 'No detectable signatures in range'}`;
      elSurvey.classList.remove('hidden');
    }
    // Collected piles disappear from the world but remain in the save state.
    for (const item of view.salvage) item.object.visible = !item.pile.depleted;

    // Vehicles.
    for (const vv of view.vehicles) {
      const v = vv.vehicle;
      if (vv.rev !== v.rev) {
        // A part or module was swapped: redraw this rig from its new parts.
        view.root.remove(vv.object);
        Object.assign(vv, buildRig(v));
        view.root.add(vv.object);
      }
      vv.object.position.set(v.x, 0, v.z);
      vv.object.rotation.y = v.rot;
      const lock = -(v.steer ?? 0) * rigStats(v).maxSteer;
      for (const w of vv.frontWheels) w.rotation.y = lock;
    }
    rope.update(sim);

    // Player figure, with a little walking bob. Hidden while driving.
    const inCab = !!p.inVehicle;
    playerObj.visible = !inCab;
    playerObj.position.set(p.x, Math.abs(Math.sin(now / 140)) * Math.min(1, p.speed / 4) * 0.06, p.z);
    playerObj.rotation.y = p.rot;

    // Camera. Driving: further back, and swings in behind the vehicle
    // unless you've just looked around with the mouse.
    const camMax = inCab ? 9.5 : zoomDistance;
    if (driving && now - lastMouseLook > 1200) {
      const behind = (driving.speed ?? 0) < -0.5 ? driving.rot + Math.PI : driving.rot;
      const diff = Math.atan2(Math.sin(behind - camYaw), Math.cos(behind - camYaw));
      camYaw += diff * Math.min(1, 2.2 * dt);
      camPitch += (0.3 - camPitch) * Math.min(1, 1.5 * dt);
    }
    target.set(p.x, inCab ? 2.0 : 1.55, p.z);
    wanted.set(
      -Math.sin(camYaw) * Math.cos(camPitch),
      Math.sin(camPitch),
      -Math.cos(camYaw) * Math.cos(camPitch),
    );
    raycaster.set(target, wanted);
    raycaster.far = camMax;
    const hit = raycaster.intersectObjects(view.occluders, true)[0];
    const want = hit ? Math.max(1.0, hit.distance - 0.3) : camMax;
    camDist += (want - camDist) * Math.min(1, (want < camDist ? 20 : 4) * dt);
    camera.position.copy(target).addScaledVector(wanted, camDist);
    camera.position.y = Math.max(0.3, camera.position.y);
    camera.lookAt(target);

    // Roofs vanish while you're inside.
    for (const h of view.hideables) {
      const pl = sim.state.world.places.find((x) => x.id === h.placeId);
      const inside = !!pl && Math.abs(p.x - pl.x) <= pl.w / 2 + 0.5 && Math.abs(p.z - pl.z) <= pl.d / 2 + 0.5;
      h.object.visible = !inside;
    }

    // Time of day.
    const clock = clockParts(sim.state.clock);
    const light = lightingAt(clock.hourOfDay);
    shared.uTint.value.copy(light.tint);
    shared.uSunDir.value.copy(light.sunDir);
    shared.uShadow.value = light.shadow;
    shared.uFogColor.value.copy(light.sky);
    (scene.fog as THREE.Fog).color.copy(light.sky);
    renderer.setClearColor(light.sky);
    for (const sm of signMats) sm.color.copy(light.tint);

    // HUD.
    elDay.textContent = `Day ${clock.day}`;
    elTime.textContent = clock.text;
    elMood.textContent = light.name;
    const bag = p.inventory;
    elInventory.textContent = `Scrap ${bag.scrap} · Timber ${bag.timber} · Components ${bag.components} · Fuel ${bag.fuel}`;
    const partNames = bag.parts.slice(0, 2).map((part) => PARTS[part.def].name).join(', ');
    const moduleNames = bag.modules.slice(0, 2).map((item) => MODULES[item.ref.def].name).join(', ');
    const recovered = [
      bag.parts.length ? `Parts: ${partNames}${bag.parts.length > 2 ? ` +${bag.parts.length - 2}` : ''}` : '',
      bag.modules.length ? `Modules: ${moduleNames}${bag.modules.length > 2 ? ` +${bag.modules.length - 2}` : ''}` : '',
      bag.recoveredComponents.length ? `Recovered components: ${bag.recoveredComponents.length}` : '',
    ].filter(Boolean);
    elParts.textContent = recovered.length ? ` · ${recovered.join(' · ')}` : '';
    const placeName = sim.placeAtPlayer()?.name ?? 'Outskirts of Graft';
    if (placeName !== lastPlace) {
      elPlace.textContent = placeName;
      lastPlace = placeName;
    }
    elClick.classList.toggle('hidden', input.locked);
    elWalkHelp.classList.toggle('hidden', inCab);
    elDriveHelp.classList.toggle('hidden', !inCab);

    const hints = sim.hints();
    const promptHtml = hints.map((h) => `<div><kbd>${input.label(h.control)}</kbd> ${h.text}</div>`).join('');
    if (promptHtml !== lastPrompt) {
      elPrompt.innerHTML = promptHtml;
      elPrompt.classList.toggle('hidden', hints.length === 0);
      lastPrompt = promptHtml;
    }

    elDash.classList.toggle('hidden', !driving);
    const towingNow = !!driving && sim.state.tow?.towing === driving.id;
    elTowing.classList.toggle('hidden', !towingNow);
    if (driving) {
      const cap = rigStats(driving).fuelCapacity;
      const fuel = driving.fuel ?? 0;
      elMph.textContent = String(Math.round(Math.abs(driving.speed ?? 0) * MPH));
      elFuelFill.style.width = `${(fuel / cap) * 100}%`;
      elFuelFill.classList.toggle('low', fuel < cap * 0.15);
      elFuelText.textContent = fuel > 0 ? `${fuel.toFixed(1)} / ${cap} cans` : 'Empty';
      const check = sim.rigCheck(driving.id);
      const why = check.problems.map((x) => PROBLEM_TEXT[x]).filter(Boolean);
      const warn = !check.starts ? `Won't start: ${why[0] ?? 'something is wrong'}`
        : !check.rolls ? `Won't budge: ${why[0] ?? 'something is wrong'}`
        : why.length ? `Running rough: ${why[0]}` : '';
      if (elWarn.textContent !== warn) elWarn.textContent = warn;
      elWarn.classList.toggle('hidden', !warn);
    }

    // NPC labels within 9 m, placed above their heads on screen.
    view.npcs.forEach(({ object }, i) => {
      const el = labels[i];
      const d = Math.hypot(object.position.x - p.x, object.position.z - p.z);
      tmp.set(object.position.x, 2.25, object.position.z).project(camera);
      const onScreen = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
      if (d < 9 && onScreen && !inCab) {
        el.classList.remove('hidden');
        el.style.left = `${((tmp.x + 1) / 2) * window.innerWidth}px`;
        el.style.top = `${((1 - tmp.y) / 2) * window.innerHeight}px`;
      } else {
        el.classList.add('hidden');
      }
    });

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const saveOnExit = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(createSave(sim.state)));
    } catch {
      // Ignore storage failures during shutdown.
    }
  };
  window.addEventListener('pagehide', saveOnExit);

  // Handy for testing in the browser console: __makedo.sim.state
  (window as unknown as { __makedo: unknown }).__makedo = {
    sim,
    camera,
    look: (yaw: number, pitch = camPitch) => {
      camYaw = yaw;
      camPitch = pitch;
    },
  };
}

start();
