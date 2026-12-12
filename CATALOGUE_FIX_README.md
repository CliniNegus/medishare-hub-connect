# Clinibuilds Catalogue Repair — Local Patch (December 11, 2026)

**Source:** User-supplied `medishare-hub-connect-main (1).zip`, extracted into a separate working copy. **Not deployed.** No cloud database or existing products changed.

## Changes implemented

- **Accurate category menu:** `CategoryNavigation` now uses real per-category counts obtained from role-visible products. Every shop location supplies the count map. The menu offers actual DB-backed categories rather than fabricated product totals.
- **Legacy disposables preserved:** The old `Disposables` value remains as `Other Medical Disposables (unclassified)` in the menu. Do **not** reclassify all legacy disposables blindly.
- **Wound-care taxonomy:** Added Wound Care Dressings and Wound Care Consumables (plus surgical / orthopaedic subcategories) to the admin product editor and shared taxonomy.
- **Real featured catalogue:** Trending Products now uses `useProducts` and never falls back to `sampleProducts`. The product CSV template no longer includes fabricated prices.
- **Product editor:** Supports the existing Supabase `product-images` upload hook; new products default to `visibility_status='hidden'`, allowing drafts with a valid product name and unconfirmed zero price / stock. An empty-state notice explains drafts must be reviewed before publication.
- **Variant safeguards:** Loads existing variant rows on editing and preserves their IDs rather than always deleting/recreating them. Saving is blocked if variants cannot be loaded. Replacing variants still involves multiple network operations and requires staging testing.
- **Error propagation:** Admin create/update errors now reach the calling modal instead of being silently treated as successful.
- **RLS migration for review:** Draft migration replaces SELECT policies on `public.products` / `public.product_variants` with public `visible_all` reads, role-scoped hospital/investor access, admin/owner access, and variants limited by parent product visibility. It does **not** alter existing product records (including MedCu 20×20). Role checks use the user_roles-based `has_role` function. The MedCu category/price discrepancy needs separate approval. A safety guard aborts on unfamiliar `FOR ALL` policies. A second migration narrows photo-upload permissions. **Not executed.**

## What remains intentionally unchanged

- Existing MedCu price **KSh 4,000** and stock **6,000**.
- Existing product catalogue rows (no new RNPT, honey, collagen or MedCu variants inserted).
- Payment processing, hospital booking, authentication, supplier records and Google Ads.
- Package dependencies and lockfile; Dependabot vulnerabilities need their own tested maintenance PR.

## Limits and important cautions

1. **Frontend TypeScript/TSX parsed successfully**, and `node scripts/verify-catalogue-patch.mjs` passed six structural checks.
2. **Production build and end-to-end tests NOT run**. `npm ci` could not fetch packages because this environment could not resolve `registry.npmjs.org` (`EAI_AGAIN`). Run `npm ci --legacy-peer-deps`, `npx tsc --noEmit`, and `npm run build` in an internet-connected clone; review existing peer dependency mismatches. Run `npm run lint` and distinguish pre-existing errors.
3. **Database RLS is NOT fixed on the live system.** The SQL scripts are supplied for security review and should be applied *only after* backing up `pg_policies`, validating existing admin/manufacturer policies, checking relevant grants/functions, and testing all roles on staging. Unexpected `FOR ALL` policies cause the migration to abort.
4. Creating new products through the admin UI does not populate validated prices or photography automatically. Keep products hidden until price, stock, regulatory claims, and specifications have been checked.
5. The existing product variants editor has no database transaction. If a second query fails after the parent update, a partial update remains possible. Test creation/editing and backup rows before deploying; consider a transactional RPC separately.
6. The uploaded repository includes a `.env` file containing Vite environment variables. The **distributed corrected ZIP intentionally omits `.env`**; copy the necessary values into a local `.env` yourself and keep secrets out of Git.

## Safe rollout (do not change `main` directly)

1. Open GitHub Desktop, clone `https://github.com/CliniNegus/medishare-hub-connect`, create branch `fix/clinibuilds-catalogue-dec-2026` from latest `main`.
2. Extract the **patch-only ZIP** over the clone, preserving the relative file paths. Inspect the changes/diff before committing.
3. Install dependencies and run TypeScript, build and lint checks; fix any issues and run browser smoke tests with staging/preview environment variables.
4. In Supabase **staging**, back up and review all products and variant policies, then apply both provided SQL migrations only after security review. Test anon, hospital, investor, manufacturer, and admin read access and variant access. Verify MedCu category and unchanged price/stock; no automatic MedCu recategorization is included.
5. Verify public `/shop`, hospital shop, category counts, search, trending empty state, admin add/edit, photo upload, product detail and existing checkout (without capturing a real payment).
6. Open a pull request from the fix branch. Review and merge only after tests pass. Confirm Lovable/GitHub sync then publish through the project’s controlled release process.
7. Keep Google Ads paused until genuine products, prices, checkout and conversions are verified.

## Proposed product catalogue after release (not inserted)

- Review existing **MedCu Copper Oxide 20×20** (no duplication).
- Add **MedCu 10×12** and **MedCu 10×20** as drafts.
- Add **RNPT foam kit**, **NPWT canister 500 mL**, **NPWT canister 1,000 mL**, **Manuka honey wound gel**, and **collagen dressing** as drafts.

Confirm packs/sizes, landed & selling prices, stock and product images before publishing.
