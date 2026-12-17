# Ideas

Things to build later. Not started yet.

## Arenas (instead of levels)
There is no winning. Every run ends with "You got rainbowed."
- Pick an arena at the start. Each has its own shelf layout (maybe a center pillar
  to wall-flip off) and its own best score.
- Runs stay endless. Bosses loop: Giant at 25, Sensei at 50, Giant at 75, then the
  arena's own boss at 100, then the loop starts over.
- Each arena's 100-kill boss is deeply unserious and nearly impossible to kill, in the
  spirit of the SkiFree monster. Original designs, not copies. Ideas:
  - The Slow One: an ordinary stickman who strolls at you with 10,000 health. Immortal
    snail energy: you can't really kill him, just keep away forever. Touch = death.
  - La Chancla: tiny, unbothered grandma with more health than the Giant. Lobs
    slippers in arcs like grenades; they burst into rainbow splats on landing.
    Look: shorter than the hero and hunched (curved spine), hair bun, little round
    glasses, triangle stick-figure dress, cardigan lines over the shoulders, fuzzy
    pink slippers (her only color). Throws one, has one bare foot, pulls a new one
    from her cardigan pocket. Slow shuffle, sets down a mug of tea before the fight.
    Big overhand windup with a "!" before each throw.
    She's after the mess, not the hero: her slippers rainbow stickmen too.
    Survive the timer and a TV flickers on; she shuffles back to her armchair. If her
    health hits zero she doesn't get rainbowed, she just sits down: "Fine. Wipe your
    feet next time." Death message: "You got chancla'd."
- Boss loop per arena: the Giant at 25 and 75 in every arena (with Rainbow Mode),
  the arena's own sub-boss at 50, and its joke finale at 100.
  - Arena 1, Page One: Sensei (50), The Eraser (100). Built.
  - Arena 2, Grandma's House: Dust Bunny (50), La Chancla (100), plus Sophy. Built.
  - Arena 3, The Long Hallway: Ink Blob (50), The Slow One (100). The darker arena. Built.
  - Arena 4, The Bear Cave: a huge bear sleeps in the middle the whole time (bouncy belly,
    snore Zs you can stand on, gunfire makes it grumble and drop stalactites). The Cub (50)
    bursts out of it; the Clown Car (100) is every bear that was in there. It never wakes. Built.
  - Arena 5, Grandpa's Farm: barn, hay, tractor, coop, cornfield, Grandpa asleep on the porch,
    and Buster (Grandpa's real border collie): frisbee, zoomies, herding, naps. The Rooster (50)
    crows shockwaves; Grandpa (100) mows the lawn until Grandma rings the dinner bell.
    "Get off my lawn." Built.
  - Arena 6, Uncle's Creepy Cabin (Casey's idea): dark cabin, lightning, glowing-eyed
    stickmen, a shotgun instead of the pistol, the trap door, and SPOOKY TIME (the lamp, the
    deer head and the whole cabin laugh, with real sound). The Hand (50) and the Tree (100). Built.
    Casey's recordings of the laughs are coming to replace the synthesized ones.
  - Arena 7, The Waiting Room (Claude's pick): stickmen take a number and only come when called,
    every kill calls the next; hold music; Doug on the phone puts stickmen on hold. The Printer
    (50, PAPER JAM) and the Clerk (100, DENIED stamps, closes at 5:00). Built.
- The Long Hallway (arena 3), built:
  - Dim hotel hallway in ink: identical numbered doors, runner carpet, flickering
    fluorescent tubes with light cones, darker paper. Shelves: vending machine,
    luggage cart, radiators, overhead pipes.
  - The hallway loops: walk off one side and come back on the other. No walls, so no
    wall flips here; the first arena that changes the rules, not just the scenery.
  - Stickmen come out of the doors (any door can creak open).
  - Rainbow splats glow faintly: the more mess you make, the more you can see.
  - Ink Blob (50) swallows the lights one by one; the hallway goes dark.
  - The Slow One (100) never leaves. No timer: he keeps strolling after you for the
    rest of the run while the loop continues around him. 10,000 health, touch = death.
    Death message idea: "He was always going to get you."
- Dust Bunny: a huge dust ball rolls out from under the couch. Every hit splits it
  into smaller, faster dust bunnies until the floor is a fluffy swarm.
- Ink Blob: spreads instead of splitting. Oozes along the floor leaving ink puddles
  that slow you, drips from the ceiling, swallows the hallway lights and lurks in
  the dark between flickers. Your rainbow splats are the only light.
- Code is split into a shared engine plus one file per arena and boss (see README).
- Start screen with an arena picker and a best score per arena: built.

## Share results button (zero maintenance): built
On the game-over screen, a Share button that copies text (or opens the phone's share
sheet) like: "I got rainbowed by the Sensei at 154 kills on Page One. rainbowed.ca"
No server needed, and every share is a link back to the game.
- Arena idea, The House: shelves are real furniture (bookshelf, kitchen counter, top
  of the fridge), with mugs, plants and books on them and a ceiling light overhead.
  This is Sophy's home arena. La Chancla is the natural 100-kill boss here.
- A better gun hidden somewhere hard to reach in each arena still fits here.
- Difficulty currently stops ramping around 45 kills. Fine for now; revisit if it
  gets too easy or someone crushes a leaderboard.

## Numpad controls (Lode Runner style)
Keep WASD too, since many laptops have no numpad. Read the physical key so it works
with Num Lock on or off.
- 4 / 6: move left / right
- 8: jump (press again in the air to backflip)
- 2: crouch / drop through a shelf
- 5: fire, auto-aimed at the nearest enemy (no mouse in this layout)
- 7 / 9: rising kick up-left / up-right. Good for reaching the Giant's face.
- 1 / 3: low sweep kick left / right that trips enemies

## Sophy (the cat), chaotic neutral
Only appears in The House arena, not every arena.
Sophy is a real cat: a torbie (tortoiseshell tabby), brown tabby stripes with warm
orange patches, dark stripes down her forehead, round face, solid loaf build.
- Drawn as an ink-outlined loaf with her orange patches. The only colored character
  besides the rainbows, so she stands out on the paper.
- Untouchable: bullets and rainbows go around her, enemies leave her alone.
- Now and then "SOPHY TIME" appears in big text and she rolls one of:
  - Nothing. Curls up on a shelf and naps. The most common outcome.
  - Swats the nearest stickman across the arena.
  - Knocks something off a shelf onto a crowd, or knocks the good gun down to you.
  - Very rare: she climbs the ceiling light that's been hanging there all along and
    drags it down on everyone.

## Better guns that change the reload
Started: supply crates parachute in every 15 kills with two guns or the rainbow
grenade launcher (6 shots). More crate contents can go in engine/weapons.js.
The base gun holds 12 shots and pauses to reload. Hidden or hard-to-reach guns on
each level could improve on that: a bigger magazine, a faster reload, or a gun that
barely needs to reload at all. That gives players a reason to go climb for them.

## Other ideas from the first night
- Shared leaderboard so friends can compete for the top score: built (arcade style,
  top 10 per arena, three initials)
- Power-ups dropped by enemies: shotgun, dual pistols, a "prism beam" laser
- Daily challenge: same enemy waves for everyone each day
- Spare boss: the Rainbow Thief (eats floor splats to heal)

## Google Play (maybe)
Wrap the web app as a Trusted Web Activity (PWABuilder or Bubblewrap). Needs a $25
developer account, 12 testers for 14 days, a privacy page and an assetlinks.json on the
site. Rename Sophy for the public build.

## Next arenas (fleshed out, not built yet)

### The Bluenose
On the deck of the Bluenose, the Nova Scotia racing schooner (the one on the dime), out at sea.
- The arena rocks: the deck slowly tilts with the swell, so you slide a little downhill and
  stickmen do too. Now and then a big wave crashes over the rail, shoves everyone across the
  deck and washes some of the rainbow paint off.
- Shelves: the cargo hatch, stacked lobster traps, the boom, the rigging, and the crow's nest
  way up top. The boom swings across the deck every so often: duck or get swept off your feet.
- Stickmen climb over the rails dripping wet, or swing in on ropes from the rigging.
- Sharks leap clean over the ship now and then, in an arc, and snap up anything in the air:
  stickmen, you, a grenade. A fin circling alongside warns you which side.
- Chaos agent, a seagull: steals things (your second gun, a crate) and flies off with them,
  or drops something on a stickman's head. "MINE." Gulls only take, never give... usually.
- The supply crate is a lobster trap on a rope.
- Sub-boss (50), the Lobster: a huge lobster hauls itself up over the rail. Hard shell from
  the front (bullets ping off), soft from behind, so you have to get round it. Scuttles
  sideways, snaps with both claws, and grabs you if you get close. KO: "BUTTERED".
- Finale (100), the Shark: a shark the size of the ship. Unkillable. It circles, then leaps
  across the deck jaws first; sometimes it rams the hull and the whole ship lurches. Survive
  until the lighthouse at Peggy's Cove comes into view: "LAND HO!"
- Death lines: "Man overboard." (the Shark), "You got chummed." (sharks), "Snip snip." (the
  Lobster).

### The Valley (dinosaurs)
A prehistoric valley: ferns, a smoking volcano in the background, a river and tar pits.
- Tar pits slow you down like the hallway's ink, and the volcano spits glowing rocks that
  land as hazards (and burst into rainbows when they hit stickmen).
- Shelves: a fallen log, rocky ledges, a giant fern, and the back of a sleeping Brontosaurus
  that sometimes stands up and wanders a few steps (the shelf moves).
- Stickmen are cavemen with clubs, coming out of the cave and down the ledges.
- Chaos agent, the baby T. rex (inspired by the Lego T. rex family on the desk): tiny, furious and
  very brave. It charges whatever's nearest, stickman or you, and flails its little arms at
  it. Now and then it steals an egg from a nest and runs off with it, starting a stampede of
  whoever wanted the egg.
- A pterodactyl now and then swoops down and carries a stickman off (or you, briefly, then
  drops you somewhere unhelpful).
- Sub-boss (50), the Triceratops: charges across the valley like a bull with a "!" first. Jump
  it or get launched; it hits the far wall and staggers, and that's your window.
- Finale (100), the T. rex family: the baby's parents (a big one and a medium one) stomp in
  together with the baby running between their feet. Unkillable, stomping shockwaves, roars
  that knock you back. The joke: every one of them has arms that are too short. Get right
  underneath one and it can't reach you, it just flails its little arms (and the family
  sometimes tries to high-five each other and can't). Survive until the meteor arrives: a
  giant rainbow meteor streaks in and wipes the whole valley in a rainbow ("EXTINCT"), and
  the run carries on.
- Death lines: "You got fossilized." (the T. rex), "Trampled." (Triceratops).

### Leonardo's Workshop (Casey's idea)
A Renaissance artist's workshop: parchment walls covered in sepia sketches, easels, a
half-finished painting, a hanging flying machine, notebooks of mirror writing.
- The stickmen are sepia sketches that step off the parchment, and they leave a blank spot
  on the wall where they were drawn. In this arena the rainbows are the only real colour.
- Shelves: the workbench, the easels, a scaffold, and the flying machine hanging from the
  ceiling (it swings when you land on it).
- Running gag, the portrait on the easel: her eyes follow you around the room, and her smile
  changes depending on how you're doing. Now and then she does something (a wink turns a
  stickman back into a sketch and it falls apart).
- Sub-boss (50), the Flying Machine: the hanging ornithopter breaks loose and flaps around the
  workshop, dropping paint pots and swooping at you. KO: "GROUNDED".
- Finale (100), the Vitruvian Man, who (in Casey's words) is trying to kick your ass. He
  steps out of his circle-and-square drawing with four arms and four legs. In his square
  stance he does a four-legged kick flurry; in his circle he cartwheels across the workshop
  like a wheel. Unkillable. Survive until the drawing is finished and he's pulled back onto
  the page: "BACK TO THE DRAWING BOARD."
- Death lines: "Perfectly proportioned." (the Vitruvian Man), "Grounded." (the Flying Machine).

### The Library
A quiet public library: tall bookshelves, reading tables with green lamps, a card catalogue,
a QUIET PLEASE sign, and the Librarian at the front desk, glaring over her glasses.
- The arena's rule is silence. Every gunshot fills the QUIET PLEASE sign (it lights up as it
  fills). When it's full the Librarian stands up and goes "SHHHHH!": a shush wave rolls across
  the room (a real, synthesized shush with the sound on) that knocks everyone back and puts
  your gun on silent for a few seconds (you can't shoot, only kick). Kicks, stomps and
  rainbows are quiet. So the library rewards kicking more than anywhere else.
- Shelves: the bookcases (with a rolling ladder that slides along them when you land on it),
  the reading tables, the card catalogue, the returns cart.
- Stickmen are patrons coming in the doors and climbing out from between the stacks. Some are
  reading and won't come for you until you make noise near them.
- Chaos agent, the returns cart: it rolls across the floor now and then, slowly picking up
  speed, bowling over stickmen (and you), and books fly off it.
- Sub-boss (50), the Encyclopedia Set: twenty-six volumes, A to Z, that march across the
  shelves in a line like a centipede. Shoot or kick them off one volume at a time; the head
  (volume A) is the only one that bites. KO: "COMPLETE SET".
- Finale (100), the Librarian: she's had enough. Unkillable. She patrols the aisles, shushes
  constantly (every shush silences your gun), throws heavy hardcovers in arcs, and fines you:
  getting hit takes a heart and a LATE FEE off your score. The only way through is quietly:
  kicks and dodging. Survive until closing time and she flicks the lights off and on:
  "THE LIBRARY IS NOW CLOSED."
- Death lines: "Your library card has been revoked." (the Librarian), "Volume Z got you."
  (the Encyclopedia Set).

### The Woods: built (arena 8)
A clearing in the woods at night: a big bonfire in the middle throwing flickering light, dark
trees behind it, a tent, a log pile, and a hand-painted sign nailed to a tree: TRESPASSERS
WILL BE TRAPPED. The woods are full of booby traps, and the stickmen keep walking into them.
- The joke: the traps (the Trapper's, see below) are killing the stickmen faster than you are. A trap kill doesn't count
  for you ("THE WOODS GOT ONE"), so you're racing the traps for your own score. Shoot them
  before the woods do.
- The traps (they get you too, so watch where you step):
  - Rope snare: yanks a stickman up into a tree by the ankle, where he hangs upside down
    swinging. Hanging ones are easy points if you get to them before the rope snaps.
  - Swinging log on a rope: knocks a whole line of stickmen over like bowling pins. Shoot
    the rope at the right moment to aim it.
  - Leaf-covered pit: a patch of leaves that looks like the floor.
  - Falling net: drops from a tree and bundles up whoever's under it.
  - Tripwire: sets off something different each time (a falling log, a bucket of pinecones,
    a tin-can alarm that brings more stickmen running).
- The bonfire: stickmen who wander into it run around on fire and light the others up.
  Kicking one into the fire counts as yours.
- Shelves: the log pile, the tent roof (bouncy), and low tree branches.
- Sub-boss (50), the Trapper: the guy who set every trap out here, and he's furious at you
  for wasting them. A big grizzled hunter in a plaid jacket, a fur hat and a beard you could
  lose a squirrel in. He stomps out of the trees complaining every time a trap goes off
  ("That was a GOOD snare!", "Do you know how long that pit took?!", "Those nets aren't
  free!"). He fights by setting new traps right in front of you, throws bear traps that snap
  shut where they land, and swings a big net. He walks right through his own traps because
  he knows where they all are. KO: he backs into his own snare and gets yanked up into a tree
  by the ankle, hanging upside down and still complaining. "CAUGHT".
- Finale (100), the Wolf in a Backpack (below): the one the Trapper was trying to catch all
  along. None of the traps work on him: he steps around the pits, chews through the nets and
  sniffs out the tripwires. Kill him and a smaller wolf climbs out of his backpack, and so on.
- Death lines: "The woods got you." (a trap), "You walked into that one." (a trap you shot off
  yourself), "Trapped." (the Trapper).

#### The Wolf in a Backpack (the Woods finale)
A big wolf wearing a hiking backpack. Kill him and the backpack unzips and another wolf climbs
out, a size smaller and wearing a smaller backpack. Kill that one and another climbs out, like
nesting dolls.
- Each wolf is smaller, faster and jumpier than the last. The big one is slow and takes a lot
  of hits; the little ones are quick, hard to hit and nip at your ankles.
- Each one drops its empty backpack where it died, so the floor slowly fills with little
  backpacks.
- The last one is a tiny wolf with a tiny backpack. Kill it and the backpack unzips and has
  nothing in it but a sandwich. Eat it (walk over it) for a heart back. KO: "UNPACKED".
- Death line: "You got wolfed. Several times."

### The Fishing Cabin (from a real fishing trip): built (arena 9)
3 a.m. in the living room of a fishing cabin. You're on the couch and can't sleep, because a
guy on an air mattress in the middle of the floor is snoring like a chainsaw. Rods and tackle
boxes everywhere, a cooler, waders hung by the door, a mounted fish on the wall, a ceiling fan.
Stickmen come in the door, the windows, and out from behind the couch.
- The Snorer: never wakes up, can't be hurt. Every snore is a shockwave across the floor (jump
  it; it only stuns you, it never takes a heart), and the snores slowly build all night. Big Z's float up off him, and you can stand on
  them and ride them up until they pop.
- The air mattress is bouncy. Land on it and he snorts, rolls over and squashes whatever's on
  the other side of him.
- Gear on the floor: stickmen trip over the rods and the tackle box. (Not built yet: a cast
  fishing rod that hooks a stickman and reels him in.)
- To do: swap the synthesized snore (sound.js, sfx.snore) for a real recording.
- The mounted fish on the wall starts singing at the worst moment.
- Sub-boss (50), the Mosquito: the one buzzing in your ear all night. Tiny, fast, really hard
  to hit; it buzzes around your head (with the sound on) and a bite stuns you for a moment.
  KO: "SPLAT".
- Finale (100), THE SNORE: he rolls onto his back and it gets apocalyptic. Every snore is
  bigger, the furniture shakes, the fan spins off the ceiling, the Z's fill the room.
  Unkillable: survive until the 5:00 alarm goes off for fishing, and he sits up wide awake:
  "Morning! Slept GREAT." KO: "5:00 A.M."
- Death lines: "You never got to sleep." (the Snore), "Bitten." (the Mosquito).

### The Precast Plant: built (arena 10)
The shop floor of a concrete precast plant. Forms, rebar cages, stacked pipe and manhole
sections, a mixer, a forklift, dust in the light from the high windows. A sign on the wall:
"0 DAYS SINCE LAST INCIDENT" (it's a seconds counter, and it resets every time anybody gets
rainbowed, so it never gets past about four).
- The overhead crane: runs back and forth on its rails with a manhole section hanging from
  the chains, beeping. Shoot the hook and it drops: whatever's under it is yours ("CRUSHED
  IT"). The piece stays where it landed as something to stand on, and the crane goes back
  for another. You can also ride the piece while it's hanging.
- Wet concrete: a freshly poured slab on the floor. Stickmen wade through it slowly, and if
  they're still in it when it sets, they're statues. Shoot a statue and it shatters (points).
  You get stuck in it too.
- Hard hats: the stickmen here wear them. The first headshot just knocks the hat off.
- The vibrating table: a platform that shakes everything on it up and down.
- The Foreman: wanders the floor in hi-vis with a clipboard, yelling about safety ("WHERE'S
  YOUR HARD HAT?", "That's not a rated lift!", "Who signed off on this?!"). The stickmen
  leave him alone. He stops the crane when he's under it. Hit him by accident and he writes
  you up.
- Sub-boss (50), the Foreman: he's had enough. Throws traffic cones and his clipboard, blows
  his whistle to call in a crew of stickmen, and slaps a lockout tag on your gun (it won't
  fire for a moment). KO: "ON BREAK" ("That's it. I'm taking my fifteen.")
- Finale (100), THE BIG POUR: the batch plant won't shut off and the whole floor starts
  filling with concrete. Unkillable: the level rises, so climb (the stacked pieces, the
  crane's load, the crane itself) while the stickmen wade after you. Survive until the
  quitting-time horn. KO: "QUITTING TIME".
- Death lines: "You're part of the product now." (the pour), "Written up." (the Foreman),
  "Crushed it." (the crane).

### Home for the Holidays (the Christmas level): built (arena 11)
Christmas Eve in a big decorated house: a tree with lights, stockings on the mantel, a
staircase with garland up to a landing, a front door with a wreath, snow at the windows.
Somebody rigged the whole place with slapstick booby traps before the stickmen broke in.
Unlike the Woods, these traps are YOURS: a stickman a trap gets counts for you, so the game
is luring them through (and not walking into them yourself).
- The swinging paint can: on a rope from the top of the stairs. Shoot the rope (or step on
  the top stair) and it swings down the staircase and bowls over everyone on it ("PAINTED").
  It leaves them a colour, and swings back up to reset.
- Tar on the stairs: a few black steps. Stickmen stick, lose their shoes and carry on slow
  ("STUCK"); you stick too.
- More traps, a few armed at a time: toy cars at the foot of the stairs (they slide the
  length of the floor), glass ornaments under the window (they hop about going "OW OW OW"),
  the red-hot front door knob, an iron down the laundry chute, a feather fan after the tar
  (tarred and feathered: they just stand there looking at themselves), icy front steps.
- The tree: shoot it for points and it sheds ornaments onto the floor (more to step on).
  Kick a stickman into it and it falls over on the lot of them, lights and all ("TIMBER").
- Night arena: warm light from the tree and the fireplace, fairy lights that blink.
- Sub-boss (50), the Carolers: four stickmen in scarves who come in the front door singing
  and will not stop. They move as a line and the notes they sing float at you. Each one you
  drop, the song gets more out of tune. KO: "SILENT NIGHT".
- Finale (100), the Man in the Chimney: something big is stuck halfway down the chimney
  (boots and a red suit, kicking). Soot, coal and badly wrapped presents come out of the
  fireplace (some presents are good: a heart, a second gun). Unkillable: survive until the
  clock strikes midnight, he pops free back UP the chimney, and a present drops for you.
  KO: "MERRY CHRISTMAS". (Kills on him count as naughty.)
- Death lines: "You walked into your own trap.", "Caroled.", "Coal for you."
- Not built yet: shooting the tree for ornaments, the hot door knob, the icy steps, and snow
  on the arena card through December.
