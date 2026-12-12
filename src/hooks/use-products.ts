
import { useState, useEffect } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from '@/contexts/AuthContext';
import { countProductsByCategory } from '@/lib/product-categories';
import type { Json } from '@/integrations/supabase/types';

export type VisibilityStatus = 'hidden' | 'visible_all' | 'visible_hospitals' | 'visible_investors';

export interface Product {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  price: number;
  stock_quantity: number;
  image_url: string | null;
  manufacturer: string | null;
  manufacturer_id: string | null;
  sku: string | null;
  is_disposable: boolean | null;
  is_featured: boolean | null;
  weight: number | null;
  dimensions: Json | null;
  rating: number | null;
  tags: string[] | null;
  visibility_status?: string | null;
}

export interface ProductFilterOptions {
  category?: string;
  featured?: boolean;
  searchTerm?: string;
  productType?: 'all' | 'disposable' | 'reusable';
  sortBy?: 'popularity' | 'price_low_to_high' | 'price_high_to_low' | 'newest';
}

export const useProducts = (options?: ProductFilterOptions) => {
  const { user, userRoles } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [uniqueCategories, setUniqueCategories] = useState<string[]>(['all']);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});

  const primaryRole = userRoles.primaryRole;
  const isAdmin = userRoles.isAdmin;

  // Build visibility predicates directly on each typed Supabase query. This
  // avoids an untyped query wrapper and uses identical predicates for counts
  // and the product grid. Database RLS remains the authorization boundary.
  // Counts are computed from actual, viewer-accessible rows, not demo data.
  // Retrieve pages to avoid the default PostgREST 1000-row response limit.
  useEffect(() => {
    let cancelled = false;
    const fetchCategories = async () => {
      try {
        const rows: Array<{ category: string | null }> = [];
        const pageSize = 500;
        for (let offset = 0; ; offset += pageSize) {
          let categoryQuery = supabase.from('products').select('category');
          if (!isAdmin) {
            if (primaryRole === 'manufacturer' && user?.id) {
              categoryQuery = categoryQuery.or(`manufacturer_id.eq.${user.id},visibility_status.eq.visible_all`);
            } else if (primaryRole === 'hospital') {
              categoryQuery = categoryQuery.in('visibility_status', ['visible_all', 'visible_hospitals']);
            } else if (primaryRole === 'investor') {
              categoryQuery = categoryQuery.in('visibility_status', ['visible_all', 'visible_investors']);
            } else {
              categoryQuery = categoryQuery.eq('visibility_status', 'visible_all');
            }
          }
          const { data, error } = await categoryQuery.range(offset, offset + pageSize - 1);
          if (error) throw error;
          rows.push(...(data || []));
          if (!data || data.length < pageSize) break;
        }
        if (cancelled) return;
        const counts = countProductsByCategory(rows);
        setCategoryCounts(counts);
        setUniqueCategories(['all', ...Object.keys(counts).sort()]);
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching product categories:', err);
          setCategoryCounts({});
          setUniqueCategories(['all']);
        }
      }
    };
    void fetchCategories();
    return () => { cancelled = true; };
  }, [user?.id, primaryRole, isAdmin]);

  // Fetch products with filters
  useEffect(() => {
    let cancelled = false;
    setProducts([]);
    const fetchProducts = async () => {
      try {
        setLoading(true);
        
        let query = supabase
          .from('products')
          .select('*', { count: 'exact' });
        
        if (!isAdmin) {
          if (primaryRole === 'manufacturer' && user?.id) {
            query = query.or(`manufacturer_id.eq.${user.id},visibility_status.eq.visible_all`);
          } else if (primaryRole === 'hospital') {
            query = query.in('visibility_status', ['visible_all', 'visible_hospitals']);
          } else if (primaryRole === 'investor') {
            query = query.in('visibility_status', ['visible_all', 'visible_investors']);
          } else {
            query = query.eq('visibility_status', 'visible_all');
          }
        }

        // Apply category filter
        if (options?.category && options.category !== 'all') {
          query = query.eq('category', options.category);
        }
        
        // Apply featured filter
        if (options?.featured === true) {
          query = query.eq('is_featured', true);
        }
        
        // Apply product type filter (disposable vs. reusable)
        if (options?.productType) {
          if (options.productType === 'disposable') {
            query = query.eq('is_disposable', true);
          } else if (options.productType === 'reusable') {
            query = query.eq('is_disposable', false);
          }
          // 'all' doesn't need a filter
        }
        
        // Apply search filter
        if (options?.searchTerm && options.searchTerm.trim() !== '') {
          const term = options.searchTerm.toLowerCase().trim();
          query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%,manufacturer.ilike.%${term}%`);
        }
        
        // Apply sorting
        if (options?.sortBy) {
          switch (options.sortBy) {
            case 'price_low_to_high':
              query = query.order('price', { ascending: true });
              break;
            case 'price_high_to_low':
              query = query.order('price', { ascending: false });
              break;
            case 'newest':
              query = query.order('created_at', { ascending: false });
              break;
            case 'popularity':
            default:
              // Default sorting by rating or featured status
              query = query.order('is_featured', { ascending: false }).order('rating', { ascending: false });
              break;
          }
        } else {
          // Default sorting
          query = query.order('is_featured', { ascending: false }).order('name', { ascending: true });
        }
        
        const { data, error, count } = await query;
        
        if (error) throw error;
        
        if (!cancelled) {
          setProducts(data || []);
          setTotalCount(count || 0);
          setError(null);
        }
      } catch (err) {
        console.error('Error fetching products:', err);
        if (!cancelled) {
          setProducts([]);
          setTotalCount(0);
          setError(err instanceof Error ? err : new Error('Failed to fetch products'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchProducts();
    return () => { cancelled = true; };
  }, [options?.category, options?.featured, options?.searchTerm, options?.productType, options?.sortBy, user?.id, primaryRole, isAdmin]);

  return { 
    products, 
    loading, 
    error, 
    totalCount,
    uniqueCategories,
    categoryCounts
  };
};
