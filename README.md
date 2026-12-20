# Neon City: Nightshift

A lightweight third-person city sandbox. Pick one of three characters, explore a four-block city, drive the Comet or Harbor GT, and take on rival bots with three fictional arcade weapons. The optional Nightshift challenge starts at the green marker; defeat five rivals to clear it.

## Run
From the project root:
```sh
python -m http.server 8000 --directory dist
```
Open http://localhost:8000. No dependencies, API keys, account, server-side game logic, or model downloads. Uses WebGL when available and renders the same game in software on Canvas 2D otherwise. The original 2D adventure is also bundled at /frontier/.

## Controls
- WASD or arrow keys: move and drive. Shift: run.
- Drag the view or use Q/E to turn on foot. L: request pointer lock.
- F: enter/exit a car. Space or left click: fire. 1/2/3: equip. R: reload. M: map.
- On touch screens, use the directional pad and action buttons. Drag the view to aim and tap a weapon slot to equip it.

## What makes the bots react?
JavaScript controls patrol, pursuit, firing and retreat using distance, health and line of sight. This is rule-based game AI, not machine learning. The WebGL renderer batches the city geometry; meshes are generated in code. The browser stores only local preferences and a best total.

## Offline Python balance report
```sh
python tools/balance.py
```
The dependency-free script reads the weapon entries from the real game code and compares shots, time and magazine usage against a full-health game bot. It is a tuning check for fictional game rules, not a prediction of match performance.

