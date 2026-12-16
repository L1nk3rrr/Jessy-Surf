# Park Dash and gameplay sound

The original minute-long score uses four eight-bar phrases, syncopated drums, bass, muted keys and a mallet hook. The 28 effects are synthesized from pitched envelopes and filtered noise. No external recordings or samples are required.

## Rebuild

Run `node scripts/audio.mjs` with FFmpeg and libmp3lame installed. Commit both files under public/audio together with src/cues.json. The normal Pages build uses the committed files directly. The assets add about 1.3 MiB when both channels are enabled.

## Playback

The start gesture unlocks a single Web Audio context. Each enabled channel loads once. Pausing suspends the context, resuming preserves the music position and capture stops the loop. The music note and speaker control separate persistent preferences. Slow connections may delay the first cues. Missing audio leaves the simulation playable.

Soundtrack observes the run without consuming course randomness. Ground cadence follows distance, alternates four paw sounds and stops during a slide or flight. Anya and Slavik have heavier footfalls. Water and mud have separate wet impacts. Flight chains use a quieter pitched pickup than ground bonuses. The word, shield, monster and pursuit use distinct feedback cues.

## Verification

Run `npm test` and `npm run build`. Start the preview on port 4173 and run `npm run test:browser`. The browser tests inspect decoded playback and sample the loop with an analyser, exercise pause and mute, and reload with both channels disabled. Repeat with GAME_URL pointing to the release. Physical phone volume and browser interruptions need device testing.
