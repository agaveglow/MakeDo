# Make Do

Make Do is a seeded survival, repair and settlement-building prototype set in a fictional Yorkshire-inspired region. The current playable foundation focuses on exploring the region, finding people, getting a DIY vehicle running and establishing the first player crew.

## Run it locally

Requirements: Node.js.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

Useful checks:

```powershell
npm run check
npm run build
```

## Current prototype features

- **Main menu:** New Game, Continue, Load Game and Settings.
- **Seeded worlds:** enter, randomise, import or copy a numeric world seed. The same seed generates the same regional layout.
- **Starting plots:** choose a specific location or use weighted recommendations. Presets include balanced, safer, resource-focused, better access and closer community; custom sliders weight safety, resources, access and community.
- **Regional exploration:** Graft plus five generated communities and a lone roadside traveller. Residents are spread around the region rather than concentrated in Graft.
- **NPC recruitment:** approach an eligible resident and press **E**. Recruited people join the crew and follow the player. Their membership is saved with the world.
- **Save and pause:** autosave to browser storage every 60 seconds and when leaving the page. The pause menu supports manual save and save-and-return-to-title.
- **DIY vehicles:** inspect and drive assembled rigs, with towing and vehicle condition systems.
- **Clear Line presentation:** low-poly forms, flat pastel palette and outlined shapes.

## Controls

| Control | Action |
|---|---|
| W A S D | Walk / drive |
| Shift | Run |
| Mouse | Look around |
| Left / Right arrows | Turn camera |
| E | Recruit a nearby NPC, or enter / exit a player vehicle |
| R | Hook up / unhook a tow rope |
| Space | Handbrake |
| Esc | Pause / free mouse |

When driving, W accelerates, S brakes then reverses, and A/D steer.

## Current limitations

This is still a development prototype, not a complete survival or settlement game.

- Recruited NPCs currently follow the player. Job assignment, settlement construction, independent NPC schedules, relationships and recruitment dialogue are not implemented yet.
- The generated region uses seeded settlement sites, tracks and landscape dressing; it is not yet a fully simulated procedural terrain.
- Save data is stored in the current browser's local storage. Save-file export/import and cloud saves are not implemented.
- The Mods menu is a placeholder; mod loading is not implemented.
- Settings currently include interface text scaling. Full key remapping and mobile touch controls are not yet exposed in the game UI.
- There is no automated test suite or configured GitHub Actions build check at present.

## Playtest preparation

Use the checklist in [docs/PLAYTEST_CHECKLIST.md](docs/PLAYTEST_CHECKLIST.md) to record what works, what breaks and what needs balancing. A local build and hands-on browser playtest are still required before treating this milestone as verified.

## Project structure

- `src/sim/`: simulation rules, state, vehicle systems and world generation.
- `src/sim/world/`: authored Graft area and seeded regional generation.
- `src/client/`: Three.js rendering, controls, HUD, menus and styling.
