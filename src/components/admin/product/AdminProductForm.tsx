
import React, { useEffect, useState } from 'react';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductVariantsSection } from './ProductVariantsSection';
import { ADMIN_PRODUCT_CATEGORIES } from '@/lib/product-categories';
import { useProductImageUpload } from '@/hooks/useProductImageUpload';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const productSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  description: z.string().optional(),
  category: z.string().optional(),
  price: z.number().min(0, "Price must be non-negative"),
  stock_quantity: z.number().min(0, "Stock quantity must be non-negative"),
  manufacturer: z.string().optional(),
  image_url: z.string().optional(),
  is_featured: z.boolean().optional(),
  is_disposable: z.boolean().optional(),
  sku: z.string().optional(),
  weight: z.number().optional(),
  has_variants: z.boolean().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface ProductVariant {
  id?: string;
  is_active?: boolean;
  dimension_name: string;
  dimension_value: string;
  price: number;
  stock_quantity: number;
}

interface AdminProductFormProps {
  onSubmit: (values: ProductFormValues & { variants?: ProductVariant[] }) => Promise<void>;
  initialValues?: Partial<ProductFormValues> & { id?: string };
  isLoading: boolean;
  onCancel?: () => void;
}

export const AdminProductForm = ({ onSubmit, initialValues, isLoading, onCancel }: AdminProductFormProps) => {
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [hasVariants, setHasVariants] = useState(Boolean(initialValues?.has_variants));
  const { uploading, uploadImage } = useProductImageUpload();
  const { user } = useAuth();
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [variantLoadError, setVariantLoadError] = useState(false);

  // Preserve existing variant IDs when editing; otherwise editing an unrelated
  // product detail would silently delete and recreate every variant.
  useEffect(() => {
    const productId = initialValues?.id;
    if (!productId || !initialValues?.has_variants) return;
    let cancelled = false;
    const load = async () => {
      setLoadingVariants(true);
      setVariantLoadError(false);
      const { data, error } = await supabase
        .from('product_variants')
        .select('id,dimension_name,dimension_value,price,stock_quantity,is_active')
        .eq('product_id', productId);
      if (!cancelled) {
        if (error) {
          console.error('Failed to load product variants:', error);
          setVariantLoadError(true);
        } else {
          if (!data || data.length === 0) {
            // Do not silently overwrite an existing variant-enabled product.
            setVariantLoadError(true);
          } else {
            setVariants(data);
          }
        }
        setLoadingVariants(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [initialValues?.id, initialValues?.has_variants]);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      description: '',
      category: '',
      price: 0,
      stock_quantity: 0,
      manufacturer: '',
      image_url: '',
      is_featured: false,
      is_disposable: true,
      sku: '',
      weight: 0,
      has_variants: false,
      ...initialValues
    },
  });

  const handleFormSubmit = async (values: ProductFormValues) => {
    if (uploading || loadingVariants || variantLoadError) return;
    try {
      const submitData = {
        ...values,
        has_variants: hasVariants,
        variants: hasVariants ? variants : undefined
      };
      await onSubmit(submitData);
      form.reset();
      setVariants([]);
      setHasVariants(false);
    } catch (error: unknown) {
      console.error("Form submission error:", error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[#333333]">Product Name *</FormLabel>
                <FormControl>
                  <Input placeholder="Enter product name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[#333333]">Category</FormLabel>
                <Select onValueChange={field.onChange} value={field.value || undefined}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ADMIN_PRODUCT_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[#333333]">Description</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Enter product description" 
                  className="min-h-[100px]"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Base Product Pricing - Only show if no variants */}
        {!hasVariants && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#333333]">Price (Ksh) *</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="0.00"
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="stock_quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#333333]">Stock Quantity *</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="0"
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="weight"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#333333]">Weight (kg)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      step="0.01"
                      placeholder="0.00"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="manufacturer"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[#333333]">Manufacturer</FormLabel>
                <FormControl>
                  <Input placeholder="Enter manufacturer name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="sku"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[#333333]">SKU</FormLabel>
                <FormControl>
                  <Input placeholder="Enter SKU" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="image_url"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[#333333]">Image URL</FormLabel>
              <FormControl>
                <Input placeholder="Enter image URL" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-2">
          <FormLabel className="text-[#333333]">Or upload a product photo (JPG, PNG, WebP, max 5 MB)</FormLabel>
          <Input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading || isLoading}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file || !user?.id) return;
              const url = await uploadImage(file, user.id);
              if (url) form.setValue('image_url', url, { shouldValidate: true, shouldDirty: true });
              event.target.value = '';
            }}
          />
          {uploading && <p className="text-sm text-muted-foreground">Uploading photo...</p>}
          {!user && <p className="text-sm text-destructive">Sign in as an authorized product administrator to upload images.</p>}
        </div>

        <p className="text-sm text-muted-foreground">
          New products are saved hidden by default. You can save a draft with zero price or stock,
          but publish only after confirming pricing, product specifications and availability using the admin visibility controls.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex flex-row items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <FormLabel className="text-base text-[#333333]">Has Variants</FormLabel>
              <div className="text-sm text-gray-500">
                Enable different sizes, colors, or dimensions
              </div>
            </div>
            <Switch
              checked={hasVariants}
              onCheckedChange={setHasVariants}
            />
          </div>

          <FormField
            control={form.control}
            name="is_featured"
            render={({ field }) => (
              <div className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base text-[#333333]">Featured Product</FormLabel>
                  <div className="text-sm text-gray-500">
                    Display prominently in the shop
                  </div>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </div>
            )}
          />

          <FormField
            control={form.control}
            name="is_disposable"
            render={({ field }) => (
              <div className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base text-[#333333]">Disposable Item</FormLabel>
                  <div className="text-sm text-gray-500">
                    Single-use disposable product
                  </div>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </div>
            )}
          />
        </div>

        {variantLoadError && (
          <p role="alert" className="text-sm text-destructive">
            Existing product variants could not be loaded. Saving is disabled to avoid losing variants.
          </p>
        )}
        {/* Product Variants Section */}
        {hasVariants && (
          <ProductVariantsSection
            form={form}
            variants={variants}
            onVariantsChange={setVariants}
          />
        )}
        
        <div className="flex justify-end space-x-2 pt-4">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isLoading || uploading || loadingVariants || variantLoadError}
            >
              Cancel
            </Button>
          )}
          <Button 
            type="submit" 
            disabled={isLoading || uploading || loadingVariants || variantLoadError}
            className="bg-[#E02020] hover:bg-[#c01010] text-white"
          >
            {isLoading ? "Saving..." : "Add Product"}
          </Button>
        </div>
      </form>
    </Form>
  );
};
