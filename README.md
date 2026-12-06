# Make Do (prototype 0.1)

## Run it

You need Node.js (already installed). In this folder:

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:5173 in your browser and click the page to start.

- **W A S D** walk, **Shift** run, **mouse** or **← →** look, **Esc** frees the mouse.
- **E** next to the van gets you in (and out). Driving: **W** accelerate, **S** brake then reverse, **A D** steer, **Space** handbrake.
- Towing: back the van up to the front of a stranded car (within 4.5 m), get out, stand by the van's back or the car's front and press **R** to hook up the rope. **R** there again unhooks it. Towing caps you at 27 mph and doubles fuel use.
- `npm run check` checks the code for type errors.

## Where things are

- `src/sim/`: the game rules (no drawing). `world/garageStreet.ts` is the hand-built street; `data/` holds vehicles and stations as data.
- `src/client/`: the 3D view, controls and HUD. `palette.ts` holds the Clear Line colours and time of day.

For testing in the browser console: `__makedo.sim.state` shows the game state, `__makedo.look(yaw, pitch)` turns the camera.
