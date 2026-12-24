# Level art and the levels workbench

Owner: Tony. This file tells you how to see the art of the levels, how to add
or change an asset, and how to show a screen of the levels area in the game
frame. The rules for how the art must look are in
[DESIGN.md](../DESIGN.md#levels) and [DESIGN.md](../DESIGN.md#pixel-art).

## Start the workbench

```bash
npm install
npm run dev
```

The command prints an address, for example `http://localhost:5173/`. Add
`src/levels/preview.html` to it and open it in a browser:

```
http://localhost:5173/src/levels/preview.html
```

If port 5173 is in use, Vite uses the next free port and prints it. To choose
a port, run `npx vite --port 5180`.

The page loads again when a file changes: code, a manifest, a PNG, or a new
PNG with its manifest entry. You do not copy or build anything. The rules for
the dev server are in [RUNNING.md](RUNNING.md#the-dev-server-and-changed-files).

## The Assets tab

The Assets tab shows one card for each asset.

| Part of a card | What it shows |
| --- | --- |
| Large view | The sprite at the zoom you chose, moving |
| `1x` and `2x` views | The sprite at the sizes the player sees. Judge the art here, not in the large view |
| Frame strip | All frames side by side |
| Check line | A green square and "All checks pass", or a red list of problems |
| Note | The `notes` text from the manifest |

| Control | What it does |
| --- | --- |
| Biome | Shows the assets of one biome |
| Kind | Shows one kind of asset |
| Behind | Changes what is behind the sprite: the ground color, the ground tiles, the water tiles, ink or paper |
| Zoom | Changes the size of the large view |
| Playing | Stops and starts all animations |
| Anchor | Shows the anchor of each sprite as two red lines |

Use "Behind" to find mistakes. A sprite must be clear on the ground tiles. On
"Paper" you can see dark pixels that do not belong to the sprite.

## The "In the game frame" tab

This tab shows the art in the 640×360 game frame, through the UI shell of
Cameron (lead), with the CRT. It shows the ground tiles, the water, the shore
and a boardwalk, and each sprite with its name.

You can open the frame without the workbench:

```
http://localhost:5173/src/levels/frame.html?screen=art&biome=marsh
```

Add `&crt=0` to turn the CRT off.

## Where the assets are

Each biome has a folder in `src/levels/assets/`. The folder name is the
`biome` of the level in `src/levels/levels.json`.

```
src/levels/assets/
  marsh/
    manifest.json
    marsh-hut-idle-28x30.png
    ...
  wastes/
    manifest.json
    map.json
    wastes-map-terrain-190x180.png
    wastes-map-areas-190x180.png
  world/
    manifest.json
    world-map-sketch-640x360.png
    ...
```

The folder `world` has the art of the whole map: the map picture, the stops
and the marker of the player.

A sheet is a PNG with all frames in one row. The file name ends with the size
of one frame. `manifest.json` has one entry for each sheet:

| Field | Meaning |
| --- | --- |
| `id` | The name that code uses. Lowercase, with hyphens |
| `file` | The file name of the sheet |
| `kind` | `landmark`, `ground-tile`, `water-tile`, `stamp`, `overlay`, `marker`, `backdrop`, `terrain` or `areas` |
| `frameW`, `frameH` | The size of one frame in pixels |
| `frames` | The number of frames in the row |
| `fps` | 8 for a loop, 12 for an action |
| `anchor` | The pixel of the frame that stands on the ground point: `[x, y]`. For a tile, `[0, 0]` |
| `holds` | Optional. How many ticks each frame stays, for example `[3, 1, 3, 1]` |
| `on` | Optional, for an overlay: `ground` or `water`. Where the workbench puts it in the game frame, and what must be under it on a drawn map |
| `notes` | One or two sentences for the person who uses the asset |

| Kind | What it is |
| --- | --- |
| `landmark` | A side-on picture that stands on the ground: a tree, a hut |
| `ground-tile` | A square of ground that repeats. It has no clear pixels |
| `water-tile` | A square of water that repeats. It has no clear pixels |
| `overlay` | A flat thing that lies on the ground or the water: a pond, lily pads |
| `stamp` | A small piece that is drawn many times along a line: a plank, shore foam |
| `marker` | A sign on the world map: a stop, the marker of the player. Its frames can be states and not an animation |
| `actor` | One clip of a figure that moves about a drawn map: a walk, a turn, a thing it does. All clips of one figure have the same frame size and anchor, the figure faces east, and its feet are on the anchor |
| `backdrop` | One whole picture behind a screen. It has no clear pixels |
| `terrain` | The ground, the water and the boardwalks of a biome on the world map, drawn as one picture. Only the water moves from frame to frame |
| `areas` | A picture that says where the ground, the deck, the shallow water and the deep water of a `terrain` are. One color for each. The game does not show it |

A biome that is drawn on the world map also has a file `map.json` in its folder:

| Field | Meaning |
| --- | --- |
| `at` | The top left corner of the picture on the 640x360 map |
| `terrain` | The id of the picture of kind `terrain` |
| `areas` | The id of the picture of kind `areas`, and the color of each area in it |
| `label` | Where the game writes the name of the level, above every picture. `at` is the center of the top line, and `box` is the calm area that the name needs |
| `plants` | The ids of the sprites that grow together. Two of them can overlap |
| `words` | Not needed. Words that the game writes on the picture, each with `text` and `at` (the center of its top). They are for a stand-in picture: they say what will be drawn where |
| `things` | Each sprite on the picture: `asset`, `at` (the point where its anchor goes), and `flip` set to `true` to mirror it |
| `cover` | Not needed. The id of a picture of kind `terrain`, of the same size as the picture, that is clear but for the parts that stand nearer to the viewer than the roamer. The game draws it over the roamer, so the roamer walks behind those parts |
| `boss` | Not needed. Only the map of the world boss's place has it: the world boss has no key on the map, its stop is a building of the picture. `asset` is the id of a picture of kind `marker`, that building lit, and `at` is where its anchor lies. The game draws it over the picture, under the roamer and the cover, while the world boss stop is hovered or selected, and its box is the stop's box. The path ends just below it |
| `roamer` | Not needed. One figure that walks between spots on the picture, above every sprite. It can cross the path and the stops. `walk`, `idle` and `turn` are the ids of its clips of kind `actor`: `walk` and `idle` loop, and `turn` takes it from facing east to facing west. `pace` is its speed in pixels a second. `beats` is the number of points in the `walk` clip, at equal distances from its first frame, where the figure is in the pose of that first frame: a walk ends on one of them. `spots` are the places where it stands, each with `at` and `acts`, the clips it can play there. `seed` sets where it goes next, how long it stays and what it does, and `visits` is how many spots it visits before the round starts again. Every clip starts and ends in the same pose |

`npm run check` fails when:

- A landmark does not stand on solid ground, an overlay for the ground is not
  on ground, or an overlay for water is not on water.
- A sprite covers the path, a stop or the name of the level.
- Two sprites overlap. Only two plants can overlap, and then they share no more
  than half of the smaller one.
- A stop of the level has no solid ground to stand on.

Place each sprite by hand, for a reason. The checks do not find a sprite that
is in a bad place. These are the rules for Proxy Marsh:

- Lamps and flares stand beside the path, on its far side. A flare marks a
  stop. A lamp marks the end of a boardwalk or a long walk.
- Huts stand together on a shore, with their skiff on the water beside them.
- Pylons stand in one line.
- Mangroves grow in stands of two or three, as in a real swamp. Their crowns
  can overlap. No more than a third of the base of a mangrove reaches over
  shallow water, and none of it over deep water.
- Reeds and glowcaps have their whole base on the ground. Reeds grow in beds
  beside calm water. A glowcap grows beside a plant.
- Lily pads float in shallow water near a shore. Glints are for open water.
- The wreck stands in the deep water in the center, under the name of the level.
- No sprite covers a name that is written on the map.

The sheets whose id ends in `-small` are the landmarks at the size of the world
map: about two thirds of the size of the big ones. Use them on the world map,
where a stop is 13x13 pixels. The big ones are for a battle.

## Null Route Wastes: what is drawn, and what is left

Null Route Wastes is level 1 (DESIGN.md, Levels, D-45 and D-47). Its ground is
one picture, `wastes-map-terrain`, with sprites on it. It has no words of the plan
now (`words` in its `map.json` is empty): the art says what they said.

What the ground picture shows:

- **The Null Route.** The pit in the center. It is black inside: only its core
  glows. It pulls the land in: the ground is darker toward the rim, lines of
  slumped ground go around it, and cracks point at its core.
- **The overpass.** It is 15 pixels wide, so that lamps fit on its edge. The
  run starts on it at the west edge. It bends south,
  goes over the riverbed, and has fallen into the basin. Its south end shows
  at the bottom of the map.
- **The basin.** A wide, shallow hollow in the south-west. Battle 1 is in the
  middle of the collapse. A track climbs out of it to the riverbed.
- **The dry riverbed.** It comes in at the west edge, goes under the overpass
  and along the south of the pit, and then turns north into the pit. The
  trail walks down its middle, and a sprite needs 3 pixels of room from the
  trail. So the south bank is cut back into two round bays with a dark
  floor, and a pool lies in each bay, beside the trail.
- **The scarp.** A rock cliff from the west edge to the east shore. The pit
  breaks it. The shelf is north of it and the low ground is south of it.
- **The border with Firewall Ridge.** A low, broken slope of dark rock along
  the north edge is the foot of the ridge. Five rivers of magma pour over it
  into the wastes. The magma looks as real lava does: plates of black-red
  crust, with bright veins in the cracks between them. The heat goes down in
  steps from a crack: yellow, orange, red, dark red, black. Each river opens
  into a wide pool, because the magma has spilled for a long time. The pulse
  of the heat comes later, as a sprite.
  Below the rock there is a burn band: the brown earth of the ridge, then
  black char, then dead yellow moss, then live moss. Each band is one flat
  tone with a clean edge that wanders, and the moss beside the band is calm.
  The green never touches the brown.
- **The honeypot.** The area of the mini boss, in the west of the shelf. A
  honeypot is bait, so it is the easy way through: one gatehouse that is
  whole and lit, where all around is broken. It is drawn as the map draws
  buildings: a pale roof from above, a front wall, and a shadow. Its doorway
  is wide and full of warm light, and nothing shows through it. There is no
  road: the trail of the player curves in from the east and goes into the
  doorway. The stairs up to Firewall Ridge are behind the gatehouse.
  O-17 in DESIGN.md (Tony agreed on 2026-12-15) decides what the player sees
  before the win.
- **The trail.** One flat pale tone (`ab947a`) that no ground uses, three
  pixels wide everywhere. Its brown shade is outside it, on the south and
  the east. Where it climbs the scarp it is a stair cut into the rock: a
  riser on every third row, a lit wall of cut rock on the west and a dark
  one on the east. On the way up to battle 4 the low side of the trail is
  darker green and the high side has a light edge. Do not draw a trail in
  the browns or olives of the ground.
- **The north wall of the pit.** The shelf ends at a lit lip, and a face of
  rock goes down from it into the dark. It says that the shelf is higher
  than the pit. The other sides of the pit have no wall.
- **The landslip.** North-east of the pit, by battle 4, the edge of the shelf
  has slipped toward the pit in three steps. One antenna mast stands inside
  the bend of the trail at battle 4 and leans toward the pit. There are no
  buildings there.
- **The rack yard.** A paved lot in the north-west with rows of footings and
  cable trenches. The racks are sprites that stand on it.
- **The ground.** Moss on the shelf and ash on the low ground. Each has large
  soft patches of two or three tones. Where two tones meet, they mix in a
  checker for a few pixels. Do not fill ground with square blocks of color.
- **The dry grass.** Between the gatehouse and battle 4 the moss is calm,
  with a few small patches of dry olive grass and clumps of lighter yellow.
  These patches use no checker: tones meet along a ragged edge.
- **The ground moves.** The picture has 16 frames: a loop of 2 seconds. A
  sprite cannot do this, because a sprite cannot cover the trail or a
  different sprite. Three things move, and all of them go toward the pit:
  - Dust. Short marks, one tone lighter than the ground under them, go
    straight to the orb along lines, all over the land. They are not on
    roads, the trail, rock, buildings, magma or the riverbed.
  - Grass. The pale clumps of the dry grass and of the moss lean one pixel
    toward the pit when a gust goes over them. A gust is a ring that closes
    on the pit.
  - Water. Short pale lines on the deep water go west, toward the land, and
    the pale line of the shore breaks and closes. The water is the moat in
    the east and the bay in the south coast. The bay is part of this
    picture, because the map sketch behind it cannot move.
  - Seeps. The teal ovals on the east shore are pits with a cold seep in
    them. A bubble comes up in each one, swells and breaks. Each seep has
    its own time.
  - Clouds. Seven patches of low cloud stay over the south shore and the
    bay. They do not come and go, and they do not go across the map. A
    patch has no outline and no round heads. Its colours go from the
    ground to the cloud in steps: the ground one tone lighter at the edge,
    then two tones lighter, then cloud grey, then a little white where it
    is thick. So a patch is greenish over grass and bluish over water. A
    patch moves in three ways:
    - The haze in it goes west, one pixel in each frame. Its grain has a
      period of 16 pixels, so the loop has no jump.
    - The patch goes around a small ring, 2 pixels to each side, once in a
      loop.
    - The pit draws the near side out by up to 3 pixels and lets it go
      back, and two shreds leave that side and go toward the pit.
    No patch is over the trail. White clouds with round heads were too
    much a cartoon, and one solid bank of cloud was too solid.
- **The moat.** The water in the east (D-47). Its shore looks eaten, and
  stumps of the old neck of land stand in it.

The sprites on the picture, and why each one is where it is:

- **The pit at work** (`wastes-pit`). One overlay that lies on the pit of the
  picture and fits only there. It is one sheet, because two sprites cannot
  share a place. Its east tip is cut by 3 pixels, to keep clear of the
  marker of battle 3. It has three parts:
  - The orb. A whole dark ball, 15 pixels across, that you see by the light
    at its rim. Dark bands go down over it, so it is a ball that turns. One
    bright arc goes around its rim once in a loop. It is not a gemstone and
    it does not pulse evenly: the light is low and still, then it flares
    and dies away.
  - The walls. They catch the light of the orb, and they flare when the orb
    flares.
  - The pull. Short runs of dust go straight into the orb.
- **The racks.** Two rows of four in the rack yard, each rack with its foot
  on a footing. Back row: the teal one that still blinks, a dead one, one
  that leans, one that is gutted. Front row: one that lies in the aisle, a
  block of three, the amber one, far from the teal one, and a gutted one.
  One more rack is outside the yard, on the cable trench that runs to the
  pit: the pull has begun to take the yard.
- **The dishes.** Three, around the pit. The big one stands on the rock west
  of the pit and leans toward it: it is the first large thing that you see
  from the overpass. One broken dish is on the south lip of the pit. One is
  in the crater field in the south-east, where only the stump is left.
- **The wrecks.** A semi stands on the moss south-west of the rack yard,
  with its nose toward the yard: it came to serve the racks and never left.
  Three cars, each a different color and each landed a different way. A
  burnt one on its wheels is on burnt ground beside the overpass. A white
  one went off the east side of the overpass and lies nose down below it. A
  blue one is on its roof on the south lip of the pit, and the pit pulls
  at it. No wreck is on the
  overpass: the path runs down its middle.
- **What the pit pulls.** Three sprites near the rim show the pull at work:
  the blue car, a rack on the cable trench north-west of the pit, and a
  dead tree on the west rim that the pull has bent east. Each one shudders
  toward the pit once in a loop and sheds small pieces that go toward the
  pit, in its own colors first and then dark. The loop is 8 frames at 8
  fps, the same as the suction of the pit, so they move together. A sheet
  of this kind has clear room on the side of the pit for the pieces. Put
  one only where the pit is to the side of the thing or above it, and
  near the rim.
- **Trees, a stump and rubble.** A dead tree and a stump on the moss of the
  north-east. A dead tree on the bank of the dry riverbed, west of the
  overpass. A snag, floor slabs and a bent beam in the crater field in the
  south-east. A culvert pipe in the dry riverbed at the west edge. Bricks
  of a fallen wall south of the rack yard. Dead wood is brown, never the
  grey of concrete. Each heap of rubble is one thing that you can name.
- **The power line.** A lattice pylon lies on the burnt ground south of the
  magma, with two spools of cable beside it: the line from Firewall Ridge
  that came down.
- **More around the pit and the yard.** A small dish on the south lip of the
  pit, tipped toward the pit. The vent of the cooling plant at the
  south-west corner of the rack yard: its steam has no outline. A barricade
  closes the far part of the overpass in the south, and a second one lies
  in the basin, where it went down with the deck.
- **The pools.** Two, in the two bays of the dry riverbed. The water is the
  blue of the moat, because dark water on the dark floor of a bay was a
  hole. A few pale lines move on it by one pixel, slowly.
- **The lamps.** Three, on the overpass: a dead one where the run starts,
  one that still flickers just before the fall, and a dead one on the far
  part in the south. A lamp is 4x9 with an outline. Its post stands on the
  parapet of the deck and its head is over the kerb: a lamp is on the road,
  not beside it. Beside the path a lamp fits only where the road runs
  straight for 15 pixels.
- **The size of a sprite.** About two thirds of the size at which it was
  first drawn, decided for each object: a rack is 6x9, the big dish is 17x18
  because it is the landmark of the west. Draw a small sprite again by hand.
  Do not shrink a big one: it loses its outline.

Where the stops are, and why:

| Stop | Place |
| --- | --- |
| Battle 1 | In the basin, in the middle of the collapse of the overpass |
| Battle 2 | Where the riverbed ends and the cliff country starts |
| Battle 3 | In the big crater east of the pit, near the narrow land between the pit and the shore |
| Battle 4 | On the open shelf in the north-east, above the switchback |
| Mini boss | On the trail in front of the doorway of the honeypot, in the west of the shelf |

The track goes from battle 2 through the crater and climbs the scarp in a
switchback. From battle 4 it goes west through the middle of the shelf, away
from the magma, and curves into the doorway of the honeypot.

What is left to do, in this order:

1. When Firewall Ridge is drawn, give it a spine of peaks with the volcano
   as the highest (D-49), and continue the rivers of magma north up the
   valleys to it. The rough sketch of the ridge still has a green patch
   above the honeypot: remove it then.

Not part of this level's work:

- The pulse of the magma is made with Firewall Ridge.
- The south arm of the Firewall, east of the moat, is still the old sketch.
  It is drawn again with the Firewall.

The marker of a stop and the pin of the player cover about 16x24 pixels. Do
not put the most important art of a place under its stop.

## Subnet Sprawl: what is drawn, and what is left

Subnet Sprawl is level 4 (DESIGN.md, Levels, D-80 to D-82). Its ground is one
picture, `city-map-terrain`, and it is a draft. The words of the plan are
still on the map (`words` in its `map.json`). The scripts are in
`~/Projects/Gauntlet-sketches/sprawl/final/`.

The district of Unit 42, the docks, is drawn. It is a container terminal in
charcoal and orange. All its parts are small: the ship is 31 pixels long and 5
wide, between the widths of the two canals of the city.

- **The pier and the basin.** The old shore is cut square into a pier. A
  container ship lies along its south quay, with one open hold. Three cranes
  stand on the quay. The map shows them from above: a frame on the rails and
  a boom across the ship. A breakwater closes the west of the basin.
- **The operations block.** The place of battle 1. A heavy charcoal building
  with one orange light strip, west of the stop. The ground between the
  block and the truck gate is its forecourt.
- **The yards.** Stacks of containers in rows on the pier and east of
  Waterfront Drive. The east yard has a fence, a truck gate and two yard
  cranes.
- **The south cape.** Two sheds, a tank and a row of stacks.
- **The crossing.** There is no deck and no bridge between Proxy Marsh and
  the city (D-83). The gap is a tide race. The water runs along the south
  shore of the cape, then south down the gap. Short marks show the flow, and
  four standing waves go across the narrow part. The path of the run still
  goes across this water.
- **The seawall.** A heavy wall along all the shore of the gap. It has a
  coping two pixels wide, a dark face in the water and red lights. Waterfront
  Drive stops at the wall.
- **The offices of the port.** Four tall blocks with lit windows, between
  Waterfront Drive and the Boulevard.
- **The port town.** South-east of the seawall, between the shore and the
  Market Lanes: small works with an office, sheds, and narrow tall blocks with
  lit windows. It stays in the sector of the docks. The ground east of it
  belongs to the red-light quarter and is not drawn.
- **The join with Proxy Marsh.** The water of the city takes the tones of the
  water of the marsh picture in its last eight pixels, and has no bright marks
  there.
- **The old shore.** North of the pier there are four jetties. Each jetty has
  a boat and a boat shed.
- **The back lot.** From the old shore to the expressways: warehouses, cold
  stores, tank farms and truck depots. No two rows have the same buildings.
  A freight line comes in at the north edge, opens into three sidings,
  crosses Waterfront Drive and ends on the pier.
- **The expressways.** The Harbour Expressway and the North Expressway stand
  on piers. Each has a shadow to the south-east and a ramp at its foot. Two
  ramps connect them where they cross. East of world x 528 the Harbour
  Expressway is flat again, until that district is drawn.

The district moves. Its motion is not in the picture of the city, because
that picture is one still. It is ten overlay sheets (`city-docks-…`) in
`things` of `map.json`. Each sheet fits only on its place in the picture, and
it holds only the pixels that change. No sheet is nearer than 3 pixels to the
path, so nothing moves where the path goes across the tide race.

- **The tide race** (`city-docks-race`, `city-docks-race-head`). Marks four
  pixels long go down the flow, one pixel in each tick, with the bright end
  in front. The standing waves get brighter and darker in their place. Foam
  comes and goes on the seawall, and the red lights of the wall blink.
- **The quay** (`city-docks-quay`). The trolley of each crane lifts a box
  from the ship, moves it to the quay, sets it down and goes back empty. The
  three cranes are not in step. The pilot boat goes out along the quay and
  comes back. The water of the basin has the swells of every sea of the map.
- **The yard** (`city-docks-gantry-north`, `city-docks-gantry-south`). The
  trolley of each yard crane moves along its frame.
- **The freight line** (`city-docks-train`). The engine pushes one wagon up
  across the level crossing and comes back to the pier. The lights of the
  crossing flash while it moves.
- **The roads** (`city-docks-expressway`, `city-docks-drive`). Cars on the
  North Expressway and trucks on the north part of Waterfront Drive: white
  lights come south, red lights go north.
- **The old shore** (`city-docks-old-shore`). The boats at the jetties move
  on their lines.
- **The lights** (`city-docks-lot-lights`). Some windows go dark for a time,
  and a neon sign flickers.

The area picture names the tide race as deep water. Before, it named it as
ground.

What is left in this district:

1. The water of the tide race near the path, and all the water outside the
   boxes of the sheets, does not move. To move it, the picture of the city
   must become a strip of frames, as the picture of Proxy Marsh is.
2. The offices and the port town have too few lit windows for their lights
   to show a change.

The city centre is drawn as a city plaza. It is the ground inside a circle of
68 pixels round the middle of the plaza. The scripts are `plaza.py` (the
picture) and `plaza_life.py` (the motion) in the same folder.

- **On the paved floor.** Two market stalls on the west walk and an advert
  pillar by the north skywalk. The stage, the pylons, the raised gallery, the
  two skywalks and the south stalls are as before.
- **Two footbridges.** A low bridge goes across the ring canal in the west,
  and one in the east-south-east, below the Google tower.
- **The far bank.** A promenade with a balustrade, a lamp each 12 degrees,
  and trees. Behind it is a crescent of low terraces, with alleys between
  them. North of the canal you see the front of a terrace: pale piers and
  lit bays. South of the canal you see its roof, its back wall and a neon
  line. Each terrace has the colours of the district behind it.
- **The forecourts.** In the east and in the west the Boulevard is against
  the ring. There the paving goes from the canal to the road, and holo
  totems stand at the bridges. A data sculpture stands on the forecourt at
  the gate. A landing pad is on the north-west terrace.

The centre moves as eight overlay sheets (`city-plaza-…`), made the same way
as the sheets of the docks. The game starts each sheet at its own moment, so
no motion goes from one sheet into the next. No sheet changes a pixel of the
cover picture, because the game draws the cover picture above the sheets.

- **The stage.** The lens flashes each two seconds. The pylons flash one
  after the other. Parts of the light strip and of the floor grid light up.
- **People.** They walk on the gallery, on the north skywalk, on the two
  footbridges and along the promenade. A person is two pixels.
- **The aerodyne** (`city-plaza-north-west`). It lifts off the pad, flies
  one round above the canal and lands. A water taxi goes up the canal and
  comes back.
- **Screens and signs.** The advert pillar shows three pictures. The bars of
  the Unit 42 screen go up and down. The totems change colour. A light runs
  along each neon line. The data sculpture turns.
- **Lights.** Some rooms of the terraces go dark for a time. The light of
  the hologram on the canal breaks and closes.

What is left in the centre:

1. Nothing moves near the path: the south-east of the stage, the gate, and
   the east side of the plaza where the path goes to the boss.
2. Nothing moves on the Google tower, the Mandiant tower, the CrowdStrike
   tower or the south part of the gallery, because they are in the cover
   picture.
3. A terrace is 4 or 5 pixels deep. For larger buildings round the plaza,
   the ground between the circle and the Boulevard must be given to the
   centre.

The other districts and the towers are not in this list.

The district of the Google threat hunters is drawn. It is the east of the
city: the campus hill, the reservoir with its dam, and the campus town south
of the South Expressway. The scripts are `google.py` and `google_town.py`
(the picture), `google_life.py` (the motion), `sync_google.py` and
`sync_google_life.py`, in the folder of the city sketches. A sync copies only
the box of the district. The box is the campus sector and the whole hill,
outside the circle of 68 pixels round the plaza.

- **The hill.** Three levels with retaining walls that face south. The top
  level is lit lawn. The north-west flank is a wooded slope with an
  observatory dome, a water tank and a mast.
- **The main hall.** It stands on the top level, east of Hill Road. It is the
  one building on the hill with all four colours: one band of light along
  its front and a stack of four lights on its mast. A helipad is behind it.
- **The wings.** Four office wings stand on the lower levels, two on each
  side of Hill Road. Each has one of the four colours as a small roof light.
  Glass links join them, and a glass bridge goes over Hill Road. A canopy of
  solar panels is on the east step.
- **The reservoir.** Flat blue water with a pale shore line, an island, an
  intake tower with a red light, a boathouse with a jetty and three boats.
  The area picture names this water as ground, because no thing floats on it.
- **The dam.** A crest walk with lamps, a plated face, four narrow spillway
  bays, a stilling basin, and a tailrace that goes into a culvert below the
  Boulevard. A powerhouse is at the east foot.
- **Battle 3.** The stop stands on a paved terrace at the east end of the
  dam. Four lamps in the four colours are at its corners. The watch house of
  the threat hunters is east of it, with a band of the four colours.
- **The South Expressway.** It is on piers through the district, as the
  expressways of the docks are. The route goes below it. It comes down to
  the ground before the Boulevard. One connector goes up to it from the
  Market Lanes. The two junction rings of the first draft are removed.
- **The campus town.** West of the Market Lanes: a data hall with rows of
  chillers and a substation. East of them: a shuttle depot, a pitch, two labs,
  housing, a store, a small solar field, and a belt of trees along the border
  with the Mandiant quarter.

The district moves as twelve overlay sheets (`city-google-…`), made the same
way as the sheets of the docks:

- **The water** (`city-google-reservoir`, `city-google-spillway`,
  `city-google-basin`). The marks on the reservoir come and go where they
  are. The boats move one pixel on their lines. Water falls down the four
  bays, the foam moves, and the tailrace goes west.
- **The lights** (`city-google-hall`, `city-google-watch`,
  `city-google-wings-west`, `city-google-wing-red`,
  `city-google-wing-yellow`). The four colours move along the band of the
  hall, up its mast, and along the band of the watch house. The lights of the
  helipad go round. Some rooms go dark for a time.
- **The grove** (`city-google-grove`). A gust goes across the trees of the
  north-west flank.
- **The roads** (`city-google-deck`, `city-google-town`). Cars go along the
  expressway. A shuttle goes along the lane of the campus town and comes back.
- **The data hall** (`city-google-data`). A cold light goes along the
  chillers. The substation makes a spark.

What is left in this district:

1. The four lamps of the terrace and the east ends of two wings do not move.
   They are too near the stop or the path for a sheet.
2. Tony has not seen this district. It was drawn while he was away.

## The picture behind a fight

A stop can have a drawn picture behind its fight. It shows the place of that stop as the player sees it there, from
the ground. It is not the map from above.

- The picture is one PNG in `src/levels/backdrop-art/`. One frame is 568x360 pixels. That is the size of the fight
  screen to the right of the rail.
- A picture that moves is a sheet of frames in the same file: 4 frames in a row, row after row. The game plays them
  in a loop, 8 frames in a second. A picture of one frame does not move.
- `src/levels/backdrops.ts` gives each stop its picture (`BACKDROPS`). A stop with no picture gets the plain grid.
- The fight screen covers much of the picture. The player sees rows 0 to about 120, and the parts round the cards
  from row 240 down. Put the scene in the top part. Keep the low part dark, so the cards are easy to read.
- No picture has text in it (D-48).

Battle 3 of Null Route Wastes has the first picture: the crater, from its floor. It has 16 frames. The light of the
pit flares on the scarp, dust and grit go to the pit, the magma of the volcano glows, and the grass leans in gusts.
The scripts that draw it are not in the repo: `build_still.py` draws the picture and `animate.py` makes the frames,
in `~/Projects/Gauntlet-sketches/wastes/battles/battle-3/`. `sync_backdrops.py`, one folder up, copies the sheet in.

Battle 1 of Null Route Wastes is the basin under the broken overpass. It has 16 frames: the water, the grass, the
cables under the deck, dust and grit that go to the pit, and one lamp. Its clouds go across the sky, and a loop of 2
seconds is too short for that. So its sky is apart from the frames:

- In the sheet, each pixel where the sky shows is clear.
- `wastes-battle-1-sky-568x130.png` is the sky with no cloud.
- `wastes-battle-1-cloud-shapes-568x130.png` is where the clouds are.
- `wastes-battle-1-cloud-tones-568x130.png` is the tone that a cloud has at each place of the sky.

`driftingSky` in `backdrops.ts` draws the sky, puts the shapes one pixel more to the right each 3 frames, and takes
the tones through them. `pictureBackdrop` draws the frame over that. The scripts are in `battle-1/` of the same
folder as those of Battle 3.

Battle 1 of Firewall Ridge is the lava dam, seen at an angle from below its near end, as the map puts it. It has 32
frames. Turbines in the three chutes turn, the falls run down into a basin at the foot of the dam, the basin spills
into a wide river of lava that flows away to the left, the hanging cable sways, the lights blink, and the grass bows
toward the river. The scripts are in `~/Projects/Gauntlet-sketches/ridge/battles/battle-1/`: `build_still.py` draws one frame
for a given `PHASE`, and `animate.py` builds the 32 frames from it.

Battle 2 of Firewall Ridge is the toll yard, seen from the stop on the lane inside its walls. The gatehouse towers on
the right, its passage glows with lava light, a scanner gantry and a raised barrier stand at the mouth, and smoke
from the volcano drifts over the east wall. It has 32 frames: the smoke drifts west, the scan bar sweeps, the gantry
lamps blink, the light in the passage breathes and grit drifts along the lane. The scripts are in `battle-2/` of the
same folder.

Battle 3 of Firewall Ridge is the proving ground, seen from its stop north-west of the bunker, raised to see over the
crates into the blast pit. The bunker stands in the middle distance, three blast crates line the near ground, and
the pit sits in its ring wall to the right of the enemy. It has 256 frames (32 seconds, 8 across by 32 down): two
charges go off at uneven times and sizes, each with a flash, a dust ring over the ground and a thick dust column that
rises, lifts off, drifts downwind and thins away, with long quiet rests between. Grass bows, dust and embers drift,
the rim lamps and crate beacons pulse, the bunker dish turns, the windsock flutters and a scan line climbs the
Firewall. Its geometry is taken from the map cells, not drawn by hand. The scripts are in
`battle-3/` of the same folder.

Battle 4 of Firewall Ridge is the harbour, seen from its stop at the south end of the apron, raised to look east-north-east
over the containers into the basin. The mail hall runs down the left, two moored ships lie either side of the enemy,
and the Firewall closes the view with its two gate towers and the sea gate. It has 64 frames (8 seconds): the basin's
water drifts toward the gate and the wall lights ripple in it, the ships rock at their moorings with foam at the bow,
the hall's door lamps, the tower and mast lamps pulse, a scan line climbs the Firewall and gulls glide across the sky.
Its geometry is taken from the harbour's own map script. The scripts are in `battle-4/` of the same folder. The mini boss
of the ridge is the break in the Firewall, seen from the beaten track a few steps before the wall. The black glass of
the wall fills the left half and runs off the top of the frame, and at its end it comes apart as a digital fault:
squares drop out and drift toward the marsh, level slices of the wall sit shifted sideways, and static fills the
opening. Through the break the ridge ground runs on to the marsh, the strait and the far lights of the Subnet Sprawl,
and a stub of the wall stands at the right edge. Fireboxes glow in the foot of the wall. It has 64 frames (8 seconds):
the static flickers, the squares blink and drift, the slices jump, the scan lines pulse along the glass, the fireboxes
flicker and the city's roof beacons blink. The scripts are in `mini-boss/` of the same folder.

The five stops of Subnet Sprawl have their pictures too (level 4, the city). Each is the player's-eye view at its stop
on the map as the city picture stands. Battle 1 is the Unit 42 container terminal: the eye stands on Waterfront Drive
and looks west down the quay line, three ship-to-shore cranes receding, the ship and the basin to the left, the Unit 42
operations block with its orange strip on the right. Battle 2 is the X-Force mainframe yard on Works Row, looking
east: the fenced yard of large mainframe cabinets on the left, the server hall on the right, the two cooling towers
with their steam small on the skyline. Battle 3 is the Google campus terrace by the reservoir dam on Hill Road,
looking west along the dam's downstream face: the sluices pour into the spill pool at the left, the abutment towers
on the right, and the tower ring with the hologram's cyan glow is far ahead. Battle 4 is the Mandiant cordoned block
in the Market Lanes, looking east: the sealed building and its striped barriers on the left under floodlights, the
maglev station with its train and the elevated guideway on the right. The mini boss is the CrowdStrike gate bridge on
Gate Road, looking north: the two pylons and striped lintel of the gate flank the boss, the black CrowdStrike tower
with its one red slot of light runs off the top on the left, and the hologram's cyan glow shows beyond the bridge on
the right. Each has 32 frames (4 seconds): the sea and the basin, the sluices and the spill pool, the puddle glints
and the steam rise or drift one way; the beacons, the neon signs, the rail lights and the lamps blink on their own
clocks; the status LEDs, the cyan glow and the red slot of the CrowdStrike tower breathe. The scripts are in
`~/Projects/Gauntlet-sketches/sprawl/battles/<stop>/`: `build_still.py` draws the still and `animate.py` writes the frames.

The world boss has its picture too. It is the one picture that is not from the ground: the eye stands on the roof of
the CCC Security Center and looks west over the whole road of the run. Behind the boss are the roofs and the docks of
the city, the bay and the far shore. Left of him is the top of the Unit 42 tower and the marsh. Right of him are the
sea channel, the Firewall with its red scan line, and the volcano with its smoke. One blade of the tower's head runs
off the top at the right edge, and the roof deck with its rail is the ground of the fight. The sky is in the wine
family, because wine is the field of the boss. It has 32 frames (4 seconds): the water of the channel and the bay
drifts, a pulse runs along the scan line, the lava runs down the cone, and the lights of the wall, the ships, the
marsh, the cranes, the roofs and the rail blink on their own clocks. The clouds and the smoke do not move. The
scripts are in `world-boss/` of the same folder; `view.py` there holds the camera. Tony has not seen this picture. It
was drawn while he was away.

## Add or change an asset

1. Draw the sheet. Use only the colors in `design/palette/gauntlet-64.hex`.
2. Save the PNG in the folder of the biome. Put the frame size in the name:
   `marsh-flare-burn-24x28.png`.
3. Add an entry to `manifest.json`, or change the entry if the size or the
   number of frames changed.
4. Look at the asset in the workbench. Read the check line.
5. Run `npm test`. The test `src/levels/assets/assets.test.ts` does the same
   checks, and CI runs it on each push.

The checks find these problems:

- A color that is not in the master palette.
- A pixel that is partly transparent.
- A sheet size that does not agree with the manifest.
- A file name that does not agree with the manifest.
- A tile that has clear pixels.
- A PNG in a biome folder that is not in the manifest.

The checks cannot tell you if the art is good. Look at the `1x` and `2x`
views for that.

## Work on an asset in Aseprite

These steps were tested with Aseprite 1.3.18. Run the commands from the root
of the repo.

1. Make an Aseprite file from the sheet:

   ```bash
   aseprite -b --script-param sheet=src/levels/assets/marsh/marsh-flare-burn-16x30.png \
     --script src/levels/assets/tools/sheet-to-aseprite.lua
   ```

   The command writes `marsh-flare-burn-16x30.aseprite` beside the PNG. The
   file has one frame for each frame of the sheet, the time of each frame
   from the manifest (`fps` and `holds`), and the Gauntlet palette.
2. Open the Aseprite file and draw. Keep the pencil at 1 pixel. Use only the
   colors of the palette. Do not use tools that make soft edges.
3. Write the sheet again:

   ```bash
   aseprite -b src/levels/assets/marsh/marsh-flare-burn-16x30.aseprite \
     --sheet src/levels/assets/marsh/marsh-flare-burn-16x30.png --sheet-type horizontal
   ```

   The command prints some JSON. You can ignore it.
4. Look at the workbench. The page loads again by itself. Read the check
   line.
5. If you changed the number of frames or the time of a frame, change
   `frames` and `holds` in `manifest.json`. If you changed the size of a
   frame, change `frameW` and `frameH`, and give the two files a new name
   with the new size.
6. Commit the PNG and the Aseprite file together.

You can do steps 1 and 3 in the Aseprite window:

- To load the palette, open the palette menu above the color bar, choose
  "Load Palette" and open `design/palette/gauntlet-64.gpl`.
- To open a sheet as frames, choose File > Import > Import Sprite Sheet. Set
  the type to "Horizontal Strip" and the size to the frame size in the file
  name. Then set the time of each frame: 125 ms is 8 frames a second, and a
  hold of 3 is 375 ms.
- To write the sheet, choose File > Export > Export Sprite Sheet. Set the
  sheet type to "Horizontal Strip", with no borders and no padding.

Keep the sprite in RGB color mode. In indexed mode, Aseprite makes the first
color of the palette clear, and that color is the outline color.

## Show a screen of the levels area

A screen is an object with a `draw` function, and optional `pointer` and
`key` functions. The type is `Screen` in `src/ui`.
`src/levels/art-stage.ts` is an example.

There are two places to show a screen:

- **The levels game frame,** `src/levels/frame.html`. It is in the levels
  area, so no other person needs to know. Add one line to `SCREENS` in
  `src/levels/frame.ts`, then open `src/levels/frame.html?screen=<id>`. Use
  it while the screen is not ready for the other people.
- **The game,** `src/main.ts`. It is a shared file. The steps are in
  [RUNNING.md](RUNNING.md#put-your-screen-into-the-game).

## Use an asset in code

```ts
import { assetsOf, drawSprite, loadSprite } from './assets';

const hut = await loadSprite(assetsOf('marsh', 'landmark')[0]);
drawSprite(ctx, hut, timeMs, x, y);
```

`drawSprite` puts the anchor of the sprite at `x, y` and picks the frame for
the time. Code in a different area imports from `src/levels/assets/index.ts`
only.
