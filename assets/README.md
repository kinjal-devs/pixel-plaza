# Pixel Plaza PNG art assets

These original pixel-art PNGs are currently used directly by the browser game:

- `ground.png` — 4 ground patterns (grass, path, plaza stone, water), arranged as a 4×4-tile atlas with 16 px cells.
- `props.png` — trees, flowering tree, bush, bench, lamp, flower patch, fountain and mailbox; 32 px cells.
- `house.png` — small residential/shop exterior sprite.
- `player.png` — player sprite sheet with 4 facing directions and 2 walk frames each.
- `npcs.png` — 4 resident sprite variants.

The PNG files were created specifically for this prototype and are stored locally in this repository. The game loads them from `assets/` and uses nearest-neighbour rendering to preserve crisp pixels. They are small starter assets; later art passes can replace them with a more detailed, consistent art pack.
