# Queen's Domain — Save Monitor

**English** · [Русский](README.ru.md)

An offline, single-file web tool that reads **Queen's Domain** save files and shows your progress:

- 💀 **Skulls** — a checklist of all 62 statically placed skulls across 21 locations, with hints on where to look (extracted from the game's own files). Collected/not-collected comes **only from the save** (`SavableActorStates`): a taken skull never flips back, because its actor stays in the save's state map.
- 📖 **Bestiary** — kill counts grouped by creature, the 13 missing types, and the service types/duos that the game does not count (186 counted types in total).
- 📈 **Progress** — main counters (skulls turned in, chests, secret doors, treasures, XP, level), completed areas and the full challenge list from the `Challenges` file.

![Skulls tab](docs/screenshot-wide.png)

## Try it

Open the GitHub Pages page: **https://direct808.github.io/queens-domain-save-monitor/**

…or just download [`index.html`](index.html) — the whole tool is one self-contained file and works completely offline.

## How to use

1. Open the page.
2. Pick your save files (drag & drop works too):
   - `World0.sav` — the world save;
   - `Challenges` — the challenges file.

   Both live in `%LOCALAPPDATA%\QueensDomain\Saved\SaveGames\<steam-id>\`.
3. That's it — the files are parsed in your browser. Nothing is uploaded anywhere; the page makes no network requests.

Files must be re-selected after a page reload (browsers don't remember file handles).

## Language

The interface language is taken from your browser settings by default. The **RU/EN** switch in the top-right corner is remembered in `localStorage`.

## Notes on the data

- The game files place **62 skulls** statically in the `.umap` levels; the game counts up to **69** — the remaining 7 appear via scripts/puzzles in secret places, so they are not in the checklist.
- The bestiary total is **186** counted types; service types and duos (except a few boss phases/groups) are not counted by the player and are listed separately.
- Some creature names are marked **†** (approximate): the localization has no separate name for those types.
- The page is an unofficial fan-made tool. Queen's Domain is the work of its authors; all game data shown here was extracted from the game's own files.

## Repository layout

| Path | What it is |
|---|---|
| `index.html` | the whole tool — one self-contained file, published via GitHub Pages |
| `src/qd-template.html` | page template (UI, i18n dictionaries RU/EN) |
| `src/qd-parser.js` | GVAS save-file parser (world + challenges) |
| `src/qd_db.json` | game database: skull GUIDs/placements, bestiary, challenge names (RU/EN), area notes |
| `src/build.py` | assembles `index.html` from the sources above |

## Building

```sh
python src/build.py
```

Python 3, standard library only. The database in `src/qd_db.json` was extracted from the game's pak/level files with one-off scripts; to refresh it for a new game version you would re-run that extraction (see the commit history / ask the author).

## License

[MIT](LICENSE)