# Make Do — Playtest Checklist

This checklist covers the current regional prototype. Record the seed, starting location, browser and result for any issue.

## 1. Install and launch

- [ ] Run `npm install` from the project root.
- [ ] Run `npm run check`; record any TypeScript errors.
- [ ] Run `npm run build`; confirm Vite produces a production build.
- [ ] Run `npm run dev` and open the local URL.
- [ ] Confirm the main menu appears without console errors.

## 2. Main menu and saves

- [ ] New Game opens world setup.
- [ ] Random seed produces a valid unsigned 32-bit number.
- [ ] Copy seed copies the displayed value.
- [ ] Import accepts a valid seed and rejects invalid input.
- [ ] Continue is disabled without an autosave and loads it when present.
- [ ] Load Game is disabled without a manual save and loads it when present.
- [ ] Pause menu opens with Escape.
- [ ] Resume returns to play.
- [ ] Save Game creates a manual save.
- [ ] Save & Return to Title saves before returning.
- [ ] Refreshing or reopening the game restores the latest autosave.

## 3. Seed and starting location

- [ ] Start two new games with the same seed and confirm the same regional names and layout.
- [ ] Change the seed and confirm the generated region changes.
- [ ] Try each starting preference preset and confirm the recommendation updates.
- [ ] Change each custom weight and confirm the recommendation recalculates.
- [ ] Override the recommendation using the starting-location dropdown.
- [ ] Start at Graft and each remote plot; confirm the player, plot and van appear at the selected location.
- [ ] Confirm the Graft wreck field remains available from remote starts.

## 4. Region and NPCs

- [ ] Visit each generated community and confirm its buildings, sign and residents are present.
- [ ] Check that hills do not obscure settlement buildings or starting plots.
- [ ] Approach a recruitable NPC and confirm the E prompt names the person and profession.
- [ ] Press E and confirm the NPC joins the crew.
- [ ] Walk away and confirm the recruited NPC follows.
- [ ] Drive away and confirm the recruited NPC catches up.
- [ ] Confirm the crew count and names update.
- [ ] Save, reload and confirm recruited status and crew membership persist.
- [ ] Confirm a recruited NPC cannot be recruited a second time.

## 5. Vehicle and existing interactions

- [ ] Enter and exit the player van.
- [ ] Confirm the dashboard, speed and fuel display while driving.
- [ ] Confirm the vehicle does not move when its condition prevents it.
- [ ] Test towing, including hook-up, driving with a tow and unhooking.
- [ ] Confirm pause and save still work while driving.

## 6. Issue recording

For each issue, record:

- Seed and starting location.
- Steps to reproduce.
- Expected result.
- Actual result.
- Browser console error, if any.
- Screenshot or short recording, where useful.

## Known exclusions

The current prototype does not yet include full settlement construction, NPC job assignment, NPC daily routines, save-file export/import, mod loading or a mobile touch-control interface. Do not record these as regressions; they are unfinished systems.
