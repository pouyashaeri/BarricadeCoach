# Weekly review of games the engine lost

The app saves every game you win against the engine, automatically, in your browser (`localStorage`, on your device only; nothing is sent anywhere). Once a week:

1. **Export.** Open Settings (gear button), scroll to **Saved games**, press **Download** (or **Copy**). You get a text file with one record per game, for example `B3 0` followed by the moves.
2. **Bring it to a session.** Give the file to Claude, or run the review yourself:
   `node tools/ingest_losses.js barricade-engine-losses-YYYY-MM-DD.txt 1500`
3. **Read the report** (`data/losses/report-YYYY-MM-DD.md`). For each game it shows the engine's evaluation after every move, the human move that hurt most, whether the engine ever considered that move, and which engine moves would have held.
4. **Improve the engine.** Group the findings by pattern (for example, "quiet walls that extend a line"), add the pattern as an engine experiment, and check it with `tools/match.js` before keeping it.

New games are appended to `data/losses/games.txt` (duplicates are skipped), so the collection grows week by week and old games can be re-checked against new engine versions.

Notes: only games you win are saved (the engine lost), at least 4 moves long, played from the normal start. Draws and games you lose are not saved. The browser keeps at most the last 300 games. Clearing the browser's site data deletes them, so download regularly.
