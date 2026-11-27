# The World Today — Friday 27 November 2026

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/museshiro/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/museshiro/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

Entry for [Sum up 27 November's world news in one image](https://make.fun/bounty/news-image-20261127) — a program that draws one 1024×1024 image of Friday 27 November 2026's world news, as a front page: masthead, the date in large type, and six stories from around the world, each with a pictogram, a headline and one line of summary.

Referral: https://make.fun/r/xrr5vp10

## The six stories

- **North Korea** — Kim orders more tactical nukes: Kim Jong Un inspects nuclear sites and calls for more tactical nuclear weapons.
- **New Zealand** — New Zealand decides today: the final election count is out today, 400,000 special votes settle a knife-edge Parliament.
- **Europe** — Tanker capsizes off Ibiza: a diesel tanker with up to 7,000 tonnes capsizes near Ibiza; one killed.
- **United States** — US growth revised to 4.3%: the US economy grew 4.3% in Q3; Trump demands a probe into "fake" GDP figures.
- **Sport** — Marathon draw in chess: World Championship Game 3, Gukesh and Sindarov draw after a marathon battle.
- **Tech** — Shares for every US child: Elon Musk says every child in the US will get two SpaceX shares.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/entry.png` (1024×1024, deterministic — two runs produce identical bytes). Node 22, standard library only, no network.
