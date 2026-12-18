import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { CompareProvider } from './contexts/CompareContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CompareBar } from './components/CompareBar';
import { HomePage } from './pages/Home/HomePage';
import { HotelsListPage } from './pages/Hotels/HotelsListPage';
import { HotelDetailsPage } from './pages/HotelDetails/HotelDetailsPage';
import { ComparePage } from './pages/Compare/ComparePage';
import { FoodDiningPage } from './pages/Food/FoodDiningPage';
import {
  AboutBannuPage,
  ContactPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/Public/InfoPages';
import { LoginPage, OwnerApplyPage, RegisterPage } from './pages/Auth/AuthPages';
import { CustomerDashboard } from './pages/Customer/CustomerDashboard';
import { OwnerDashboard } from './pages/Owner/OwnerDashboard';
import { AdminDashboard } from './pages/Admin/AdminDashboard';

function AppShell() {
  const { authReady } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#0B2545] text-[#F7C443] font-bold flex items-center justify-center mx-auto animate-pulse">
            BS
          </div>
          <p className="text-xs font-semibold text-slate-500">Loading Bannu Hotel Stay System...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/hotels" element={<HotelsListPage />} />
          <Route path="/hotels/:id" element={<HotelDetailsPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/food" element={<FoodDiningPage />} />
          <Route path="/about" element={<AboutBannuPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin/login" element={<LoginPage isAdminPortal />} />
          <Route path="/owner/apply" element={<OwnerApplyPage />} />

          <Route path="/dashboard" element={<CustomerDashboard />} />
          <Route path="/owner" element={<OwnerDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <CompareBar />
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <CompareProvider>
            <FavoritesProvider>
              <BrowserRouter>
                <AppShell />
              </BrowserRouter>
            </FavoritesProvider>
          </CompareProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
