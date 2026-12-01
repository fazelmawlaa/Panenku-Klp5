import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { productService } from '@/services';
import type { Product } from '@/types';
import type { ProductFilterCriteria } from '@/services/ProductService';
import { MarketplaceFilterBar } from '../components/MarketplaceFilterBar';
import { ProductGrid } from '../components/ProductGrid';

export const MarketplacePage: React.FC = () => {
  const navigate = useNavigate();

  const [filterCriteria, setFilterCriteria] = useState<ProductFilterCriteria>({
    query: '',
    type: 'all',
    origin: 'all',
    sortBy: undefined,
  });
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    productService.fetchFromSupabase().then(() => {
      setDataVersion((v) => v + 1);
    });
  }, []);

  // Load all products and origins using the OOP ProductService
  const allProducts = useMemo(() => productService.getAll(), [dataVersion]);
  const availableOrigins = useMemo(() => productService.getUniqueOrigins(), [dataVersion]);

  // Filter products using ProductService.filter()
  const filteredProducts = useMemo(() => {
    return productService.filter(filterCriteria);
  }, [filterCriteria, dataVersion]);

  const handleProductClick = (product: Product) => {
    navigate(`/pembeli/produk/${product.id}`);
  };

  return (
    <div className="w-full">
      {/* Search and Filters Section */}
      <MarketplaceFilterBar
        totalCount={allProducts.length}
        filteredCount={filteredProducts.length}
        availableOrigins={availableOrigins}
        onFilterChange={setFilterCriteria}
      />

      {/* Products Grid Section */}
      <ProductGrid
        products={filteredProducts}
        onSelectProduct={handleProductClick}
      />
    </div>
  );
};
