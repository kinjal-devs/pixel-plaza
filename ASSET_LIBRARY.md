# Pixel Plaza — Asset Library Plan

This document tracks the art sources and what we still need to select for Pixel Plaza. Do not import whole packs blindly: select assets that match one consistent top-down pixel-art style and the approved character reference.

## Primary discovery library

- **Tiddybub/2d-assets** — https://github.com/Tiddybub/2d-assets — curated CC0 collection with categories for characters, modern/urban, nature, terrain, UI, vehicles and more. Use it to discover candidates; each selected asset should still be checked in its source metadata.
- **Kenney** — https://kenney.nl/assets — CC0 assets; prioritize compatible town, nature, UI and vehicle packs.
- **JaiGod/rpg-pixel-pack** — https://github.com/JaiGod/rpg-pixel-pack — candidate source for modular character and RPG environment assets. Verify each pack's licence and style before use.

## Asset checklist

### Characters
- [ ] Player base sprite with walk animations in 4 directions
- [ ] Character creator layers: skin tones, hair, outfits, accessories
- [ ] NPC sprite sets and varied silhouettes
- [ ] Animation states: idle, walk, interact, carry/serve

### Pets and wildlife
- [ ] Cat and dog companions
- [ ] Small companion animals
- [ ] Idle, walk, follow, play and sleep animations
- [ ] Pet-only behaviors (never employee/shopkeeper roles)

### Town environment
- [ ] Grass, paths, pavement and road tiles
- [ ] Road intersections, corners, crossings and edges
- [ ] Water, pond and shoreline tiles
- [ ] Trees, shrubs, flowers, rocks and seasonal variants
- [ ] Benches, lamps, signs, fences and town decorations

### Buildings and interiors
- [ ] Residential exteriors
- [ ] Shop exteriors and signage
- [ ] Town hall and public buildings
- [ ] Door/entrance transition markers
- [ ] Interior walls, doors, windows and floors
- [ ] Bedroom, kitchen, living room and bathroom sets

### Furniture and items
- [ ] Furniture with placement footprints
- [ ] Decor and garden items
- [ ] Food, products, materials and collectibles
- [ ] Inventory icons and item thumbnails
- [ ] Storage containers and shop stock displays

### Vehicles
- [ ] Bicycle
- [ ] Scooter
- [ ] Car
- [ ] Public transport props and stop signs

### UI, audio and effects
- [ ] Landscape HUD icons and buttons
- [ ] Inventory panels and category icons
- [ ] Dialogue, quest and friendship UI
- [ ] Coin/XP feedback, sparkle and interaction effects
- [ ] Cozy ambient loops and UI sounds

## Licensing rules

1. Prefer CC0 or clearly permissive assets for the game.
2. Keep each imported pack's original licence/source file beside the assets or record it in `ASSET_SOURCES.csv`.
3. Do not assume the licence of a collection automatically applies to every upstream asset; check source metadata.
4. Avoid importing assets with unclear licences.
5. Record edits/derivatives and preserve required attribution where applicable.

## Style acceptance checklist

- [ ] Consistent pixel scale and outline treatment
- [ ] Consistent top-down perspective
- [ ] Palette matches Pixel Plaza's cozy pastel direction
- [ ] Sprite silhouettes remain readable on a phone
- [ ] Animation frames align and have consistent dimensions
- [ ] Asset is optimized for mobile memory and loading
- [ ] Character assets do not conflict with the approved character reference

## Integration order

1. Terrain and road tile set
2. Town buildings and collision/entrance data
3. Player sprite and movement animations
4. NPCs and pets
5. Interiors and furniture
6. Items and shop products
7. HUD/UI and effects
8. Audio
