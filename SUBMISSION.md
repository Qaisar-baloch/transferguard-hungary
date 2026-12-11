# WFEO Challenge 3: submission and five-minute video

## Do this today, in this order

1. Open the [WFEO brief](https://worldengineeringday.net/hackathon/2027-challenge-3/) and [Zealous opportunity](https://zealous.co/worldfederationofengineeringorganizations/opportunity/wfeo-hackathon-2027/). **Aim to submit by midday Hungary time on 12 December.** This is a safety buffer, not the official cutoff. [WFEO publishes 12 December 2026 at 23:59 UTC](https://worldengineeringday.net/hackathon/), which is 00:59 CET on 13 December; the portal previously showed a different clock with no visible timezone label. Check the actual countdown when you log in and do not leave the upload until the last hour.
2. Check the team: **3–5 individually registered participants**, **one team submission**, an engineering-student team lead per the Zealous listing. Prepare the names and a photo that includes every member. Keep the roster/photo out of the public GitHub repo. Let one person own the Zealous entry.
3. One teammate records the offline demo, a second edits the English draft below and another collects the team details/photo. Budget roughly **30 min** to rehearse, **60–90 min** to record/export plus subtitles if needed, **30 min** to polish the written entry, and **if the portal permits** allow at least **one hour** for uploads and corrections.
4. In Zealous use **Apply Now**, sign in and choose **Challenge 3** where requested. Follow the portal’s actual field formats and limits. Prepare the **five-minute video**, **short English write-up**, **all-member team photograph** and **participant names**. If the video isn't in English, add English subtitles. Add a repo or demo link only if appropriate in the form. If using a shared link, verify access in a private browser window. Submit once and keep the confirmation or entry ID.
5. If time is tight, submit an accurate working offline demo instead of delaying for GitHub Pages, live data, or model tuning.

## Screen recording (five minutes)

| Time | Show / say |
| --- | --- |
| 0:00–0:35 | Team and problem: “A small feeder delay can cause a much longer wait for the next service.” |
| 0:35–1:10 | Explain the difference: journey planners tell passengers what is scheduled; TransferGuard helps dispatchers decide whether a brief hold is worth it. |
| 1:10–2:25 | Run **Dunaújváros replay**. Show 22:30/22:39/22:59 as published timetable inputs, then the assumed delay and passenger counts. Explain **80 vs 32 passenger-minutes**, four transfers, two-minute hold. |
| 2:25–3:10 | Click **Longer walk** and then **Stale estimate**. Explain why the hold stops being recommended. Reset between cases. |
| 3:10–3:55 | Import Miskolc or use an already loaded example and show its source, stop, service date and fallback. If running low on time, show the import interface and explain what was actually tested; do not claim a live feed. |
| 3:55–5:00 | Explain shadow-mode rollout, accessibility assumptions, data limits and what the pilot would measure. Close on how the dispatcher retains control. |

## Written submission draft (replace bracketed items)

**TransferGuard Hungary — Challenge 3: Smart, Digital and Data-Driven Transport**  
**Team:** [Team name and registered members]

**Problem.** When a feeder arrives late, passengers can miss a connection and wait much longer for the next service. Holding the connector can help, but it delays passengers already aboard. TransferGuard shows dispatchers who gains and who loses time before they decide.

**Technical design.** Public schedules come from a verified replay, a locally imported GTFS ZIP or manual entry. The importer resolves the date-specific service, station and a later same-route trip serving the selected downstream stop. Scenario inputs supply an arrival estimate, its age, walking and boarding time, passenger counts and the permitted hold. The decision engine calculates the earliest ready time and compares leaving on schedule with the smallest feasible hold. It withholds a recommendation when the estimate is stale or no suitable fallback can be assessed. The dashboard compares missed transfers and passenger-minutes; a human retains authority. A separate local ETA experiment can use historical observations, but the prototype's default replay does not rely on AI or on a live prediction feed.

```text
Published timetable ─┐
Delay and walk inputs ├─> Match trip and destination
Counts and hold cap ──┘       └─> Compare leave vs hold
                                      └─> Explain result to dispatcher
```

**Prototype and results.** The offline browser app includes a published MÁV workday replay at Dunaújváros central bus station and accepts standard GTFS imports. A simulated eight-minute feeder delay and a three-minute transfer-and-boarding time put four riders at the connector at 22:41. Leaving at 22:39 pushes them to 22:59, or 80 passenger-minutes. Holding two minutes instead adds 32 passenger-minutes across 16 riders. The modeled difference is 48 passenger-minutes and four transfers. A longer walk breaks the connection under the configured hold cap. The import flow was tested on BKK, MVK and KTI/Volán schedule files. These are engineering demonstrations, not measured operator savings.

**Feasibility and upkeep.** The prototype needs an existing computer, browser and public schedule; it requires no new hardware, paid API, or cloud runtime. A real one-hub pilot would need current vehicle timestamps, usable walking-time estimates and aggregate rider counts. Costs come from feed integration, staff training and review, not the local demo. Keep schedules refreshed, audit the hold caps and display stale-data warnings. Test first in shadow mode: compare proposals with existing practice without issuing vehicle instructions.

**Inclusion and impact.** Trips with long gaps and riders who need more time to transfer are particularly important to test. Pilot metrics should include missed connections, delay distributions, downstream impacts and the results for different walking-time scenarios. Validate actual station access and waiting conditions with the operator and riders before use. The prototype does not establish fuel or emissions savings or automatic nationwide operations.

### Preflight

- [ ] Correct challenge and team details, one submission only.
- [ ] All team members individually registered, one group photo.
- [ ] Five-minute video reviewed; English subtitles if applicable.
- [ ] English write-up, no placeholders, schedule sources credited.
- [ ] Preview the portal entry and check that assets open.
- [ ] Submit and save the actual receipt.
