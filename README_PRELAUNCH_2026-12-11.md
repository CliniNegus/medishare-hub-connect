# Clinibuilds catalogue: pre-launch implementation status (11 Dec 2026)

## Tests completed locally
- `node scripts/verify-catalogue-patch.mjs` — PASS 6/6 structural checks.
- TypeScript parser on 12 modified .ts/.tsx files — PASS (syntax only; NOT a typecheck).
- npm dependencies — NOT INSTALLED. Offline npm cache is empty; `npm ci --legacy-peer-deps --offline` failed with ENOTCACHED.
- Full application build / browser E2E — NOT RUN.
- Supabase database RLS and inventory — NOT TESTED. Connected Supabase account does NOT contain this project's backend.

## Additional review-only security improvements
- Catalogue migration uses `public.has_role(..., ...::public.app_role)` according to the repository's `public.user_roles` migration, rather than the obsolete single `profiles.role` check.
- Catalogue migration does NOT modify any product categories, prices, stock, records, or visibility. MedCu 20×20 needs separate business approval before any change.
- Both SQL migrations are **REVIEW ONLY**: their runtime behavior cannot be established until tested against the actual production/staging schemas and existing policies.

## Proposed admin-entry queue
See separate `Clinibuilds_WoundCare_10_Draft_Approval_Queue.xlsx`. It contains nine new hidden draft candidates and one existing MedCu record review. The approved 2026 company price list is a pricing SOURCE, not proof that stock, tax treatment or packaging are current. New products should start with stock placeholder zero, visibility hidden, and no unverified marketing claims.

## Controlled deployment steps
1. In GitHub Desktop clone `CliniNegus/medishare-hub-connect`, create `fix/clinibuilds-catalogue-dec2026` from `main`, and back up your current tree.
2. Extract patch-only ZIP over the fresh branch; review modified 17 files including the SQL migration.
3. On Windows PowerShell in the repository root: `npm ci --legacy-peer-deps`; `npx tsc --noEmit`; `npm run build`; `npm run lint`. Address failures before review/merge.
4. In the correct **Clinibuilds** Supabase staging project, examine live policies and bucket policies before applying any review-only migration. Back up database state and test anon, hospital, investor, manufacturer, and admin roles.
5. Smoke-test `/shop`, hospital shop, category counts, trending, drafts, photo uploads, product details, cart and checkout without processing actual payments.
6. Add nine NEW products only as hidden drafts via **Admin > Equipment & Products > Products**; check by SKU/name first. Review EXISTING MedCu 20×20 separately, no duplicate.
7. Verify stock, VAT, pack contents, photos, claims and prices before approving any product for publication.
8. Only then PR/merge/publish with an explicit release decision. Google Ads stay paused.

## Important
This project has not been pushed or deployed from this ChatGPT session. The GitHub connected account returned 403 for branch creation. The connected Supabase projects list does not include this Clinibuilds backend.
