/**
 * Lightweight GA4 helpers.
 * The GA4 property (G-GRJ9QK1LP2) is loaded through Google Tag Manager (GTM-P2BL3XQ4).
 * gtag() commands pushed to the dataLayer are picked up by the Google tag in GTM,
 * so the single-page app can report virtual page views and key shopping actions.
 */
import { Product } from '../types';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export const PAGE_TITLES: Record<string, string> = {
  home: 'Home',
  shop: 'Shop Workwear',
  hub: 'Apprentice Hub',
  impact: 'About Us & Impact',
  help: 'Product Help & Size Guide',
  business: 'For Businesses',
  contact: 'Contact',
};

export function track(eventName: string, params: Record<string, unknown> = {}) {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
  } catch {
    // Analytics must never break the shop
  }
}

export function trackPageView(tab: string) {
  const title = `${PAGE_TITLES[tab] ?? 'Home'} | TradeMutt`;
  document.title = title;
  track('page_view', {
    page_title: title,
    page_location: window.location.href,
    page_path: `/TradeMutt/${tab}`,
  });
}

export function itemFromProduct(product: Product, size?: string, quantity = 1) {
  return {
    item_id: product.id,
    item_name: product.name,
    item_category: product.category,
    item_variant: size,
    price: product.price,
    quantity,
  };
}
