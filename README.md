# Lina

A small cozy pixel-art browser game for Lina, in the style of Graveyard Keeper.

## Play

Open `index.html` in a browser. You don't need to install or build anything. You can also run it from a local server:

```bash
python3 -m http.server 8765
```

then open http://localhost:8765.

## Controls

| Action | Keyboard | Xbox controller | Touch |
|---|---|---|---|
| Move | Arrows / WASD | Left stick / D-pad | Drag anywhere |
| Get on/off bike or scooter, open doors, play with things | E / Space / Enter | A | Ⓐ button |
| Bike bell (riding) / hop (walking) | Q / B | B / X / Y | Ⓑ button |
| Music on/off | M | View | ♪ button |
| Show controls | H | | |
| Restart (reload the page) | | Hold Menu | |

Walk up to a door to go inside. Walk down onto the doormat to leave.
At the crossroads, press the button on a pedestrian light to make it turn green sooner,
or get an ice cream at the stand on the corner.
Use the mirror in Lina's room to switch between pigtails and loose hair.
East of the crossroads a path leads into the woods to a second playground, with a big
slide, a jungle gym to climb around on and a play ice cream parlour that serves sand ice cream.
Behind the building site is the kindergarten. Ring the bell and the door buzzes open.
Park your bike or look at the prams in the porch, sit down on the cloakroom bench in the
hallway, visit the panda group or go upstairs to the badger group (build a block tower, kick
the ball, have a nap on a mat), or go out into the garden with its sandpit, swings, climbing
frame and a big grassy hill with a water tap on top. Walk up the hill and press Ⓐ: Lina lies down and rolls all the
way down, then gets up a bit dizzy. Two children roll down it again and again. The scooter in the porch can be ridden: kick off through the hallway
into the garden, or out into the street.
Walk up the side street through the WIESN gate to a little Oktoberfest. Buy a gingerbread
heart at the Lebkuchen stand and Lina wears it round her neck. Sit down at a beer table and the
waitress brings a Maß and a Brezn (press Ⓐ for a sip or a bite; the first sip is a "Prost!"
with the whole table). Ride the carousel or go round once on the Ferris wheel. Grown-ups in
Lederhosen and Dirndl stroll about, and now and then the beer garden sways along to the band.
Walk down the side street through the WEIHNACHTSMARKT gate to the Christmas market. It's evening
there and the lights are on. Buy roasted chestnuts, a chocolate fruit skewer or chips at the huts
and Lina eats them bite by bite, get a gingerbread heart, ride the carousel (it plays "O Tannenbaum"),
or get into the little train at the station and go round twice. Children skate on the ice rink; step
onto the ice and Lina glides about too. Touch the big Christmas tree and its lights put on a show.

In December and January it's winter: snow falls, the grass, roofs and trees are white, and Lina,
her bike, the cat and everyone else leave tracks in the snow that slowly fill in again. On the 1st of
February the snow is gone by itself, and next December it comes back. Add `?season=winter` or
`?season=summer` to the address to see either one on any day.

## iPhone and iPad

Open the site in Safari, tap Share, then **Add to Home Screen**. Lina gets her
own icon and runs fullscreen like an app. The on-screen controls show up as soon
as you touch the screen.

The icons in `icons/` are drawn from the game's own sprites. Run
`tools/make-icons.sh` to render them again (it needs Google Chrome).

## Code layout

- `js/util.js`: pixel drawing helpers and auto-outlined sprites
- `js/sprites.js`: Lina, her pink woom bike, the cat, icons
- `js/props.js`: houses, trees, playground, furniture, traffic lights, building site
- `js/scenes.js`: the street, the crossroads, the park and the three house interiors
- `js/kita.js`: the kindergarten: the building, its rooms and garden, and the other children
- `js/wiesn.js`: the Oktoberfest: the gate, beer tent and tables, carousel, Ferris wheel, gingerbread stand and the grown-ups in Tracht
- `js/snow.js`: winter: when it snows, the snow blanket, snow on roofs and trees, footprints and tyre tracks, falling flakes
- `js/xmas.js`: the Christmas market: the gate, food huts, Christmas tree, ice rink and skaters, the little train and grown-ups in winter coats
- `js/main.js`: game loop, movement, bike, camera, lighting
- `js/audio.js` / `js/input.js`: synthesized sounds, keyboard, gamepad and touch
- `sounds/`: the few recorded sounds (Lina's "yay")
