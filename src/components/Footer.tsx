import React from 'react';
import { Shield, Mail, Phone, MapPin, Facebook, Globe } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';

export default function Footer() {
  const { settings } = useSettings();

  return (
    <footer 
      className="text-slate-300 pt-16 pb-8 transition-colors duration-300"
      style={{ backgroundColor: settings.footerBgColor }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Centered Header */}
        <div className="flex flex-col items-center text-center mb-8">
          {settings.logoUrl ? (
            <div className="h-20 w-20 bg-white rounded-full p-2 mb-6 shadow-lg border border-slate-100/10 overflow-hidden flex items-center justify-center">
              <img src={settings.logoUrl} alt="Organization Logo" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
            </div>
          ) : (
            <div className="bg-emerald-600 p-4 rounded-full mb-6 shadow-lg shadow-emerald-900/20">
              <Shield className="h-10 w-10 text-white" />
            </div>
          )}
          <div className="flex flex-col">
            <span className="text-white font-bold text-2xl md:text-3xl leading-tight">
              {settings.orgNameTh}
            </span>
            <span className="text-slate-400 text-sm md:text-base font-medium uppercase tracking-[0.2em] mt-2">
              {settings.orgNameEn}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center text-center mb-12">
          <ul className="space-y-6 max-w-4xl">
            <li className="flex items-start space-x-4 justify-center">
              <MapPin className="h-6 w-6 text-emerald-500 shrink-0 mt-0.5" />
              <span className="text-base leading-relaxed">
                {settings.address}
              </span>
            </li>
            <li className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
              <div className="flex items-center space-x-3">
                <Phone className="h-5 w-5 text-emerald-500 shrink-0" />
                <span className="text-base font-medium">{settings.phone}</span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-emerald-500 shrink-0" />
                <span className="text-base font-medium">{settings.orgEmail}</span>
              </div>
            </li>
          </ul>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col md:row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} {settings.orgNameTh}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
