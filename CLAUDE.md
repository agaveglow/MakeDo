# Make Do

## What this is
A survival-crafting city builder with a business game at its heart. Each player is dropped alone onto a plot in a fictional, Yorkshire-inspired region about 20 years ahead, as a war winds down (dales, moors, drystone walls, stone market towns, an estuary and old docks; holograms, hackable car computers, drones, military salvage; checkpoints and rationing). Every world is generated from a seed.

Three loops drive everything:
1. **Gather**: scavenge, salvage and harvest in a risky world (weather, ruins, gangs). Riskier places pay better.
2. **Build**: process and craft at powered stations, mod your vehicle, grow your plot from camp to town as NPC settlers move in.
3. **Trade**: run businesses (the garage first). There is **no money**: barter of goods, services and favours (favour ledger, IOU markers, contracts), with fuel cans and charged batteries as the goods everyone accepts, and settlement scrip later.

Other key rules:
- Combat is melee only, never guns: crafted, modular tool-weapons (head, haft, tech mod, finish) that also do real work, plus gadgets (EMP, flash, nets), scrap armour and vehicle ramming. Enemies are NPC gangs, feral dogs and settlement raids. Players only fight each other in lawless zones or agreed duels. Getting downed means waking at base minus some carried loot; never character loss.
- No rent: land is owned outright by players or AI settlements. Every settlement is a small civilisation that stays independent or branches out (trade pacts, alliances, merging, rivalry) depending on how others treat it.
- NPCs run every service from day one; players win customers by beating them on speed, value, quality or specialism. NPC rates are the ceiling for a fair trade.
- Skill is what you sell: six skill families (Vehicles, Electronics, Making, Land, People, Survival), levels 1 to 5, soft cap on total so nobody masters everything.

Full design: "Make Do: Game Design Document v0.1" (Claude Docs): https://claude.ai/artifact/FoXnzNkaD3Kqtz5noFTTVe. The sections "Prototype 0.1", "0.1 numbers", "0.1 content list", "Controls, accessibility and saving" and "Garage loop in detail" are the spec for the first build.
Big picture, business map, town map and hosting roadmap: Whiteboard "Make Do": https://claude.ai/artifact/LXzbvWRXzVrSscQj882R65
Look, setting and screen mockups: "Make Do: Art Direction" canvas: https://claude.ai/artifact/JMPTxku9PnmvgQtXuPERmm (see: Clear Line, Time of day, Inside the garage, In-game HUD, Inspect mode, Fitting, Garage Street near-future Yorkshire, Trade screen, Phone and favour ledger).

## How we work
- The user is the director: they give ideas and decide. Claude is the developer, with room to be creative.
- The user is not an experienced coder. Explain each change in plain words, keep steps small, and say how to run or test the build.
- Use placeholders (simple shapes and blocks, made-up numbers) so building never stalls on art or details.
- Every milestone ends with something playable.
- Brands, car models, parts and places are invented but realistic. They can nod to real makers, with changed names.

## Tech decisions
- Three.js + TypeScript, built with Vite. It's a web build, so it runs in a browser with no installs.
- Look: "Clear Line", inspired by Sable and Moebius comics. Flat unlit colours with no textures, a thin even outline pass on edges, at most one flat shadow tone, and low-poly models. Time of day shifts the whole palette (morning, midday, dusk, night). Palette: sand #EBD9B4, terracotta #D9744A, sage #A9C4A2, teal #3F8C8C, pale sky #DCEFF0, ink #1E1E24, gritstone #D8CDB8, slate #6E7681. UI: 1.5 px lines, flat fills, Josefin Sans headings, Karla body.
- Third-person camera that moves in close for hands-on work (inspect mode orbits one area at a time).
- Physics library (e.g. Rapier) for driving and towing.
- Later: wrap as a Windows app (Electron) for Steam, with Steamworks for lobbies, friends joining and achievements. Test builds go on itch.io first.

## The one architecture rule
All game rules live in one simulation module (`src/sim/`) that has no rendering or DOM code. It takes actions in and gives the world state out. The 3D client (`src/client/`) only draws state and sends actions.
- Single-player: the sim runs in the same process.
- Co-op (later): the sim runs on the host and other players connect to it.
- Dedicated server (later): the same sim runs on its own under Node.
Never put game rules in client code. That rule is what lets multiplayer slot in without a rewrite.

## World generation rule
The world is always built by a generator from a seed (`src/sim/world/`), using a seeded random number generator: never `Math.random()` for anything that shapes the world. In 0.1 the generator ignores the seed and returns the one hand-built street, but everything loads through it, so real generation (0.6) slots in without a rewrite. A saved world = its seed + everything players have changed.

## Data rule
Items, parts, goods, faults, vehicles and recipes are data (JSON or TypeScript tables), not code. Every item has weight, condition and a trade value (internal unit V; 1 fuel can = 10 V). Trades are lists of items/services/favours on each side, balanced by value. That keeps 0.2 onwards (crafting, scavenging, settlements) easy to add.

## Current milestone: 0.1 Garage loop and towing
Scope:
- One hand-built Clear Line street (Garage Street) in Graft, a stone market town: the player's plot with a basic garage already standing (lift, bench, tool wall, parts shelf), Dobson's Motor Factors (NPC parts shop, run by Ada Dobson), Hartley's Garage (NPC rival, Ray Hartley), Nell's café with the job board, a wreck field behind the plot, and a stretch of A-road out of town. Keep the garage as plot + placed stations so building it yourself (0.3) is easy later.
- Walk and drive in third person. Simple, keyboard-friendly car handling. Work van (Brennan Courier) with a tow rope: hook up a stranded car and tow it back (slow and twitchy).
- Jobs don't come to you: you find them on the job board, as stranded cars on the roads, or by being flagged down. Walk-ins and radio call-outs come in later builds.
- Loop: find the job → (fix at the roadside, or tow it to the garage) → diagnose by looking, listening and measuring, clues logged in a job notebook (more skill shows more clues) → offer a trade on the trade screen (balance meter; customer accepts at or under Hartley's rate, may accept up to 20% over depending on reputation, leaves above that) → get the part (buy from Dobson's for goods, or scavenge a used one from the wreck field) → fit it (hold-to-undo bolt groups, torque moment with a green zone) → test drive (fault still there = back to diagnosis) → customer pays in goods (fuel, food, scrap) or a small favour (logged in the favour ledger) → next lead.
- Four faults on two invented cars (Kestrel Hatch, Halden Estate): worn brake pads, slow puncture, blown exhaust, flat battery (the stranded/tow job). Values, rival rates, starting kit, skill and reputation numbers are in the doc's "0.1 numbers" section.
- First 15 minutes: arrive in the van → Nell points to the job board → fix a slow puncture in the street (first trade, paid in fuel) → brake squeal job at the garage → Tomasz's stranded lorry cab on the A-road: jump start fails, tow him in, fit a battery; he owes you a small favour.
- Day = 24 real minutes (1 game hour = 1 real minute); night 20:00 to 06:00, sleeping skips it.
- Controls: WASD, mouse look, E interact (hold to undo/tighten), F inspect mode, Tab notebook, I inventory, R tow hook-up, Esc menu. Accessibility from day one: remappable keys, toggle instead of hold, text size, shape + colour highlights, subtitles, relaxed torque setting.
- Saving: autosave each in-game morning and after each job, plus one manual slot (seed + changes).

Not in 0.1: other businesses, multiplayer, character creation, building, crafting, combat, the scrapyard, the flatbed, training courses, buying cars.

## Later milestones
- 0.2 Scavenging and crafting: resources with weight and carry limits, scavenging sites around town, first hazards (weather, unstable ruins, night), tools as melee weapons and the first scavenger gangs, workbench and forge recipes including the first vehicle mods (roof rack, tow rig, bull bar), save file.
- 0.3 Character and settlement: character creation (backgrounds, skill points, a starting vehicle: ex-army 4x4, panel van, pickup, food van or motorbike and sidecar, each modded via front/roof/rear/body/cabin slots), arriving at an empty plot, build menu filtered by skills, structures and stations, generator and cabling, first NPC settlers, part-time work.
- 0.4 Economy and the workshop: running costs (upkeep, fuel, wages), rival NPC garage, reputation, phone orders, scanner, lathe, welder, next three faults.
- 0.5 Scrapyard, recovery and car flipping: strip wrecks at scale, flatbed truck, rebuilding and making parts, buying/restoring/selling cars.
- 0.6 World seeds: generate the region (terrain, towns, villages, roads, farms, salvage zones, restricted areas, base plots).
- 0.7 Host and join: friends dropped onto random plots in the same world, team up or compete.
- 0.8 The underground: police and papers, shady dealer, heat, impounds, underground reputation, shady hacking.
- Later: settlements growing to towns, wind/solar grids, tech eras, tech mods for tool-weapons, vehicle combat, settlement raids, convoys, the region's recovery phases and world events, relations between settlements, more businesses.
