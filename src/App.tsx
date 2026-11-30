import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { PackagesPage } from './pages/PackagesPage';
import { PackageDetailPage } from './pages/PackageDetailPage';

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
      <ScrollToTop />
      <Routes>
        {/* Stage 1: Home Page */}
        <Route path="/" element={<HomePage />} />

        {/* Stage 2: Search Results Page */}
        <Route path="/packages" element={<PackagesPage />} />
        
        {/* Package Detail View carrying all search params forward */}
        <Route path="/package/:slug" element={<PackageDetailPage />} />

        {/* Fallback to Home */}
        <Route path="*" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
