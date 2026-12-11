# Public data and reproducibility

Published schedules are real. Passenger counts, delays, walking times and hold limits in the demo are modeled inputs. No protected transport feeds or passenger data are bundled.

| Data | Official source / download | Use and attribution |
| --- | --- | --- |
| Dunaújváros workday routes 18 and 40 | [MÁV local timetables](https://helyimenetrend.mavcsoport.hu/hu/menetrendek/helyi-jaratok/dunaujvaros) | The three published stop times in the default replay are attributed to MÁV. Direct trip links are in the demo. This is a fixed historical timetable replay, not live travel advice. |
| Budapest | [BKK developer page](https://bkk.hu/bkk-partnerek/egyeb/gtfs-menetrendi-adatok-programozoknak), [download BKK ZIP](https://go.bkk.hu/api/static/v1/public-gtfs/budapest_gtfs.zip) | Attribute BKK; see its [data-source license](https://opendata.bkk.hu/data-sources). The app locally filters the public schedule into a user-selected connection. |
| Miskolc | [MVK timetable/developer page](https://mvkzrt.hu/menetrend/menetrendek), [download MVK ZIP](https://mvkzrt.hu/gtfs/mvkzrt.zip) | Attribute MVK Zrt.; link original, do not assume the same license as BKK. |
| Regional/local bus | [KTI public Volánbusz ZIP](https://gtfs.kti.hu/public-gtfs/volanbusz_gtfs.zip), [MÁV announcement](https://megallo.mavcsoport.hu/hirvonal/szabadon-hozzaferhetove-valt-volanbusz-menetrendi-adatbazisa) | Attribute MÁV/Volánbusz and the KTI feed endpoint. Actual selected feed determines coverage. |
| MÁV rail | [Official MÁV request form](https://www.mavcsoport.hu/node/17259) | Import a permitted rail GTFS archive once obtained. A rail archive was not tested. See provider terms before redistribution. |

Format reference: [GTFS Schedule](https://gtfs.org/documentation/schedule/reference/). The prototype imports standard schedule ZIPs, checks service calendars and date exceptions, uses times above 24:00, and checks regular boarding/alighting flags. It excludes frequency-only trips and does not infer a trip when a required stop time is blank.

## Real acceptance cases (service date 11 December 2026)

- **Miskolc (recommended for the video):** Búza tér **638674**, search from **17:00**. Example: route 28 at **18:19** → route 20 at **18:20**, destination **Szeles utca**. A same-route fallback leaves at **18:35**. If selecting manually, set **Delay 0**, **Walk 2**, **Buffer 1**, **4** transferring and **12** through riders, **Max hold 2**, **Age 1**. The ready time is 18:22; hold 2 minutes vs waiting for 18:35. This models 28 passenger-minutes saved, not an observed result.
- **Volánbusz:** Kecskemét, autóbusz-állomás **hkir_325727**, search from **16:00**. Example: route 5237 at **16:00** → route 5205 at **16:00** to **Kecskemét, aluljáró**; verified fallback **16:45**.
- **Budapest:** Astoria M **F01012**, search from **20:00**. Example: tram 49 at **20:01** → trolleybus 72 at **20:01** to **Kálvin tér M**; next same-route service **20:11**.

Provider archives roll over; keep the exact downloaded version for reproducing historical cases or select a service date included in a newer feed. Test evidence is in `tests/real-feed-results.txt`. Source archives remain outside the repo.
