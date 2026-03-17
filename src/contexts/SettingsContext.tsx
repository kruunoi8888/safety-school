import React, { createContext, useContext, useState, useEffect } from 'react';

interface AppSettings {
  orgNameTh: string;
  orgNameEn: string;
  address: string;
  phone: string;
  orgEmail: string;
  logoUrl: string;
  bannerUrl: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerTitleColor: string;
  bannerSubtitleColor: string;
  bannerTextColor: string;
  bannerOverlayColor: string;
  footerBgColor: string;
  primaryFont: string;
  bodyBgColor: string;
  lineNotifyToken: string;
  emailRecipient: string;
  emailSender: string;
  emailPassword: string;
  gasWebUrl: string;
  enableLineNotify: boolean;
  enableEmailNotify: boolean;
}

const defaultSettings: AppSettings = {
  orgNameTh: 'ระบบบริหารจัดการสถานศึกษาปลอดภัย',
  orgNameEn: 'Safe School Management System',
  address: 'อาคาร สพฐ. 2 ชั้น 6 กระทรวงศึกษาธิการ ถ.ราชดำเนินนอก เขตดุสิต กรุงเทพฯ 10300',
  phone: '02-288-5544',
  orgEmail: 'special_edu@obec.go.th',
  logoUrl: '',
  bannerUrl: 'https://picsum.photos/seed/school-bg/1920/1080?blur=5',
  bannerTitle: 'ระบบบริหารจัดการสถานศึกษาปลอดภัย',
  bannerSubtitle: 'ศูนย์กลางการเฝ้าระวังและบริหารจัดการความปลอดภัยในสถานศึกษา สังกัดสำนักบริหารการศึกษาพิเศษ เพื่อความปลอดภัยของนักเรียนทุกคน',
  bannerTitleColor: '#ffffff',
  bannerSubtitleColor: '#ffffff',
  bannerTextColor: '#ffffff',
  bannerOverlayColor: 'rgba(15, 23, 42, 0.8)', // slate-900 with opacity
  footerBgColor: '#0f172a', // slate-900
  primaryFont: 'Prompt',
  bodyBgColor: '#f8fafc', // slate-50
  lineNotifyToken: '',
  emailRecipient: '',
  emailSender: '',
  emailPassword: '',
  gasWebUrl: '',
  enableLineNotify: false,
  enableEmailNotify: false,
};

interface SettingsContextType {
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  user: any | null;
  token: string | null;
  login: (user: any, token: string) => void;
  logout: () => void;
  updateUser: (userData: any) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('app_settings');
    return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
  });

  const [user, setUser] = useState<any | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('token');
  });

  useEffect(() => {
    localStorage.setItem('app_settings', JSON.stringify(settings));
    
    // Sync settings to backend
    if (token) {
      fetch('/api/settings', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          orgNameTh: settings.orgNameTh,
          orgNameEn: settings.orgNameEn,
          address: settings.address,
          phone: settings.phone,
          orgEmail: settings.orgEmail,
          logoUrl: settings.logoUrl,
          bannerUrl: settings.bannerUrl,
          bannerTitle: settings.bannerTitle,
          bannerSubtitle: settings.bannerSubtitle,
          bannerTitleColor: settings.bannerTitleColor,
          bannerSubtitleColor: settings.bannerSubtitleColor,
          bannerTextColor: settings.bannerTextColor,
          bannerOverlayColor: settings.bannerOverlayColor,
          footerBgColor: settings.footerBgColor,
          primaryFont: settings.primaryFont,
          bodyBgColor: settings.bodyBgColor,
          lineNotifyToken: settings.lineNotifyToken,
          emailRecipient: settings.emailRecipient,
          emailSender: settings.emailSender,
          emailPassword: settings.emailPassword,
          gasWebUrl: settings.gasWebUrl,
          enableLineNotify: settings.enableLineNotify,
          enableEmailNotify: settings.enableEmailNotify,
        })
      })
      .then(res => {
        if (!res.ok) return { success: false };
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          return res.json();
        }
        return { success: false };
      })
      .then(data => {
        if (data.success) {
          console.log('Settings synced to backend');
        }
      })
      .catch(err => console.error('Settings sync failed:', err));
    }
  }, [settings, token]);

  useEffect(() => {
    // Fetch settings from backend on mount
    fetch('/api/settings', {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    })
      .then(res => {
        if (!res.ok) return null;
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          return res.json();
        }
        return null;
      })
      .then(data => {
        if (data && Object.keys(data).length > 0) {
          setSettings(prev => ({
            ...prev,
            orgNameTh: data.orgNameTh !== undefined ? data.orgNameTh : prev.orgNameTh,
            orgNameEn: data.orgNameEn !== undefined ? data.orgNameEn : prev.orgNameEn,
            address: data.address !== undefined ? data.address : prev.address,
            phone: data.phone !== undefined ? data.phone : prev.phone,
            orgEmail: data.orgEmail !== undefined ? data.orgEmail : prev.orgEmail,
            logoUrl: data.logoUrl !== undefined ? data.logoUrl : prev.logoUrl,
            bannerUrl: data.bannerUrl !== undefined ? data.bannerUrl : prev.bannerUrl,
            bannerTitle: data.bannerTitle !== undefined ? data.bannerTitle : prev.bannerTitle,
            bannerSubtitle: data.bannerSubtitle !== undefined ? data.bannerSubtitle : prev.bannerSubtitle,
            bannerTitleColor: data.bannerTitleColor !== undefined ? data.bannerTitleColor : prev.bannerTitleColor,
            bannerSubtitleColor: data.bannerSubtitleColor !== undefined ? data.bannerSubtitleColor : prev.bannerSubtitleColor,
            bannerTextColor: data.bannerTextColor !== undefined ? data.bannerTextColor : prev.bannerTextColor,
            bannerOverlayColor: data.bannerOverlayColor !== undefined ? data.bannerOverlayColor : prev.bannerOverlayColor,
            footerBgColor: data.footerBgColor !== undefined ? data.footerBgColor : prev.footerBgColor,
            primaryFont: data.primaryFont !== undefined ? data.primaryFont : prev.primaryFont,
            bodyBgColor: data.bodyBgColor !== undefined ? data.bodyBgColor : prev.bodyBgColor,
            lineNotifyToken: data.lineNotifyToken !== undefined ? data.lineNotifyToken : prev.lineNotifyToken,
            emailRecipient: data.emailRecipient !== undefined ? data.emailRecipient : prev.emailRecipient,
            emailSender: data.emailSender !== undefined ? data.emailSender : prev.emailSender,
            emailPassword: data.emailPassword !== undefined ? data.emailPassword : prev.emailPassword,
            gasWebUrl: data.gasWebUrl !== undefined ? data.gasWebUrl : prev.gasWebUrl,
            enableLineNotify: data.enableLineNotify === 'true' || data.enableLineNotify === true,
            enableEmailNotify: data.enableEmailNotify === 'true' || data.enableEmailNotify === true,
          }));
        }
      })
      .catch(err => console.error('Failed to fetch settings:', err));

    // Refresh user profile on mount if token exists
    if (token) {
      fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => {
          if (!res.ok) {
            if (res.status === 401) logout();
            return null;
          }
          return res.json();
        })
        .then(data => {
          if (data && data.success && data.user) {
            updateUser(data.user);
          }
        })
        .catch(err => console.error('Failed to refresh user profile:', err));
    }
  }, [token]);

  useEffect(() => {
    document.body.style.backgroundColor = settings.bodyBgColor;
    
    // Check if background is dark to apply text outline for readability
    const isDark = (color: string) => {
      if (!color) return false;
      let r, g, b;
      if (color.startsWith('#')) {
        const hex = color.replace('#', '');
        r = parseInt(hex.substring(0, 2), 16);
        g = parseInt(hex.substring(2, 4), 16);
        b = parseInt(hex.substring(4, 6), 16);
      } else if (color.startsWith('rgb')) {
        const match = color.match(/\d+/g);
        if (match) {
          [r, g, b] = match.map(Number);
        }
      }
      if (r !== undefined && g !== undefined && b !== undefined) {
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance < 0.6; // Threshold for "dark enough" to need outline
      }
      return false;
    };

    if (isDark(settings.bodyBgColor)) {
      document.body.classList.add('is-dark-bg');
    } else {
      document.body.classList.remove('is-dark-bg');
    }
  }, [settings.bodyBgColor]);

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const login = (userData: any, userToken: string) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', userToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  const updateUser = (userData: any) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, user, token, login, logout, updateUser }}>
      <link 
        rel="stylesheet" 
        href={`https://fonts.googleapis.com/css2?family=${settings.primaryFont.replace(/ /g, '+')}:wght@300;400;500;600;700;800&display=swap`} 
      />
      <style>
        {`
          :root { 
            --app-font: "${settings.primaryFont}", sans-serif !important; 
            --font-sans: "${settings.primaryFont}", sans-serif !important; 
            --body-bg: ${settings.bodyBgColor};
          }
          * { 
            font-family: "${settings.primaryFont}", sans-serif !important; 
          }
          html, body, .min-h-screen, #root { 
            background-color: var(--body-bg) !important;
            transition: background-color 0.3s ease;
          }
          /* Protect specific containers to keep their original look */
          .bg-white, 
          [class*="rounded-3xl"].bg-white,
          .admin-profile-frame,
          header,
          nav,
          .news-section,
          .dashboard-container {
            background-color: white !important;
          }
          /* Protect icon backgrounds and light accents */
          .bg-emerald-50 { background-color: #ecfdf5 !important; }
          .bg-slate-50 { background-color: #f8fafc !important; }
          .bg-indigo-50 { background-color: #eef2ff !important; }
          .bg-amber-50 { background-color: #fffbeb !important; }
          .bg-blue-50 { background-color: #eff6ff !important; }
          .bg-teal-50 { background-color: #f0fdfa !important; }
          .bg-rose-50 { background-color: #fff1f2 !important; }
          .bg-red-50 { background-color: #fef2f2 !important; }
          
          /* Protect slightly darker accents used for icons */
          .bg-emerald-100 { background-color: #d1fae5 !important; }
          .bg-slate-100 { background-color: #f1f5f9 !important; }
          .bg-indigo-100 { background-color: #e0e7ff !important; }
          .bg-amber-100 { background-color: #fef3c7 !important; }
          .bg-blue-100 { background-color: #dbeafe !important; }
          .bg-teal-100 { background-color: #ccfbf1 !important; }
          .bg-rose-100 { background-color: #ffe4e6 !important; }
          .bg-red-100 { background-color: #fee2e2 !important; }
          /* Specific protection for the user profile frame in navbar */
          .user-profile-frame {
            background-color: #f8fafc !important; /* slate-50 */
          }
          .user-profile-frame img {
            border-radius: 9999px !important;
          }

          /* Text outline for readability on dark backgrounds */
          .is-dark-bg .text-slate-900,
          .is-dark-bg .text-slate-800,
          .is-dark-bg .text-slate-700,
          .is-dark-bg .text-gray-900,
          .is-dark-bg .text-gray-800,
          .is-dark-bg .text-black,
          .is-dark-bg h1,
          .is-dark-bg h2,
          .is-dark-bg h3,
          .is-dark-bg h4,
          .is-dark-bg h5,
          .is-dark-bg h6,
          .is-dark-bg p,
          .is-dark-bg label,
          .is-dark-bg span,
          .is-dark-bg div {
            /* Only apply to text NOT inside protected light backgrounds */
            text-shadow: 0 0 2px #fff, 0 0 1px #fff !important;
            transition: text-shadow 0.3s ease;
          }

          /* Reset text shadow for elements inside white/light containers */
          .bg-white h1, .bg-white h2, .bg-white h3, .bg-white p, .bg-white span, .bg-white label, .bg-white div,
          .bg-slate-50 h1, .bg-slate-50 h2, .bg-slate-50 h3, .bg-slate-50 p, .bg-slate-50 span, .bg-slate-50 div,
          .bg-emerald-50 h1, .bg-emerald-50 h2, .bg-emerald-50 h3, .bg-emerald-50 p, .bg-emerald-50 span, .bg-emerald-50 div,
          header h1, header h2, header h3, header p, header span,
          nav span, nav div,
          .news-section *,
          .dashboard-container *,
          .admin-profile-frame * {
            text-shadow: none !important;
          }
        `}
      </style>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
