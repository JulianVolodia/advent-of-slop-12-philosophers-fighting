# Philosophers Fighting

A pixel fighting game for [Advent of AI Slop](https://advent-of-slop.quesma.com), day 12 (December 2026). Two thinkers
fight under a Christmas tree. Every hit makes the attacker speak: the speech balloon carries a claim, a parody of the
thinker's ideas.

Play at `https://julianvolodia.github.io/advent-of-slop-12-philosophers-fighting/`.

## How to play

- Title: press Space, Enter or the Start button on a pad.
- Choose a thinker with left and right, then punch to lock in. Kick steps back.
- Best of three rounds. Punch hits for 7, kick for 11. Guarding cuts the damage to a fifth.
- Player 1: A D move, W jump, S guard, F punch, G kick. Player 2: arrows, K punch, L kick.
- Two gamepads: pad 1 is player 1, pad 2 is player 2. Left stick or d-pad moves, A punches, B kicks, X or down guards,
  Y or up jumps, Start starts.

- M mutes the music and the voices.
- The music follows the fight: when player 1 has more life it turns bright, when player 2 does it turns dark, and on
  a tie it is a drone. It speeds up when the trailing fighter is under 30 life.
- A punch and a kick make the thinker say different things, and the punch is spoken quicker and higher.

Thinkers: Nietzsche, Fromm, Socrates, Kant, Sartre, Descartes.

## Sources

- No external pictures, sounds or fonts. The sprites, the tree and the snow are drawn in code.
- The music is synthesized in the browser with the Web Audio API. The voices are the browser's own speech synthesis,
  so they sound different on each device.
- The quotes in the speech balloons are invented parodies, written for this game. They borrow the names and a few ideas
  of the thinkers and nothing else.
- The font is the system monospace font.

## How it was made

Made with Claude Code, using Claude Haiku 5.5 (`claude-haiku-5-5`). The game is one TypeScript file
(`src/main.ts`) drawn on a canvas, with Vite and pnpm. Token count: not tracked.

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck and build to dist/
```
