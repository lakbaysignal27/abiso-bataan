# Abiso Bataan

An independent, mobile-first public board for PAGASA advisories that name Bataan, with official source links for all 12 cities and municipalities.

Live site: https://lakbaysignal27.github.io/abiso-bataan/ · Public repository: https://github.com/lakbaysignal27/abiso-bataan

Abiso Bataan is a community project, not an official emergency service. Follow PAGASA, Bataan PDRRMO, and your LGU during an emergency.

## Data and coverage

- **PAGASA advisories:** the public structured alert list from [PAGASA PANaHON](https://panahon.gov.ph/api/v1/cap-alerts), checked by GitHub Actions every 30 minutes. Notices are matched using structured province and municipality names when present. A province-level match does not identify a specific city or town.
- **Municipalities:** Abucay, Bagac, Balanga City, Dinalupihan, Hermosa, Limay, Mariveles, Morong, Orani, Orion, Pilar, and Samal are listed with links to the Bataan provincial government. These are a source directory; their social posts are not automatically monitored.
- **Barangays:** individual barangay feeds are not connected. A missing name match is not evidence of safety. CAP polygons and aliases may not appear as municipality names in the feed.
- **Weather:** the site links to [Panahon Bataan](https://lakbaysignal27.github.io/panahon-bataan/) for model forecasts. Forecasts are not observations, flood warnings, or travel clearance.

The automated updater records the check time and last successful time separately. If the feed fails, the previous snapshot is retained and labeled unavailable or outdated. GitHub Actions scheduling can be delayed and is not an emergency response guarantee.

## Running and checks

Node.js 22 or newer is required. No package install or API key is required.

```powershell
node --test
node scripts/update.mjs
node scripts/build.mjs
```

The built site is in `_site/`. GitHub Actions runs the tests, refreshes the feed, builds the static files, and deploys them to GitHub Pages. The browser checks the snapshot every 60 seconds while visible, on tab return, and when connectivity returns.

## Source and contributions

Report an issue through the site or repository. Do not include personal information or private reports. Corrections to notices should include the source link and notice time. Social posts are not scraped; additional local feeds should be added only with permission and a stable public format.

Software is MIT licensed. PAGASA data and other external sources remain subject to their own terms. Do not commit API tokens or private information.
