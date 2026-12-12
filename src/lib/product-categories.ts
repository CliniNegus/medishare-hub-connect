/** Category identifiers are the exact values stored in public.products.category. */
export const DEVICE_CATEGORIES = [
  'Wound Care Machines',
  'Surgical Machines',
  'Therapeutic Machines',
  'Theatre Machines',
  'Endoscopy & Minimally Invasive Systems',
  'Diagnostic Equipment',
] as const;

export const DISPOSABLE_CATEGORIES = [
  'Wound Care Dressings',
  'Wound Care Consumables',
  'Surgical Disposables',
  'Orthopedic & Trauma Support Disposables',
  'Disposables', // legacy catch-all until records are reviewed and classified
] as const;

export const ADMIN_PRODUCT_CATEGORIES = [
  ...DEVICE_CATEGORIES,
  ...DISPOSABLE_CATEGORIES,
  'Surgical Instruments',
  'Laboratory Equipment',
  'Patient Monitoring',
  'Emergency Equipment',
  'Rehabilitation Equipment',
  'Other',
] as const;

export const displayCategory = (category: string) =>
  category === 'Disposables' ? 'Other Medical Disposables (unclassified)' : category;

export const countProductsByCategory = (products: ReadonlyArray<{ category: string | null }>) =>
  products.reduce<Record<string, number>>((counts, product) => {
    if (product.category) counts[product.category] = (counts[product.category] || 0) + 1;
    return counts;
  }, {});
