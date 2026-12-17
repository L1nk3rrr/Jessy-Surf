# Chase encounters

The seeded recovery routes reserve gaps for encounters using the route's
existing distances. Encounter placement does not consume any draws from the
obstacle, mud, or Anya random stream. Scooter gaps extend to 47 metres so
Jessie gets 25 metres of warning and 18 metres to prepare for the following
gate. At warning onset, Jessie automatically steers into the scooter's lane once.
Manual steering can then take her out of its path before impact. Armor can absorb the hit.

Salo runs through the center lane with trucks on both sides. Jessie can hold
five pieces and can spend them on a cleanup distraction while in danger. The
distraction clears danger and protects Jessie from Slavik for four seconds.
Dried fish protects Jessie for ten seconds. Slavik eats for the first second,
then drops behind and returns gradually once the timer ends. Hits during
either distraction can still slow or stagger Jessie.

The ball pickup opens a three-second offer. Activating it launches the ball
and gives Jessie seven seconds of faster running and temporary armor.
Existing mud charges stay banked while ball armor is active. Timers use the
120 Hz gameplay clock and freeze while paused. A fresh Run clears all
encounters, inventory, and effects.

Run.events exposes the position, lane, and resolution of upcoming encounters.
The scooter's targetLane is assigned at warning onset. Run.canPoop and
Run.ballOffer drive the action buttons, with Run.act("poop") and
Run.act("ball") handling activation. Run.ballLaunch.age is in ticks.

## Valley weather

Every 10,000 points starts a transition that completes over the following
1,000 points. The cycle moves from clear daylight through rain, dusk, rainy
night, and dawn. Lighting, fog, and rain opacity follow score. Rain movement
follows run time and distance, so pause freezes it and a reset restores
daylight.
