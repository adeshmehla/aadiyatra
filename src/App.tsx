import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { PackagesPage } from './pages/PackagesPage';
import { PackageDetailPage } from './pages/PackageDetailPage';
import { CabBookingPage } from './pages/CabBookingPage';
import { CabReviewPage } from './pages/CabReviewPage';
import { AuthPage } from './pages/AuthPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { AdminCabsPage } from './pages/AdminCabsPage';
import { HotelDetailPage } from './pages/HotelDetailPage';
import { AdminHotelsPage } from './pages/AdminHotelsPage';
import { ChatProvider } from './features/chat/ChatContext';
import { AuthProvider } from './context/AuthContext';
import { FloatingChatbot } from './components/FloatingChatbot';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ChatProvider>
          <ScrollToTop />
          <Routes>
            {/* Tour Packages Flow (Stages 1–3) */}
            <Route path="/" element={<HomePage />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/package/:slug" element={<PackageDetailPage />} />
            <Route path="/hotels/:slug" element={<HotelDetailPage />} />

            {/* Private Outstation Cab Booking Flow */}
            <Route path="/cabs" element={<CabBookingPage />} />
            <Route path="/cabs/review" element={<CabReviewPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/my-bookings" element={<MyBookingsPage />} />
            <Route path="/my-bookings/:id" element={<BookingDetailPage />} />
            <Route path="/admin/cabs" element={<AdminCabsPage />} />
            <Route path="/admin/hotels" element={<AdminHotelsPage />} />

            {/* Fallback to Home */}
            <Route path="*" element={<HomePage />} />
          </Routes>

          {/* Bottom-right AI chatbot available on all pages */}
          <FloatingChatbot />
        </ChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
