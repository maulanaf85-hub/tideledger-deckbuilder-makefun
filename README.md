# Tideledger — Roguelike Deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/maulanaf85-hub/tideledger-deckbuilder-makefun/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/maulanaf85-hub/tideledger-deckbuilder-makefun/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

**Tideledger**: every card you play is an entry in the harbour ledger —
and raises the tide by one. At tide 5 the water breaks: your cards gain
their **flooded form**, but the foes ride the surge for bonus damage.
Finish the fight before the ledger drowns.

**240 cards (720 forms) · 64 relics · 48 foes · 9 bosses · 36 events ·
3 acts × 16 rooms.**

## How to play

| Control | Action |
| --- | --- |
| Click a card / keys 1–9 | Play it (3 energy per turn, hand of 5) |
| Click a foe | Target it |
| End Turn button / Enter | End turn — foes act on their shown intents |
| Click a glowing map node | Chart your course |
| M | Mute |

Draft 1 of 3 cards after every fight, buy and remove cards at the Low
Tide Market, rest or upgrade at a dry ledger-desk, gamble at 36 harbour
events, and take relics from elites and bosses. Enemy **intents are
always readable** — attack, block, buff or debuff — so every turn is a
plan: spend energy now, or hold block against the hit you can see coming,
knowing each card played brings the flood one step closer.

## What's inside

- **240 cards** generated from 40 harbour verbs × 6 cargo suits, each in
  **3 forms** — plain, upgraded (+), and flooded (≈) — **720 forms**.
  Damage, block, draw, energy, poison, strength, vulnerable, weak, heal
  and gold, alone and combined; every card also raises the tide.
- **64 relics** (16 kinds × 4 materials), each a real rule: free first
  card, flooded form a tide earlier, elites dropping extra relics…
- **48 foes** (12 archetypes × 4 tempers) with readable intents, and
  **9 named bosses** — the Harbourmaster, Kraken of the Manifest,
  THE LEDGER ITSELF.
- **36 events** across the acts, shops with card removal, rests with
  upgrades, and a branching **3 acts × 16 rooms** chart where the road
  ahead is always visible.
- The tide mechanic: play fast and flood your own cards stronger, but
  flooded foes hit harder on the surge. Deck-building is tide management.
- Procedural WebAudio (card slaps, coin clinks, boss bell), title, map,
  draft, shop, event, rest, victory and defeat screens with run tallies.

## Run it

Static files, no build step, no network: open `game/index.html` in a
desktop browser, or `node serve.ts` and visit http://localhost:8080.
`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in dossier.

Source is split one job per file under `game/src/`: `config.js` (acts,
foes, bosses, relics, events), `cards.js` (the 240-card pool and its
forms), `map-gen.js` (the branching chart), `render.js` (harbour, foes,
intents, hand, map), `audio.js`, `shots.js` (screenshot staging) and
`main.js` (state machine + combat). MIT licensed.
