'use client';

import React, { useState, useEffect } from 'react';
import PageHero from '@/components/cinematic/PageHero';
import { MEDIA } from '@/components/cinematic/media';
import Icon from '@/components/ui/AppIcon';
import ProductCard from './ProductCard';
import FilterPanel from './FilterPanel';
import ComparisonModal from './ComparisonModal';
import ProductDetailsModal from './ProductDetailsModal';
import { PRODUCTS, type Product } from '../productData';

const PILLS: { label: string; ids: string[] | null }[] = [
  { label: 'All', ids: null },
  { label: 'Engines', ids: ['gb-dg750', 'gb-dg1000'] },
  { label: 'Gensets', ids: ['gb-gs500', 'gb-gs1250'] },
  { label: 'Hybrid', ids: ['gb-hybrid'] },
];

const ProductsInteractive = () => {
  const [pill, setPill] = useState('All');
  const [isHydrated, setIsHydrated] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Products');
  const [selectedEmissionNorm, setSelectedEmissionNorm] = useState('All Norms');
  const [selectedPowerRange, setSelectedPowerRange] = useState('All Ranges');
  const [comparisonList, setComparisonList] = useState<string[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters =
    (selectedCategory !== 'All Products' ? 1 : 0) +
    (selectedEmissionNorm !== 'All Norms' ? 1 : 0) +
    (selectedPowerRange !== 'All Ranges' ? 1 : 0);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const mockProducts = PRODUCTS;

  const filteredProducts = mockProducts.filter((product) => {
    const matchesSearch =
      searchQuery === '' ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === 'All Products' || product.category === selectedCategory;

    const matchesEmission =
      selectedEmissionNorm === 'All Norms' || product.emissionNorm === selectedEmissionNorm;

    const matchesPower = (() => {
      if (selectedPowerRange === 'All Ranges') return true;
      if (!/k[WV]/.test(product.power)) return false;
      const nums = (product.power.match(/\d+/g) ?? []).map(Number);
      const lo = product.power.startsWith('Up to') ? 0 : (nums[0] ?? 0);
      const hi = nums[nums.length - 1] ?? lo;
      const [a, b] =
        selectedPowerRange === '0-300 kW'
          ? [0, 300]
          : selectedPowerRange === '301-600 kW'
            ? [301, 600]
            : selectedPowerRange === '601-1000 kW'
              ? [601, 1000]
              : [1001, Infinity];
      return lo <= b && hi >= a;
    })();

    const pillIds = PILLS.find((p) => p.label === pill)?.ids;
    const matchesPill = !pillIds || pillIds.includes(product.id);

    return matchesSearch && matchesCategory && matchesEmission && matchesPower && matchesPill;
  });

  const handleCompare = (id: string) => {
    if (!isHydrated) return;

    setComparisonList((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      } else if (prev.length < 3) {
        return [...prev, id];
      }
      return prev;
    });
  };

  const handleViewDetails = (id: string) => {
    if (!isHydrated) return;
    const product = mockProducts.find((p) => p.id === id);
    setSelectedProduct(product || null);
  };

  const handleClearFilters = () => {
    if (!isHydrated) return;
    setSelectedCategory('All Products');
    setSelectedEmissionNorm('All Norms');
    setSelectedPowerRange('All Ranges');
    setSearchQuery('');
    setPill('All');
  };

  const choosePill = (label: string) => {
    setPill(label);
    document
      .getElementById('catalogue-grid')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pills = (
    <div role="group" aria-label="Filter by system" className="flex flex-wrap gap-2 justify-center">
      {PILLS.map((p) => (
        <button
          key={p.label}
          type="button"
          aria-pressed={pill === p.label}
          onClick={() => choosePill(p.label)}
          className={`rounded-full px-4 py-2 text-xs font-semibold tracking-[0.04em] transition-colors duration-200 ${
            pill === p.label ? 'bg-ink text-canvas' : 'liquid-glass text-ink/85 hover:text-ink'
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );

  const comparisonProducts = mockProducts.filter((p) => comparisonList.includes(p.id));

  return (
    <>
      <PageHero
        image="/media/gb/genset-line.webp"
        eyebrow="Every unit tested on our dynamometer before dispatch"
        badge="Catalogue"
        title="Engines & Gensets"
        emphasis={['Gensets']}
        description="Industrial diesel engines, generator sets and hybrid power systems, with full specifications, compliance mapping and side-by-side comparison."
        stats={[
          { value: '1250', label: 'kVA largest genset' },
          { value: '1000', label: 'kW heavy-duty engine' },
          { value: '92%', label: 'Hybrid system efficiency' },
          { value: 'CPCB IV+', label: 'Emission norm' },
        ]}
      >
        {pills}
      </PageHero>

      <div id="catalogue-grid" className="max-w-7xl mx-auto px-6 py-12 scroll-mt-24">
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-2xl">
              <Icon
                name="MagnifyingGlassIcon"
                size={20}
                className="absolute left-4 top-1/2 transform -translate-y-1/2 text-text-secondary"
              />

              <input
                type="text"
                placeholder="Search products by name, specifications, or compliance..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-md font-body text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center bg-card border border-border rounded-md overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-4 py-2 transition-colors duration-300 ${
                    viewMode === 'grid'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-text-secondary hover:bg-muted'
                  }`}
                  aria-label="Grid view"
                >
                  <Icon name="Squares2X2Icon" size={20} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-4 py-2 transition-colors duration-300 ${
                    viewMode === 'list'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-text-secondary hover:bg-muted'
                  }`}
                  aria-label="List view"
                >
                  <Icon name="ListBulletIcon" size={20} />
                </button>
              </div>

              {comparisonList.length > 0 && (
                <button
                  onClick={() => setShowComparison(true)}
                  className="px-6 py-2.5 bg-action text-action-foreground font-cta text-sm rounded-md hover:bg-action/90 transition-colors duration-300 flex items-center gap-2"
                >
                  <Icon name="ScaleIcon" size={16} />
                  Compare ({comparisonList.length})
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              aria-expanded={filtersOpen}
              aria-controls="catalogue-filters"
              className="mx-filter-toggle lg:hidden w-full rounded-md border border-border bg-card px-4 text-sm font-body font-body-semibold text-text-primary"
            >
              <span className="flex items-center gap-2">
                <Icon name="FunnelIcon" size={18} className="text-primary" />
                Filters
                {activeFilters > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                    {activeFilters}
                  </span>
                )}
              </span>
              <span aria-hidden="true">{filtersOpen ? 'Hide' : 'Show'}</span>
            </button>
            <div id="catalogue-filters" className={`${filtersOpen ? 'mt-4' : 'hidden'} lg:mt-0 lg:block`}>
            <FilterPanel
              selectedCategory={selectedCategory}
              selectedEmissionNorm={selectedEmissionNorm}
              selectedPowerRange={selectedPowerRange}
              onCategoryChange={setSelectedCategory}
              onEmissionNormChange={setSelectedEmissionNorm}
              onPowerRangeChange={setSelectedPowerRange}
              onClearFilters={handleClearFilters}
            />
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="mb-6 flex flex-col gap-4">
              {pills}
              <p className="text-sm text-ink/60">
                Showing {filteredProducts.length} of {mockProducts.length} products
              </p>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-card rounded-lg shadow-md p-12 text-center">
                <Icon
                  name="MagnifyingGlassIcon"
                  size={48}
                  className="mx-auto text-text-secondary mb-4"
                />
                <h3 className="text-xl font-headline text-text-primary mb-2">No Products Found</h3>
                <p className="text-sm font-body text-text-secondary mb-6">
                  Try adjusting your filters or search query
                </p>
                <button
                  onClick={handleClearFilters}
                  className="px-6 py-2.5 bg-primary text-primary-foreground font-cta text-sm rounded-md hover:bg-primary/90 transition-colors duration-300"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                    : 'space-y-6'
                }
              >
                {filteredProducts.map((product, i) => (
                  <ProductCard
                    key={product.id}
                    index={i}
                    product={product}
                    onCompare={handleCompare}
                    onViewDetails={handleViewDetails}
                    isComparing={comparisonList.includes(product.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-16">
      </div>

      {showComparison && (
        <ComparisonModal
          products={comparisonProducts}
          onClose={() => setShowComparison(false)}
          onRemove={handleCompare}
        />
      )}

      {selectedProduct && (
        <ProductDetailsModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </>
  );
};

export default ProductsInteractive;
