# The objects, five ways

Five designs for the coral, the plants, the starfish and the cave, made on 27 December 2026 to compare.
Only for choosing: the app does not use this folder.

- `reef.js`, `chubby.js`, `sand.js`, `glass.js`, `sunk.js`: one design each.
- `sculpt.js`: the small sculpting kit they are made with.
- `page.js` and `index.html`: the page to compare them.
- `kit.js`, `tank.js`, `show.js` and the rest: copies of `src/features/tank/web`, changed so that objects can bring their
  own painted colours (`K.fuse`), their own lily pads and their own see-through parts.

Build the page from the root of the repo, then open `index.html`:

```bash
npx esbuild design/objects/page.js --bundle --minify --format=iife --target=safari15 \
  --alias:three=./node_modules/three/build/three.module.js --alias:@=./src --outfile=design/objects/page.min.js
```
