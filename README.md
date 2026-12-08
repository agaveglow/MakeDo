# Make Do (prototype 0.1: "Get it running")

You start in an empty yard on the edge of Graft with a dead box-van rig and a wreck field behind it.
You can walk around, explore Graft, collect loose salvage, recover reusable components from wrecks, and rebuild the van at the yard's mechanical workbench.

## Run it

You need Node.js (already installed). In this folder:

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:5173 in your browser and click the page to start. Progress is saved in this browser automatically every 10 seconds and when the page is closed; reopening the game restores the saved world.

- **W A S D** walk, **Shift** run, **mouse** or **← →** look, **Esc** frees the mouse.
- **E** collects a nearby salvage pile, gets you in or out of the van, or uses the nearby workbench. At the workbench, recovered parts and modules can be fitted or swapped; with no recovered item carried, installed components can be removed. **F** recovers one wheel, engine, gearbox, body shell or small service part from the nearest wreck. The HUD tracks materials and lists recovered items. Driving: **W** accelerate, **S** brake then reverse, **A D** steer, **Space** handbrake.
- Towing: back the van up to the front of a stranded rig (within 4.5 m), get out, stand by the van's back or the rig's front and press **R** to hook up the rope. **R** again unhooks it. Towing caps you at 27 mph and doubles fuel use.
- `npm run check` checks the code for type errors; `npm run test:electronics` runs circuit-solver regression checks; `npm run build` runs the type check and creates the production bundle.
- GitHub Actions runs both checks on pushes to the development branch and pull requests to `main`.
- Browser saves use local storage on this device and browser. Clearing site data removes the save; saves do not yet sync between devices. Save format v6 stores salvage, recovered vehicle modules, the electronics circuit and generator fuel/state; v3–v5 saves migrate automatically.

## Developer testing shortcut

For quick driving tests without completing the repair loop, use the browser console (F12):
`__makedo.sim.debugRepair('van')`

## Where things are

- `src/sim/`: the game rules (no drawing). `world/garageStreet.ts` is the hand-built map, `world/rigs.ts` the starting van and wrecks, `rig.ts` works out how a rig drives from its parts, `data/modules.ts` lists frames, engines, bodies, wheels, parts and mods.
- `src/client/`: the 3D view, controls and HUD. `rigView.ts` draws a rig from its parts; `palette.ts` holds the Clear Line colours and time of day.

For testing in the browser console: `__makedo.sim.state` shows the game state, `__makedo.look(yaw, pitch)` turns the camera.


### Electronics bench

Collect loose electronic components and fuel cans, then use the electronics bench and generator in the yard:

- **E** fits the next component: 12 V battery, toggle switch, 50 mA fuse, 470 Ω resistor and indicator LED. Each costs one recovered component from the salvage stock.
- **Q** selects the source component; **G** selects the target component.
- **H** connects the first free terminals on the selected pair. Press **H** again on the same pair to remove that wire.
- **E** toggles the selected switch, changes the selected resistor between 47 Ω, 470 Ω and 1 kΩ, or replaces a blown fuse (one spare component required).
- **F** tests continuity, switch state, LED polarity, battery charge, current limiting and fuse protection.

A complete working circuit is a closed loop from battery positive, through the switch, fuse, resistor and LED, back to battery negative. The circuit and its wiring persist in the v5 save.

### Generator and battery charging

- Collect the two fuel cans beside the salvaged generator.
- Press **E** at the generator to start or stop it. Each can provides two in-game hours of runtime.
- While running, the generator charges the electronics-board battery. A circuit left powered slowly drains its battery; the generator can replenish it.
- The generator stops automatically when its fuel is exhausted or the board battery is full.

See [the electronics and generator playtest checklist](docs/electronics-playtest-checklist.md) for the full build, wiring, fault and charging sequence.

### Wreck salvage

Stand beside a wreck and press **F** to recover one component at a time. Available wheels, engines, gearboxes and body shells are recovered before small service parts. Wheel recovery retains the original corner position. Batteries, exhaust sections, brake pads and calipers keep their condition data. Stripped wrecks retain their missing-component state in the v4 local save. At the workbench, fit or swap recovered modules and service parts onto your player-owned rig.
