# Make Do (prototype 0.1: "Get it running")

You start in an empty yard on the edge of Graft with a dead box-van rig and a wreck field behind it.
You can walk around, explore Graft, collect loose salvage from the yard and wreck field, and inspect the dead box-van rig (the dash tells you why it won't start).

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
- **E** collects a nearby salvage pile, or gets you in (and out of) your van when no pile is in reach. Scrap, timber and components are tracked in the top-left inventory. Driving: **W** accelerate, **S** brake then reverse, **A D** steer, **Space** handbrake.
- Towing: back the van up to the front of a stranded rig (within 4.5 m), get out, stand by the van's back or the rig's front and press **R** to hook up the rope. **R** again unhooks it. Towing caps you at 27 mph and doubles fuel use.
- `npm run check` checks the code for type errors.
- Browser saves use local storage on this device and browser. Clearing site data removes the save; saves do not yet sync between devices. Save format v3 includes collected salvage, inventory and recovered vehicle parts.

## Testing shortcut

Until the repair is built, you can fix the van from the browser console (F12) to try driving:
`__makedo.sim.debugRepair('van')`

## Where things are

- `src/sim/`: the game rules (no drawing). `world/garageStreet.ts` is the hand-built map, `world/rigs.ts` the starting van and wrecks, `rig.ts` works out how a rig drives from its parts, `data/modules.ts` lists frames, engines, bodies, wheels, parts and mods.
- `src/client/`: the 3D view, controls and HUD. `rigView.ts` draws a rig from its parts; `palette.ts` holds the Clear Line colours and time of day.

For testing in the browser console: `__makedo.sim.state` shows the game state, `__makedo.look(yaw, pitch)` turns the camera.


### Wreck salvage

Stand beside a wreck and press **F** to strip one recoverable small part. Batteries, exhaust sections, brake pads and calipers are recovered with their condition data intact and added to the parts count in the HUD. Each part can only be removed once; stripped wrecks retain their missing-part state in the version 3 local save. Recovered parts are groundwork for the later workbench fitting system.
