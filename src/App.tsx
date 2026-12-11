import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { PackagesPage } from './pages/PackagesPage';
import { PackageDetailPage } from './pages/PackageDetailPage';
import { CabBookingPage } from './pages/CabBookingPage';
import { CabReviewPage } from './pages/CabReviewPage';
import { AuthPage } from './pages/AuthPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { HotelDetailPage } from './pages/HotelDetailPage';
import { PartnersPage } from './pages/PartnersPage';
import { PartnerDashboardPage } from './pages/PartnerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './pages/TrustPages';
import { ChatProvider } from './features/chat/ChatContext';
import { AuthProvider } from './context/AuthContext';
import { FloatingChatbot } from './components/FloatingChatbot';

const ScrollToTop: React.FC = () => {
  const { pathname, state } = useLocation();
  useEffect(() => {
    const navState = state as { restoreScroll?: boolean } | null;
    if (navState?.restoreScroll) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, state]);
  return null;
};

const PublicFloatingWidgets: React.FC = () => {
  const { pathname } = useLocation();
  const isConsoleRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/partner') ||
    pathname.startsWith('/owner');
  if (isConsoleRoute) return null;
  return <FloatingChatbot />;
};

export const AppRoutes: React.FC = () => {
  return (
    <AuthProvider>
      <ChatProvider>
        <ScrollToTop />
        <Routes>
          {/* Tour Packages Flow (Stages 1–3) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/packages" element={<PackagesPage />} />
          <Route path="/package/:slug" element={<PackageDetailPage />} />
          <Route path="/hotels/:slug" element={<HotelDetailPage />} />
          <Route path="/partners" element={<PartnersPage />} />
          <Route path="/partner" element={<PartnerDashboardPage />} />
          <Route path="/owner/add-hotel" element={<Navigate to="/partners" replace />} />
          <Route path="/add-hotel" element={<Navigate to="/partners" replace />} />

          {/* Trust & Legal Pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          {/* Private Outstation Cab Booking Flow */}
          <Route path="/cabs" element={<CabBookingPage />} />
          <Route path="/cabs/review" element={<CabReviewPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/my-bookings" element={<MyBookingsPage />} />
          <Route path="/my-bookings/:id" element={<BookingDetailPage />} />

          {/* Unified Single Admin Console */}
          <Route path="/admin" element={<AdminDashboardPage defaultWorkspace="overview" />} />
          <Route path="/admin/hotels" element={<AdminDashboardPage defaultWorkspace="hotels" />} />
          <Route path="/admin/cabs" element={<AdminDashboardPage defaultWorkspace="cabs" />} />
          <Route path="/admin/packages" element={<AdminDashboardPage defaultWorkspace="packages" />} />
          <Route path="/admin/system" element={<AdminDashboardPage defaultWorkspace="system" />} />

          {/* Fallback to Home */}
          <Route path="*" element={<HomePage />} />
        </Routes>

        {/* Bottom-right AI chatbot & WhatsApp on public pages only */}
        <PublicFloatingWidgets />
      </ChatProvider>
    </AuthProvider>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
};

export default App;
