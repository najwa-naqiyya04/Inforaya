import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppRoute } from '../types';

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/beranda',
  '/peta',
  '/situasi',
  '/ringkasan',
  '/ringkasan-detail',
  '/rute',
  '/fasilitas',
  '/komunitas',
  '/laporan-detail',
  '/profil',
  '/notifikasi',
  '/masuk',
  '/daftar',
  '/lupa-sandi',
  '/verifikasi-email',
  '/admin',
];

export interface RouteContextPayload {
  focusDemoId?: string;
  focusSituationId?: string;
  focusBriefId?: string;
  focusReportId?: string;
  focusArea?: string;
  avoidArea?: string;
  facilityQuery?: string;
  openReportComposer?: boolean;
  communityTab?: 'feed' | 'my_reports' | 'saved';
}

function parseRouteFromPath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if ((VALID_ROUTES as string[]).includes(clean)) {
    return clean as AppRoute;
  }
  return '/';
}

interface RouterContextValue {
  route: AppRoute;
  redirectAfterAuth: AppRoute | null;
  routeContext: RouteContextPayload | null;
  navigate: (
    to: AppRoute,
    options?: {
      redirectAfterAuth?: AppRoute | null;
      hash?: string;
      context?: RouteContextPayload | null;
    }
  ) => void;
  setRedirectAfterAuth: (to: AppRoute | null) => void;
  clearRouteContext: () => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseRouteFromPath(window.location.pathname) : '/'
  );
  const [redirectAfterAuth, setRedirectAfterAuth] = useState<AppRoute | null>(null);
  const [routeContext, setRouteContext] = useState<RouteContextPayload | null>(null);

  useEffect(() => {
    const handlePop = () => {
      setRoute(parseRouteFromPath(window.location.pathname));
      setRouteContext(null);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const clearRouteContext = useCallback(() => {
    setRouteContext(null);
  }, []);

  const navigate = useCallback(
    (
      to: AppRoute,
      options?: {
        redirectAfterAuth?: AppRoute | null;
        hash?: string;
        context?: RouteContextPayload | null;
      }
    ) => {
      if (options && 'redirectAfterAuth' in options) {
        setRedirectAfterAuth(options.redirectAfterAuth ?? null);
      }
      if (options && 'context' in options) {
        setRouteContext(options.context ?? null);
      } else {
        setRouteContext(null);
      }
      setRoute(to);
      if (typeof window !== 'undefined') {
        let query = '';
        if (to === '/situasi' && options?.context?.focusSituationId) {
          query = `?id=${encodeURIComponent(options.context.focusSituationId)}`;
        } else if (to === '/ringkasan-detail' && options?.context?.focusBriefId) {
          query = `?id=${encodeURIComponent(options.context.focusBriefId)}`;
        } else if (to === '/laporan-detail' && options?.context?.focusReportId) {
          query = `?id=${encodeURIComponent(options.context.focusReportId)}`;
        }
        const targetUrl = options?.hash ? `${to}${query}#${options.hash}` : `${to}${query}`;
        if (`${window.location.pathname}${window.location.search}` !== `${to}${query}` || options?.hash) {
          window.history.pushState({}, '', targetUrl);
        }
        if (options?.hash) {
          window.setTimeout(() => {
            const el = document.getElementById(options.hash!);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth' });
            }
          }, 80);
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    },
    []
  );

  return (
    <RouterContext.Provider
      value={{
        route,
        redirectAfterAuth,
        routeContext,
        navigate,
        setRedirectAfterAuth,
        clearRouteContext,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter harus digunakan di dalam RouterProvider');
  }
  return ctx;
}
