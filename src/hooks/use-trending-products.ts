import { useProducts } from '@/hooks/use-products';

/** Featured products are always drawn from role-visible live catalogue records. */
export const useTrendingProducts = () => {
  const { products, loading, error } = useProducts({ featured: true, sortBy: 'popularity' });
  return { products: products.slice(0, 6), loading, error };
};
