import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Building2,
  ChevronRight,
  FileText,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  MessageSquareText,
  Route,
  ShieldAlert,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { AppRoute } from '../../types';
import { UserAvatar } from '../common/CommonUi';

export function InfoRayaMark({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="24" height="24" rx="4" fill="#E60012" />
        <rect x="6" y="6" width="3.5" height="12" fill="#FFFFFF" />
        <rect x="12" y="6" width="6" height="3.5" fill="#FFFFFF" />
        <rect x="12" y="11.25" width="4.5" height="3" fill="#FFFFFF" />
        <rect x="12" y="15.5" width="6" height="2.5" fill="#FFFFFF" />
      </svg>
      <span
        className={`text-[18px] font-extrabold tracking-[-0.03em] ${
          light ? 'text-white' : 'text-[#171717]'
        }`}
      >
        Info<span className="text-[#E60012]">Raya</span>
      </span>
    </span>
  );
}

export function isPublicWebsiteRoute(route: AppRoute): boolean {
  return route === '/';
}

interface DesktopNavItem {
  label: string;
  compactLabel: string;
  mediumLabel?: string;
  to: AppRoute;
  matchRoutes: AppRoute[];
}

interface MobileNavItem {
  label: string;
  description?: string;
  to: AppRoute;
  matchRoutes: AppRoute[];
  icon: React.ComponentType<{ className?: string }>;
}

const APP_DESKTOP_NAV_ITEMS: DesktopNavItem[] = [
  {
    label: 'Beranda',
    compactLabel: 'Beranda',
    to: '/beranda',
    matchRoutes: ['/beranda'],
  },
  {
    label: 'Peta Situasi',
    compactLabel: 'Peta',
    mediumLabel: 'Peta Situasi',
    to: '/peta',
    matchRoutes: ['/peta', '/situasi'],
  },
  {
    label: 'Ringkasan Situasi',
    compactLabel: 'Ringkasan',
    mediumLabel: 'Ringkasan',
    to: '/ringkasan',
    matchRoutes: ['/ringkasan', '/ringkasan-detail'],
  },
  {
    label: 'Rute Alternatif',
    compactLabel: 'Rute',
    mediumLabel: 'Rute',
    to: '/rute',
    matchRoutes: ['/rute'],
  },
  {
    label: 'Fasilitas Publik',
    compactLabel: 'Fasilitas',
    mediumLabel: 'Fasilitas',
    to: '/fasilitas',
    matchRoutes: ['/fasilitas'],
  },
  {
    label: 'Laporan Warga',
    compactLabel: 'Laporan',
    mediumLabel: 'Laporan Warga',
    to: '/komunitas',
    matchRoutes: ['/komunitas', '/laporan-detail'],
  },
];

const LANDING_NAV_ITEMS: {
  label: string;
  to: AppRoute;
  hash?: string;
}[] = [
  { label: 'Home', to: '/', hash: 'hero' },
  { label: 'About', to: '/', hash: 'about' },
  { label: 'Features', to: '/', hash: 'features' },
  { label: 'How It Works', to: '/', hash: 'how-it-works' },
];

const MOBILE_PRIMARY_ITEMS: MobileNavItem[] = [
  {
    label: 'Beranda',
    description: 'Ringkasan situasi & akses cepat',
    to: '/beranda',
    matchRoutes: ['/beranda'],
    icon: LayoutDashboard,
  },
  {
    label: 'Peta Situasi',
    description: 'Titik aksi, lalu lintas & fasilitas',
    to: '/peta',
    matchRoutes: ['/peta', '/situasi'],
    icon: Map,
  },
  {
    label: 'Ringkasan Situasi',
    description: 'Konteks isu & perkembangan terbaru',
    to: '/ringkasan',
    matchRoutes: ['/ringkasan', '/ringkasan-detail'],
    icon: FileText,
  },
  {
    label: 'Laporan Warga',
    description: 'Laporan lapangan dari komunitas',
    to: '/komunitas',
    matchRoutes: ['/komunitas', '/laporan-detail'],
    icon: MessageSquareText,
  },
  {
    label: 'Profil',
    description: 'Akun, laporan saya & pengaturan',
    to: '/profil',
    matchRoutes: ['/profil'],
    icon: User,
  },
];

const MOBILE_SECONDARY_ITEMS: MobileNavItem[] = [
  {
    label: 'Rute Alternatif',
    to: '/rute',
    matchRoutes: ['/rute'],
    icon: Route,
  },
  {
    label: 'Fasilitas Publik',
    to: '/fasilitas',
    matchRoutes: ['/fasilitas'],
    icon: Building2,
  },
  {
    label: 'Notifikasi Dampak',
    to: '/notifikasi',
    matchRoutes: ['/notifikasi'],
    icon: Bell,
  },
];

export function Navbar() {
  const { route, navigate } = useRouter();
  const { currentUser, isAdmin, unreadNotificationCount, logout } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  const isPublicLanding = isPublicWebsiteRoute(route);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [route]);

  // Automatically close mobile drawer if viewport expands to tablet/desktop (>= 768px)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleViewportChange = (e: MediaQueryListEvent | MediaQueryList) => {
      if (e.matches) {
        setMobileMenuOpen(false);
      }
    };
    handleViewportChange(mq);
    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, []);

  // Escape key handling for mobile drawer
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavigate = (target: AppRoute, hash?: string) => {
    setMobileMenuOpen(false);
    navigate(target, hash ? { hash } : undefined);
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/beranda');
  };

  return (
    <>
      <header
        className={
          isPublicLanding
            ? 'absolute inset-x-0 top-0 z-40 bg-transparent'
            : 'sticky top-0 z-40 border-b border-[#E2E2E2] bg-[#FFFFFF]'
        }
      >
        <div
          className={`mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-3 sm:px-6 lg:px-8 ${
            isPublicLanding ? 'h-20' : 'h-16'
          }`}
        >
          {/* Left: Brand Mark (InfoRaya logo + wordmark on left across all breakpoints) */}
          <div className="flex items-center shrink-0">
            <a
              href={isPublicLanding ? '/' : '/beranda'}
              onClick={(e) => {
                e.preventDefault();
                handleNavigate(isPublicLanding ? '/' : '/beranda');
              }}
              className="inline-flex items-center rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E60012] shrink-0"
              aria-label={isPublicLanding ? 'InfoRaya Home' : 'InfoRaya Beranda'}
            >
              <InfoRayaMark light={isPublicLanding} />
            </a>
          </div>

          {/* Center: Horizontal Desktop & Tablet Navigation (>= 768px, strictly hidden on mobile) */}
          {isPublicLanding ? (
            <nav
              aria-label="Landing page navigation"
              className="hidden md:flex items-center gap-6 lg:gap-9"
            >
              {LANDING_NAV_ITEMS.map((item) => (
                <a
                  key={item.label}
                  href={item.hash ? `${item.to}#${item.hash}` : item.to}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigate(item.to, item.hash);
                  }}
                  className="inline-flex h-12 items-center text-xs lg:text-sm font-semibold text-white/90 hover:text-white underline-offset-4 hover:underline decoration-[#E60012] decoration-2 transition-colors whitespace-nowrap shrink-0"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          ) : (
            <nav
              aria-label="Navigasi utama InfoRaya"
              className="hidden md:flex items-center gap-4 lg:gap-5 xl:gap-6"
            >
              {APP_DESKTOP_NAV_ITEMS.map((item) => {
                const active = item.matchRoutes.includes(route);
                return (
                  <a
                    key={item.to}
                    href={item.to}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigate(item.to);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex h-16 items-center border-b-2 text-xs lg:text-[13px] xl:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[#E60012] text-[#171717]'
                        : 'border-transparent text-[#595959] hover:text-[#171717]'
                    }`}
                  >
                    <span className="lg:hidden">{item.compactLabel}</span>
                    <span className="hidden lg:inline xl:hidden">
                      {item.mediumLabel ?? item.label}
                    </span>
                    <span className="hidden xl:inline">{item.label}</span>
                  </a>
                );
              })}

              {isAdmin && (
                <a
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigate('/admin');
                  }}
                  aria-current={route === '/admin' ? 'page' : undefined}
                  className={`inline-flex h-16 items-center border-b-2 text-xs lg:text-[13px] xl:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    route === '/admin'
                      ? 'border-[#E60012] text-[#E60012]'
                      : 'border-transparent text-[#E60012]/85 hover:text-[#E60012]'
                  }`}
                >
                  Admin
                </a>
              )}
            </nav>
          )}

          {/* Right: Contextual Utilities + Far-Right Mobile Hamburger (< 768px only) */}
          <div className="flex items-center gap-2 shrink-0">
            {isPublicLanding ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNavigate('/peta')}
                  className="group inline-flex h-11 md:h-10 items-center gap-1.5 rounded-md bg-[#FFFFFF] px-3 sm:px-4 text-xs font-bold text-[#171717] hover:bg-[#E60012] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Map</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-[#E60012] group-hover:text-white transition-colors"
                    aria-hidden="true"
                  />
                </button>

                <button
                  ref={mobileTriggerRef}
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-expanded={mobileMenuOpen}
                  aria-controls="inforaya-nav-menu-mobile"
                  aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                  className={`md:hidden inline-flex h-11 w-11 items-center justify-center rounded-md border transition-colors shrink-0 ${
                    mobileMenuOpen
                      ? 'border-white bg-white text-[#171717]'
                      : 'border-white/35 bg-[#171717]/65 text-white hover:border-white hover:bg-[#171717]'
                  }`}
                >
                  {mobileMenuOpen ? (
                    <X className="h-5 w-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
                  )}
                </button>
              </>
            ) : (
              <>
                {/* Notification Icon + Badge (visible on mobile & desktop) */}
                <button
                  type="button"
                  onClick={() => handleNavigate('/notifikasi')}
                  aria-label={`Notifikasi dampak (${unreadNotificationCount} belum dibaca)`}
                  className={`relative inline-flex h-11 w-11 md:h-10 md:w-10 items-center justify-center rounded-md border transition-colors shrink-0 ${
                    route === '/notifikasi'
                      ? 'border-[#171717] bg-[#171717] text-white'
                      : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3]'
                  }`}
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-sm bg-[#E60012] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>

                {/* Desktop & Tablet Only Account Control (Profile removed from mobile navbar; accessible in hamburger drawer) */}
                {currentUser ? (
                  <button
                    type="button"
                    onClick={() => handleNavigate('/profil')}
                    aria-label="Buka halaman Profil"
                    aria-current={route === '/profil' ? 'page' : undefined}
                    className={`hidden md:inline-flex h-10 items-center gap-2 rounded-md border px-2 lg:px-2.5 text-xs font-semibold transition-colors shrink-0 ${
                      route === '/profil'
                        ? 'border-[#171717] bg-[#F3F3F3] text-[#171717]'
                        : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717]'
                    }`}
                  >
                  <UserAvatar
                    username={currentUser.username}
                    initials={currentUser.initials}
                    color={currentUser.avatarColor}
                    size="sm"
                  />
                    <span className="hidden lg:inline max-w-[110px] truncate">
                      {currentUser.displayName.split(' ')[0]}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNavigate('/masuk')}
                    className="hidden md:inline-flex h-10 items-center gap-1.5 rounded-md bg-[#171717] px-3 sm:px-4 text-xs font-semibold text-white hover:bg-[#E60012] transition-colors whitespace-nowrap shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Masuk</span>
                  </button>
                )}

                {/* Mobile-only Far-Right Hamburger Trigger (< 768px) */}
                <button
                  ref={mobileTriggerRef}
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-expanded={mobileMenuOpen}
                  aria-controls="inforaya-nav-menu-mobile"
                  aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                  className={`md:hidden inline-flex h-11 w-11 items-center justify-center rounded-md border transition-colors shrink-0 ${
                    mobileMenuOpen
                      ? 'border-[#171717] bg-[#171717] text-white'
                      : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3]'
                  }`}
                >
                  {mobileMenuOpen ? (
                    <X className="h-5 w-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE SLIDE-OUT DRAWER NAVIGATION MENU (strictly < 768px, anchored to right matching far-right hamburger) */}
      {mobileMenuOpen && (
        <div className="md:hidden">
          <div
            className="fixed inset-0 z-50 bg-[#171717]/50 transition-opacity"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <nav
            id="inforaya-nav-menu-mobile"
            aria-label="Menu navigasi mobile InfoRaya"
            className="fixed inset-y-0 right-0 z-[60] flex w-[86vw] max-w-[320px] flex-col border-l border-[#E2E2E2] bg-[#FFFFFF] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E2E2] px-4 py-3.5">
              <button
                type="button"
                onClick={() => handleNavigate(isPublicLanding ? '/' : '/beranda')}
                className="text-left focus:outline-none"
              >
                <InfoRayaMark />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  mobileTriggerRef.current?.focus();
                }}
                aria-label="Tutup menu navigasi"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717] transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3.5">
              {isPublicLanding && (
                <>
                  <p className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777777]">
                    On This Page
                  </p>
                  <ul className="space-y-0.5">
                    {LANDING_NAV_ITEMS.map((item) => (
                      <li key={item.label}>
                        <button
                          type="button"
                          onClick={() => handleNavigate(item.to, item.hash)}
                          className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-xs font-semibold text-[#171717] hover:bg-[#F3F3F3] transition-colors"
                        >
                          <span>{item.label}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="my-3.5 border-t border-[#E2E2E2]" />
                </>
              )}

              <p className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777777]">
                Navigasi Utama
              </p>
              <ul className="space-y-1">
                {MOBILE_PRIMARY_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = item.matchRoutes.includes(route);
                  return (
                    <li key={item.to}>
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.to)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'bg-[#171717] text-white'
                            : 'text-[#171717] hover:bg-[#F3F3F3]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${active ? 'text-[#E60012]' : 'text-[#595959]'}`}
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-bold leading-tight">
                              {item.label}
                            </span>
                            {item.description && (
                              <span
                                className={`mt-0.5 block truncate text-[11px] ${
                                  active ? 'text-neutral-300' : 'text-[#595959]'
                                }`}
                              >
                                {item.description}
                              </span>
                            )}
                          </span>
                        </span>
                        <ChevronRight
                          className={`h-4 w-4 shrink-0 ${active ? 'text-white/70' : 'text-[#777777]'}`}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="my-3.5 border-t border-[#E2E2E2]" />

              <p className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777777]">
                Layanan &amp; Akses
              </p>
              <ul className="space-y-0.5">
                {MOBILE_SECONDARY_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = item.matchRoutes.includes(route);
                  const showBadge = item.to === '/notifikasi' && unreadNotificationCount > 0;
                  return (
                    <li key={item.to}>
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.to)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-md px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#F3F3F3] text-[#E60012]'
                            : 'text-[#404040] hover:bg-[#F3F3F3] hover:text-[#171717]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${active ? 'text-[#E60012]' : 'text-[#595959]'}`}
                            aria-hidden="true"
                          />
                          <span>{item.label}</span>
                        </span>
                        {showBadge && (
                          <span className="rounded-md bg-[#E60012] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                            {unreadNotificationCount}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}

                {isAdmin && (
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('/admin')}
                      aria-current={route === '/admin' ? 'page' : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        route === '/admin'
                          ? 'bg-[#F3F3F3] text-[#E60012]'
                          : 'text-[#404040] hover:bg-[#F3F3F3] hover:text-[#171717]'
                      }`}
                    >
                      <ShieldAlert className="h-4 w-4 shrink-0 text-[#E60012]" aria-hidden="true" />
                      <span>Panel Moderasi Admin</span>
                    </button>
                  </li>
                )}

                {!isPublicLanding && (
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('/')}
                      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-xs font-semibold text-[#595959] hover:bg-[#F3F3F3] hover:text-[#171717] transition-colors"
                    >
                      <Home className="h-4 w-4 shrink-0 text-[#777777]" aria-hidden="true" />
                      <span>Tentang InfoRaya</span>
                    </button>
                  </li>
                )}
              </ul>
            </div>

            <div className="border-t border-[#E2E2E2] bg-[#F3F3F3]/70 p-3.5">
              {currentUser ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => handleNavigate('/profil')}
                    className="flex w-full items-center gap-3 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] p-2.5 text-left hover:border-[#171717] transition-colors"
                  >
                  <UserAvatar
                    username={currentUser.username}
                    initials={currentUser.initials}
                    color={currentUser.avatarColor}
                    size="sm"
                  />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#171717]">
                        {currentUser.displayName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#595959]">
                        @{currentUser.username} · {currentUser.role === 'admin' ? 'Admin' : 'Warga'}
                      </p>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#777777]" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#E60012] hover:border-[#E60012] transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleNavigate('/masuk')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#171717] px-3 py-2 text-xs font-semibold text-white hover:bg-[#E60012] transition-colors"
                    >
                      <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Masuk</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('/daftar')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Daftar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
