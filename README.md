# Duskbrook — A Stream Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ehzugzvn/garden-duskbrook/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ehzugzvn/garden-duskbrook/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A valley garden at dusk, entered in [make.fun's best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). A stream runs through the beds: dig channels to route its water to your crops, top up dry soil with the brass watering can, and watch four crops grow on different schedules while the seasons turn the stream from spring melt to summer low water.

## Play

- **Plant** — pick a seed (1–4 or click a seed packet), click an empty bed.
- **Water** — press W / Space, or click a growing bed. Soil moisture carries between days.
- **Dig channels** — press C, then click a dashed channel slot (5 coins). The stream waters that bed every day; spring melt flows strongest.
- **Harvest** — press H on a glowing ready crop, or click it. Harvests sell for coins.
- **Buy seeds** — press B for one more of the selected seed.
- **End the day** — press E. Crops grow, the stream flows, moisture carries over. A day summary appears.
- **Move** — arrow keys / WASD move the gardener between beds. M mutes, P toggles the dusk pad.

## Crops

| Crop | Days | Cost | Sells | Thrives in |
| --- | --- | --- | --- | --- |
| Brookmint | 2 | 5 | 12 | Spring |
| Roseberry | 3 | 8 | 20 | Summer |
| Duskplum | 4 | 12 | 32 | Autumn |
| Lantern Pumpkin | 5 | 15 | 45 | Autumn |

A crop in its thrive season grows an extra day per day-end — if its soil is moist enough.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files, all art drawn in canvas code, all sound synthesized with WebAudio.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).

## Screenshots

Four staged states, each a real render of the game's own code:

1. `1-cover.jpg` — `?shot=cover`: Day 3, spring melt, every growth stage visible, water flowing through a channel, gardener mid-watering.
2. `2-plant.jpg` — `?shot=plant`: Day 1, Brookmint selected, planting moment.
3. `3-harvest.jpg` — `?shot=harvest`: Day 8, summer low water, mature glowing crops and a full harvest basket.
4. `4-season.jpg` — `?shot=season`: Day 18, autumn, steady stream, plums and pumpkins thriving.
