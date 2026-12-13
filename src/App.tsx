/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SearchModal } from './components/SearchModal';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { TradieHubPage } from './pages/TradieHubPage';
import { ImpactPage } from './pages/ImpactPage';
import { ProductHelpPage } from './pages/ProductHelpPage';
import { BusinessPage } from './pages/BusinessPage';
import { ContactPage } from './pages/ContactPage';
import { PRODUCTS } from './data/products';
import { CartItem, Product } from './types';
import { Phone, HeartHandshake } from 'lucide-react';
import { PAGE_TITLES, track, trackPageView, itemFromProduct } from './lib/analytics';

const VALID_TABS = Object.keys(PAGE_TITLES);
const tabFromHash = () => {
  const t = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return VALID_TABS.includes(t) ? t : 'home';
};

export default function App() {
  const [activeTab, setActiveTabState] = useState<string>(tabFromHash);
  const isFirstView = React.useRef(true);

  // Each section now has its own URL (e.g. #/shop) so the Back button, shared links
  // and UTM-tagged email links work, and GA4 records a separate page view per section.
  const setActiveTab = (tab: string) => {
    if (`#/${tab}` !== window.location.hash) {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#/${tab}`);
    }
    setActiveTabState(tab);
  };

  useEffect(() => {
    const onHashChange = () => setActiveTabState(tabFromHash());
    window.addEventListener('popstate', onHashChange);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onHashChange);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  useEffect(() => {
    if (isFirstView.current) {
      // First page_view is already sent by the GTM Google tag; only set the title.
      isFirstView.current = false;
      document.title = `${PAGE_TITLES[activeTab]} | TradeMutt – Colourful Workwear, 50% Profits to TIACS`;
      return;
    }
    trackPageView(activeTab);
  }, [activeTab]);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('trademutt_cart');
      if (saved) return JSON.parse(saved);
    } catch {
      // Fallback
    }
    // Start new visitors with an empty cart (previously a demo item was pre-loaded)
    return [];
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('trademutt_cart', JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }, [cart]);

  useEffect(() => {
    if (detailProduct) {
      track('view_item', { currency: 'AUD', value: detailProduct.price, items: [itemFromProduct(detailProduct)] });
    }
  }, [detailProduct]);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = (product: Product, size: string, quantity: number) => {
    track('add_to_cart', {
      currency: 'AUD',
      value: product.price * quantity,
      items: [itemFromProduct(product, size, quantity)],
    });
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.product.id === product.id && item.selectedSize === size
      );
      if (existingIndex > -1) {
        const copy = [...prev];
        copy[existingIndex].quantity += quantity;
        return copy;
      }
      return [...prev, { product, selectedSize: size, quantity }];
    });
  };

  const handleUpdateQuantity = (productId: string, size: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId && item.selectedSize === size) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveItem = (productId: string, size: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.selectedSize === size))
    );
  };

  const handleOrderSuccess = () => {
    track('purchase_demo', {
      currency: 'AUD',
      value: cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
    });
    setCart([]);
  };

  const handleOpenSizeGuide = () => {
    setDetailProduct(null);
    setActiveTab('help');
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900 font-sans pb-16 lg:pb-0">
      {/* Main Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cartCount={totalCartCount}
        onOpenCart={() => {
          setIsCartOpen(true);
          track('view_cart', { currency: 'AUD', items: cart.map((i) => itemFromProduct(i.product, i.selectedSize, i.quantity)) });
        }}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <HomePage
            products={PRODUCTS}
            onSelectProduct={(p) => setDetailProduct(p)}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddToCart={handleAddToCart}
          />
        )}

        {activeTab === 'shop' && (
          <ShopPage
            products={PRODUCTS}
            onSelectProduct={(p) => setDetailProduct(p)}
            onAddToCart={handleAddToCart}
          />
        )}

        {activeTab === 'hub' && (
          <TradieHubPage
            onNavigateToShop={() => {
              setActiveTab('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSizeGuide={handleOpenSizeGuide}
          />
        )}

        {activeTab === 'impact' && (
          <ImpactPage
            onNavigateToShop={() => {
              setActiveTab('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'help' && <ProductHelpPage />}

        {activeTab === 'business' && <BusinessPage />}

        {activeTab === 'contact' && <ContactPage />}
      </main>

      {/* Persistent Floating TIACS Call Button (Mobile quick tap) */}
      <div className="fixed bottom-4 right-4 z-30 lg:hidden">
        <a
          href="tel:0488846988"
          onClick={() => track('tiacs_call_click', { link_location: 'floating_button' })}
          className="flex items-center gap-2 px-3.5 py-2.5 bg-amber-400 text-stone-950 font-bold text-xs rounded-full shadow-xl border border-amber-500 hover:scale-105 active:scale-95 transition-all"
          aria-label="Call TIACS helpline"
        >
          <Phone className="w-4 h-4 fill-stone-950" />
          <span>TIACS 0488 846 988</span>
        </a>
      </div>

      {/* Footer */}
      <Footer setActiveTab={setActiveTab} />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          track('begin_checkout', {
            currency: 'AUD',
            value: cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
            items: cart.map((i) => itemFromProduct(i.product, i.selectedSize, i.quantity)),
          });
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cart={cart}
        onOrderSuccess={handleOrderSuccess}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        key={detailProduct?.id ?? 'none'}
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onAddToCart={handleAddToCart}
        onOpenSizeGuide={handleOpenSizeGuide}
      />

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={PRODUCTS}
        onSelectProduct={(p) => setDetailProduct(p)}
      />
    </div>
  );
}
