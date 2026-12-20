# Front-office and guest launch scope — engineering closure

Development branch: feat/mvp-foundation. Migrations 097–108 are deployed to the dedicated hotel staging database. No main or production writes.

| Scope | Connected development path | Remaining release conditions |
| --- | --- | --- |
| Platform | Company/hotel creation, activation, independent scoped owner/manager grants and revocation, guest-facing name and accent, actual room/arrival/occupancy metrics, two enforced feature controls | Confirm administrator and manager journeys with real test accounts; complete broader feature catalogue and logo/media if required |
| Identity | Verified Auth account, email or branch-qualified alias sign-in, invite acceptance, claim-based guest signup, reset request and recovery form, server and core database role boundaries | Configure allowed Auth redirect to /access and mail delivery; validate access and revocation with actual sessions. Existing unbound staff sessions may need fresh branch login |
| Property | Buildings/floors/types, room numbers and capacity, location/type editing, suspension/resume guards, independent rate approval, stay length policy, guest-facing policy, 14-day allocation calendar | Verify operational scenarios, including policies changed during pending requests |
| Front office | Search, holds, direct/walk-in/web request confirmations, pre-arrival room/date amendments, actual arrival/departure, reception receipt recording, independent paid individual cancellation with operational cancellation credit and finance-recorded external refund | Pilot operational acceptance; group/corporate cancellations retain their dedicated workflows; historical cancellations require finance review. New full-credit cancellation is fee-free by design; automatic cancellation fees are not implemented |
| Guest | Account/booking linkage, current and prior stays, conversation and complaints, requests, partial returnable issue record, exception approval, menu, dispatch, delivery, cash/card-terminal collection receipt, room/service balance and checkout review | Staff must configure actual menu and limits. Stock consumption source documents and balanced service sources are available; authoritative warehouse movements and statutory GL mapping remain dependent on PI-07 and finance integration. No substitute stock balance |

## Release conditions

- Vercel project is not Git-linked at this checkpoint. Confirm staging deployment of the exact development commit and credentials; production authorization remains separate.
- Supabase Auth recovery uses a provider-allowed HTTPS /access URL (set HOTEL_AUTH_RECOVERY_REDIRECT_URL if required). It never requests or returns a password by email. Mail delivery and email confirmation are provider dependencies.
- Historical stay, settlement, and cancellation information is not rewritten as a substitute for operational acceptance. Checkout review records actual departure separately from financial closure, preserving outstanding balances and items.
- The user requested code/database verification and reserved operational testing. Build and TypeScript verification are engineering evidence only.
