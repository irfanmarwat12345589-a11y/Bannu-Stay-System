import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export const Footer: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#081C38] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#F7C443] text-[#0B2545] flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="font-display text-lg font-bold text-white">{t('brand.name')}</span>
            </Link>
            <p className="text-sm text-slate-300 leading-relaxed">{t('footer.description')}</p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-bold text-white mb-4">{t('footer.quickLinks')}</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/hotels" className="hover:text-[#F7C443] transition-colors">
                  {t('nav.allHotels')}
                </Link>
              </li>
              <li>
                <Link to="/hotels?saved=true" className="hover:text-[#F7C443] transition-colors">
                  {t('nav.saved')}
                </Link>
              </li>
              <li>
                <Link to="/food" className="hover:text-[#F7C443] transition-colors">
                  {t('nav.foodDining')}
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-[#F7C443] transition-colors">
                  {t('nav.compare')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#F7C443] transition-colors">
                  {t('nav.aboutBannu')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Hotel Partners */}
          <div>
            <h4 className="text-sm font-bold text-white mb-4">{t('footer.partners')}</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/owner/apply" className="hover:text-[#F7C443] transition-colors">
                  {t('footer.registerHotel')}
                </Link>
              </li>
              <li>
                <Link to="/owner" className="hover:text-[#F7C443] transition-colors">
                  {t('nav.ownerPortal')}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[#F7C443] transition-colors">
                  {t('footer.privacy')}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#F7C443] transition-colors">
                  {t('footer.terms')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-bold text-white mb-4">{t('footer.legal')}</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#F7C443] shrink-0 mt-0.5" />
                <span>Bannu, Khyber Pakhtunkhwa, Pakistan</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#F7C443] shrink-0" />
                <Link to="/contact" className="hover:text-[#F7C443] transition-colors">
                  {t('nav.contact')}
                </Link>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F7C443] shrink-0" />
                <span className="text-slate-400">Traveler & Partner Assistance</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} Bannu Hotel Stay System — {t('footer.copyright')}
          </p>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-white transition-colors">
              {t('footer.privacy')}
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              {t('footer.terms')}
            </Link>
            <Link to="/admin/login" className="hover:text-white transition-colors">
              {t('nav.adminPanel')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
