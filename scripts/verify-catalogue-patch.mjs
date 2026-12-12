/** Offline structural checks; run with `node scripts/verify-catalogue-patch.mjs`.
 * These do not replace React build, E2E tests, or role-based database tests. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let tested = 0;
function test(name, fn) {
  try { fn(); console.log('PASS', name); tested += 1; }
  catch (error) { console.error('FAIL', name, error.message); process.exitCode = 1; }
}

test('category lists share exact string values with admin form', () => {
  assert.match(read('src/components/admin/product/AdminProductForm.tsx'), /ADMIN_PRODUCT_CATEGORIES/);
  assert.match(read('src/lib/product-categories.ts'), /'Wound Care Dressings'/);
  assert.match(read('src/lib/product-categories.ts'), /'Wound Care Consumables'/);
  assert.match(read('src/lib/product-categories.ts'), /'Disposables'/);
});

test('category navigation uses real counts rather than fabricated counts', () => {
  const code = read('src/components/shop/CategoryNavigation.tsx');
  assert.match(code, /categoryCounts\[category\.name\]/);
  assert.doesNotMatch(code, /count:\s*\d+/);
  assert.match(read('src/hooks/use-products.ts'), /countProductsByCategory/);
});

test('each shop navigation passes a count map', () => {
  for (const f of [
    'src/pages/MedicalShop.tsx',
    'src/pages/ProductManagement.tsx',
    'src/components/dashboard/tabs/ShopTab.tsx',
    'src/components/hospital-dashboard/ShopTabContent.tsx',
  ]) assert.match(read(f), /categoryCounts=\{categoryCounts\}/, f);
});

test('featured products no longer show simulated catalogue entries', () => {
  const trending = read('src/hooks/use-trending-products.ts');
  assert.doesNotMatch(trending, /sampleProducts/);
  assert.match(trending, /useProducts/);
  assert.doesNotMatch(read('src/components/catalog-upload/csv-templates.ts'), /29\.99/);
});

test('admin product creation defaults to hidden and existing variant IDs are preserved', () => {
  const admin = read('src/hooks/useAdminProductManagement.ts');
  assert.match(admin, /visibility_status: 'hidden'/);
  assert.match(admin, /onConflict: 'id'/);
  assert.match(read('src/components/admin/product/AdminProductForm.tsx'), /loadingVariants/);
});

test('visibility migration scopes public parent and variant reads', () => {
  const sql = read('supabase/migrations/20261211010000_catalogue_visibility_review.sql');
  assert.match(sql, /visibility_status = 'visible_all'/);
  assert.match(sql, /CREATE POLICY "Catalogue scoped variant reads"/);
  assert.match(sql, /EXISTS \(\s*SELECT 1 FROM public\.products p/);
  assert.match(sql, /DROP POLICY %I ON public\.%I/);
  assert.match(sql, /public\.has_role/);
  assert.doesNotMatch(sql, /UPDATE public\.products/); // no implicit edits to existing MedCu or prices
});

console.log(`Completed ${tested} offline structural checks.`);
