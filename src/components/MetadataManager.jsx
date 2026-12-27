import { useEffect } from 'react';
import { useLocation, matchPath } from 'react-router-dom';
import { useRestaurants } from '../hooks/useTenantStore';

export default function MetadataManager() {
  const location = useLocation();
  const { restaurants } = useRestaurants();

  useEffect(() => {
    // 1. Check for tenant-scoped route
    const tenantMatch = matchPath({ path: '/r/:slug/*', end: false }, location.pathname) 
      || matchPath({ path: '/r/:slug', end: true }, location.pathname);

    const slug = tenantMatch?.params?.slug;
    const activeTenant = slug ? (restaurants || []).find(r => r.slug === slug) : null;

    // Helper to update the favicon
    const updateFavicon = (url) => {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = url || '/favicon.svg';
    };

    if (activeTenant) {
      // Set favicon to restaurant's logoUrl (fallback to /favicon.svg)
      updateFavicon(activeTenant.logoUrl || '/favicon.svg');

      // Determine page context
      const isTableRoute = location.pathname.includes('/table/');
      const isKitchenRoute = location.pathname.endsWith('/kitchen');
      const isAdminRoute = location.pathname.endsWith('/admin');

      if (isKitchenRoute) {
        document.title = `${activeTenant.name} — Kitchen KDS`;
      } else if (isAdminRoute) {
        document.title = `${activeTenant.name} — Admin POS`;
      } else if (isTableRoute) {
        const tableMatch = location.pathname.match(/\/table\/([^/]+)/);
        const tableNo = tableMatch ? tableMatch[1] : '';
        document.title = tableNo ? `${activeTenant.name} — Table ${tableNo}` : `${activeTenant.name} — Digital Menu`;
      } else {
        document.title = `${activeTenant.name} — Digital Dining`;
      }
    } else {
      // Platform / Super-Admin / Default Portal
      updateFavicon('/favicon.svg');
      
      if (slug) {
        document.title = 'Restaurant Not Found — Platform Hub';
      } else if (location.pathname === '/' || location.pathname === '/portal') {
        document.title = 'Super-Admin — Restaurant Platform Hub';
      } else if (location.pathname.startsWith('/admin')) {
        document.title = 'Super-Admin — Restaurant Management';
      } else if (location.pathname.startsWith('/kitchen')) {
        document.title = 'Kitchen KDS — Restaurant Display';
      } else {
        document.title = 'Super-Admin — Restaurant Platform';
      }
    }
  }, [location.pathname, restaurants]);

  return null;
}
