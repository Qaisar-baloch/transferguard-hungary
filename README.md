# TransferGuard Hungary

An offline-first WFEO Challenge 3 prototype. It helps a transit dispatcher compare a short hold with departing on time. It does not send vehicle commands or claim live or nationwide operational coverage.

## Run now (Windows)

1. In File Explorer, right-click the project ZIP and choose **Extract All**.
2. Open the extracted `TransferGuard-Hungary` folder. Double-click `index.html`. If asked, use current Microsoft Edge or Chrome. No install or server is needed to run the included build.
3. **Dunaújváros replay** opens with a published 22:30 route 18 feeder and 22:39/22:59 route 40 options. It should recommend **Hold 2 min**, avoid **4** missed transfers and show **48** passenger-minutes saved. Click **Longer walk** and **Stale estimate** (click **Reset replay** between them).
4. **Read [SUBMISSION.md](SUBMISSION.md)** for the timed demo, upload checklist and draft. A second real example is in [DATA-SOURCES.md](DATA-SOURCES.md).

If you only received `TransferGuard-Hungary-Offline.html`, save and open it in Edge/Chrome. It runs the same demo and includes a **Save project ZIP** link generated from the embedded archive, independent of the ChatGPT ZIP attachment.

## Import a different Hungarian timetable

1. Download a **static GTFS ZIP** using [DATA-SOURCES.md](DATA-SOURCES.md). Do not unzip it. Choose the smaller **MVK Miskolc** feed first on an older laptop.
2. In the app, choose **Import GTFS ZIP** and select it. Type a stop name or ID. Select the corresponding option, service date and start time then click **Find scheduled trips**.
3. Click **Choose an example connection**, or choose a feeder, connector and downstream stop manually then click **Use selected connection**. A later same-route trip must serve that stop. Use the same date and specific stop IDs in the tested scenarios if you plan to screen-record them.
4. Adjust the scenario inputs. The feed supplies scheduled times only. Delay estimates, walk times, counts and policy limits are assumptions unless the operator provides and validates them.
5. The synthetic ZIP under `examples/` can test import completely offline: search `Example Central`, select `2026-12-11`, start `24:00`, then choose an example. For a useful hold in this fixture set delay to 6 minutes, walk to 2, buffer to 1, and cap to 2. Here 24:xx refers to after midnight on the original GTFS service day.

Use a 64-bit current Edge or Chrome for import. Full Budapest and Volánbusz feeds are large; querying streams the schedule twice. Wait for the status to change, or use Miskolc/the embedded replay on a low-memory machine. A synthetic sample under **Optional local ETA model** shows the method, not measured prediction accuracy.

## Develop

| File | Purpose |
| --- | --- |
| `src/core.js` | Hold policy, service-day times, optional local regression |
| `src/gtfs.js` | ZIP/CSV reader, calendars, station and downstream matching |
| `src/ui.js` | Inputs, searches, decisions, sensitivity checks |
| `src/page.html` | Page layout and styles |
| `build.py` | Inlines source into the standalone `index.html` |
| `tests/check.cjs` and `tests/ui.cjs` | Core, import and UI wiring tests |
| `tests/probe-real.cjs` | Reproduce an acceptance test on a provider ZIP |
| `examples/` | Small synthetic GTFS fixture and its generator |

Open the folder in VS Code. Edit files under `src/`, not the generated `index.html`. Ensure Python 3 and Node.js 24+ are installed if you want to rebuild and test. In the VS Code terminal, from the project root:

```powershell
py build.py
node tests/check.cjs
node tests/ui.cjs
```

If `py` is missing but Python is installed, try `python build.py`. Reload `index.html` after rebuilding. No npm dependencies are needed.

## Upload to GitHub

1. Sign in to GitHub and create a repository named `transferguard-hungary`. Start **private** unless your team agrees that the code can be public. If using the browser upload, initialize the repository so the **Add file** menu appears.
2. Use **Add file → Upload files**. Drag the **contents** of the extracted project folder into the upload, keeping `src/`, `tests/` and `examples/` intact. The repo root should have `index.html`, not another `TransferGuard-Hungary/` wrapper. Commit as **Add TransferGuard prototype**. Do not upload full operator ZIPs, access tokens, the team photo or participant records. The included synthetic test ZIP is safe to commit.
3. Optional live demo: if Pages is available for that repository’s visibility/plan, go to **Settings → Pages → Deploy from a branch → main → / (root) → Save**. Open the generated URL in a browser and run the Dunaújváros replay again. GitHub Free generally requires a public repo for Pages; do not make a repo public just to meet the deadline unless your team agrees.
4. The hackathon video and written submission come first. If hosting is not ready, record the offline build. Hosting isn’t listed among the required Zealous submission assets.

Optional terminal path for an **empty** remote (do not enter the angle brackets):

```text
git init -b main
git add .
git commit -m "Add TransferGuard prototype"
git remote add origin https://github.com/YOUR-USERNAME/transferguard-hungary.git
git push -u origin main
```

Official guides: [uploading files](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository), [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Design limits

This is not a nationwide live routing service. It supports different Hungarian providers one static feed at a time, or any location through manual input. It groups platforms only via supplied GTFS parent IDs; separate stop IDs, cross-feed interchanges, frequency-based trips and live cancellations are not integrated. It evaluates a single connection and one downstream stop, without passenger manifests, downstream holds or rerouting. The local model must beat the unchanged-delay baseline on held-out rows before it can populate the scenario. Keep any inference advisory. See the submission draft for a shadow-mode pilot plan.
