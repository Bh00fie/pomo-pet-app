# Redesign prototype

The new look picked for the app on 26 December 2026: a 3D glass tank that lies flat, with layers of coloured sand, plants and fifteen kinds of animals. You drag it to look all the way round.

![Three phone screens: a finished session, the tank turned to one side, and adding squares](preview.png)

**This is a web prototype. Nothing here is in the app yet, and it has not run on an iPhone.**

To open it, serve this folder and visit the address it prints. It loads three.js and one font from the internet.

```bash
npx serve docs/redesign
```

## The rules it follows

- **The clock is the only timer.** Nothing in the tank counts down. An earlier version placed a rock round the edge each minute, and that was dropped because the clock already says how much is left.
- **You look from outside.** Dragging turns the tank 360 degrees, and it stays about the same size on screen while it turns. There is no view from inside.
- **A tank is a list of squares.** Glass goes only round the outside, so any joined shape works, such as an S or a ring. New squares go on the outside and everything already in the tank stays where it is.
- **Fish follow a route through the middle of the squares**, so they never touch the glass. This was checked on 2,000 random shapes of 2 to 20 squares.
- **The animals are chubby toys with big eyes.** Each species has its own body and marks, wide enough to recognise from above. They change shape as they grow: a clownfish has one band as a Fry, two as a Juvenile and three as an Elder.
- **Every species has its own size.** `LONG` in `creatures.js` holds one number for each: how long it is when full grown, in the order of real life, from the Coral Tetra (.34) to the Ocean Whale (1.25). The gaps are squeezed, because a real whale is over a hundred clownfish long and the small ones still have to show up on a phone. A Fry is .55 of the full length and a Juvenile .77, so even a baby shark (.56) is longer than any clownfish (.42).
- **Big animals fit in narrow tanks.** The body bends round a corner, and wide animals keep closer to the middle. In 80 random shapes, no part of the six biggest went through the glass.
- **Every species lives at its own depth.** The crab walks on the sand, the stingray and octopus stay low, and the shark swims at the top with its fin out of the water. When a small one meets a big one it goes over or under it.
- **Leaving early turns the water cloudy** and makes one fish unwell, the same rule the app has now. An unwell fish goes grey and gets droopy eyes.

## The files

| File | What it does |
| --- | --- |
| `shape.js` | The list of squares: the outline, the route the fish take, and where a new square can go |
| `creatures.js` | The tools for making an animal, the size of each species, and the app's five fish. Each fish is a record of numbers and is drawn as a single shape |
| `friends.js` | Ten more: seahorse, crab, axolotl, puffer, angler, jellyfish, octopus, turtle, stingray and whale |
| `plants.js` | The plants, and small textures for the sand and the egg |
| `tank.js` | The scene: sand, glass, decorations, animals, camera |
| `page.js` | The phone, its buttons and the grid for drawing a shape |

## Before building it in the app

The app draws its tank in 2D with Skia. The parked `explore/3d-aquarium` branch showed that 3D works in Expo Go, but it adds about 44% more JavaScript and nobody has measured heat or battery on a phone. Try one full session on an iPhone first.
