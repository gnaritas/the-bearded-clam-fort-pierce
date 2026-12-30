# DEPLOY — the-bearded-clam-fort-pierce

Built 2026-12-30 (card t_46c9bde7), websites lane.

- Repo: https://github.com/gnaritas/the-bearded-clam-fort-pierce (public)
- Railway: project c4a606c9-6c73-406b-b09c-f7b8f1bb16bd (onsmalltalk-fleet-3), env production 8c40b2be-1e63-4d86-b3f6-fe7cb36107b0, service fcda5702-8e41-4aa6-82ad-61336da48699 "the-bearded-clam-fort-pierce"
- Service domain: the-bearded-clam-fort-pierce-demo.up.railway.app (id 6b2824b1-8014-4532-b540-79835c8b6344, targetPort 8080)
- Demo URL (pitch link): https://the-bearded-clam-fort-pierce.firstdayopen.com (wildcard-router map entry, commit 44694d2)
- Env: BREVO_API_KEY set via GraphQL variableUpsert (auto-redeploy)
- Server: dep-free node static server + Brevo HTTP relay; OPEN/CLICK/CONTACT funnel lines; x-robots-tag noindex (demo-host rule; strip on payment)
- railpack.json provider=node pinned (staticfile trap guard)

## Proofs (2026-12-30)
- _verify PASS (fail=[], warn=[]) against firstdayopen origin
- render-sweep PASS: 18/18 page-viewport checks, overflow 0, console clean (404 resource line expected)
- Vision: desktop 3x3 + mobile 5x2 battery — zero layout defects; contrast fixes (paper-band lede + ghost buttons) re-verified live
- Live walk: healthz 200, x-robots-tag present, /open 200 gif, POST /contact + /reserve → 303 (Brevo accepted)
- tel sweep: 23 hrefs + 3 JSON-LD telephone all +177****8290, zero asterisk mangles
- Router: wildcard-router redeploy 44694d2, healthz mapped:185 == map keys 185, demo 200

## Rollback / teardown
- lane.db rows: deploys + services (set via sites_agency_state.py; export/verify IDENTICAL)
- Teardown = service delete + map.json sole-drop + router redeploy + lane.db delete + registry row, per GARBAGE RULE