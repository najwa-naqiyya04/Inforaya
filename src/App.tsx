import React from 'react';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { AppProvider, useApp } from './contexts/AppContext';
import { RouterProvider, useRouter } from './contexts/RouterContext';
import { AdminPage } from './pages/admin/AdminPage';
import {
  EmailVerificationPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
} from './pages/auth/AuthPages';
import { SituationBriefDetailPage } from './pages/briefs/SituationBriefDetailPage';
import { SituationBriefsPage } from './pages/briefs/SituationBriefsPage';
import { CommunityPage } from './pages/community/CommunityPage';
import { ReportDetailPage } from './pages/community/ReportDetailPage';
import { FacilitiesPage } from './pages/facilities/FacilitiesPage';
import { AppHomePage } from './pages/home/AppHomePage';
import { LandingPage } from './pages/landing/LandingPage';
import { MapPage } from './pages/map/MapPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { RoutesPage } from './pages/routes/RoutesPage';
import { SituationDetailPage } from './pages/situation/SituationDetailPage';

function AppShell() {
  const { route } = useRouter();
  const { toastMessage } = useApp();

  const renderPage = () => {
    switch (route) {
      case '/':
        return <LandingPage />;
      case '/beranda':
        return <AppHomePage />;
      case '/peta':
        return <MapPage />;
      case '/situasi':
        return <SituationDetailPage />;
      case '/ringkasan':
        return <SituationBriefsPage />;
      case '/ringkasan-detail':
        return <SituationBriefDetailPage />;
      case '/rute':
        return <RoutesPage />;
      case '/fasilitas':
        return <FacilitiesPage />;
      case '/komunitas':
        return <CommunityPage />;
      case '/laporan-detail':
        return <ReportDetailPage />;
      case '/profil':
        return <ProfilePage />;
      case '/notifikasi':
        return <NotificationsPage />;
      case '/masuk':
        return <LoginPage />;
      case '/daftar':
        return <RegisterPage />;
      case '/lupa-sandi':
        return <ForgotPasswordPage />;
      case '/verifikasi-email':
        return <EmailVerificationPage />;
      case '/admin':
        return <AdminPage />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#171717] flex flex-col">
      <Navbar />
      <div className="flex-1">{renderPage()}</div>
      <Footer />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 max-w-sm rounded-md border border-[#171717] bg-[#171717] px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </RouterProvider>
  );
}
