import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  Globe,
  Heart,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { useLanguage } from '../contexts/LanguageContext';

export const Navbar: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { firebaseUser, userProfile, isAdmin, isOwner, logout } = useAuth();
  const { favoriteIds } = useFavorites();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/hotels', label: t('nav.allHotels') },
    { to: '/food', label: t('nav.foodDining') },
    { to: '/about', label: t('nav.aboutBannu') },
    { to: '/contact', label: t('nav.contact') },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B2545] text-white border-b border-white/10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-[72px] gap-3">
          {/* Left: Logo + Brand + Tagline */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
            onClick={() => setMobileOpen(false)}
          >
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-[#F7C443] text-[#0B2545] flex items-center justify-center shadow-sm group-hover:bg-[#E5B22E] transition-colors shrink-0">
              <Building2 className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-sm sm:text-base xl:text-lg font-bold tracking-tight whitespace-nowrap text-white">
                {t('brand.name')}
              </span>
              <span className="hidden xl:block text-[11px] text-slate-300 whitespace-nowrap">
                {t('brand.tagline')}
              </span>
            </div>
          </Link>

          {/* Center: Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-2.5 xl:px-3.5 py-2 rounded-lg text-xs xl:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#F7C443] text-[#0B2545]'
                      : 'text-slate-100 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Saved + Language Switcher + Auth / Role Actions */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <Link
              to="/hotels?saved=true"
              title={t('nav.saved')}
              className="relative inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white whitespace-nowrap transition-colors"
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  favoriteIds.length > 0 ? 'text-[#F7C443] fill-[#F7C443]' : 'text-slate-200'
                }`}
              />
              <span className="hidden xl:inline">{t('nav.saved')}</span>
              {favoriteIds.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#F7C443] text-[#0B2545] text-[10px] font-extrabold tabular-nums">
                  {favoriteIds.length}
                </span>
              )}
            </Link>

            <div className="flex items-center bg-white/10 rounded-lg p-0.5 border border-white/15">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  language === 'en'
                    ? 'bg-white text-[#0B2545]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ur')}
                className={`px-2 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  language === 'ur'
                    ? 'bg-white text-[#0B2545]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                اردو
              </button>
            </div>

            {firebaseUser ? (
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F7C443] text-[#0B2545] text-xs font-bold whitespace-nowrap hover:bg-[#E5B22E] transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t('nav.adminPanel')}
                  </Link>
                )}
                {isOwner && (
                  <Link
                    to="/owner"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 text-white text-xs font-semibold whitespace-nowrap hover:bg-white/25 transition-colors"
                  >
                    {t('nav.ownerPortal')}
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/25 text-white text-xs font-semibold whitespace-nowrap hover:bg-white/10 transition-colors max-w-[145px]"
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {userProfile?.fullName || firebaseUser.displayName || t('nav.dashboard')}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={t('nav.logout')}
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg border border-white/30 text-xs xl:text-sm font-semibold text-white whitespace-nowrap hover:bg-white/10 transition-colors"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-2 rounded-lg bg-[#F7C443] text-[#0B2545] text-xs xl:text-sm font-bold whitespace-nowrap hover:bg-[#E5B22E] transition-colors"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex lg:hidden items-center gap-2">
            <Link
              to="/hotels?saved=true"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white border border-white/15"
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  favoriteIds.length > 0 ? 'text-[#F7C443] fill-[#F7C443]' : 'text-white'
                }`}
              />
              {favoriteIds.length > 0 && <span className="tabular-nums">{favoriteIds.length}</span>}
            </Link>
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
              className="px-2.5 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white border border-white/15"
            >
              {language === 'en' ? 'اردو' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#081C38] border-t border-white/10 px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-lg text-sm font-semibold ${
                  isActive ? 'bg-[#F7C443] text-[#0B2545]' : 'text-slate-100 hover:bg-white/10'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/hotels?saved=true"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-100 hover:bg-white/10"
          >
            <span className="inline-flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#F7C443]" />
              {t('nav.saved')}
            </span>
            <span className="text-xs font-bold tabular-nums">{favoriteIds.length}</span>
          </Link>
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            {firebaseUser ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-white/10 text-white text-sm font-semibold text-center"
                >
                  {t('nav.dashboard')}
                </Link>
                {isOwner && (
                  <Link
                    to="/owner"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-2.5 rounded-lg bg-white/10 text-white text-sm font-semibold text-center"
                  >
                    {t('nav.ownerPortal')}
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-2.5 rounded-lg bg-[#F7C443] text-[#0B2545] text-sm font-bold text-center"
                  >
                    {t('nav.adminPanel')}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2.5 rounded-lg border border-white/20 text-slate-200 text-sm font-semibold"
                >
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-white/25 text-white text-sm font-semibold text-center"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-[#F7C443] text-[#0B2545] text-sm font-bold text-center"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
