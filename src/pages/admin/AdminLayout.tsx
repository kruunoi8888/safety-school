import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard,
  School, 
  AlertTriangle, 
  Users, 
  Settings, 
  LogOut,
  ChevronRight,
  Menu,
  X,
  Home,
  Bell,
  Newspaper,
  FileText,
  BarChart
} from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, settings } = useSettings();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!user || (user.role !== 'Admin Central' && user.role !== 'Regional Office' && user.role !== 'School Staff')) {
      navigate('/');
      return;
    }
  }, [user, navigate, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { path: '/admin', icon: LayoutDashboard, label: 'แดชบอร์ด', roles: ['Admin Central', 'Regional Office', 'School Staff'] },
    { path: '/', icon: Home, label: 'กลับหน้าเว็บไซต์หลัก' },
    { path: '/admin/schools', icon: School, label: 'จัดการสถานศึกษา', roles: ['Admin Central', 'Regional Office', 'School Staff'] },
    { path: '/admin/incidents', icon: AlertTriangle, label: 'จัดการเหตุการณ์', roles: ['Admin Central', 'Regional Office', 'School Staff'] },
    { path: '/admin/news', icon: Newspaper, label: 'จัดการข่าวประชาสัมพันธ์', roles: ['Admin Central', 'Regional Office'] },
    { path: '/admin/documents', icon: FileText, label: 'จัดการเอกสารที่เกี่ยวข้อง', roles: ['Admin Central', 'Regional Office'] },
    { path: '/admin/reports', icon: BarChart, label: 'จัดการรายงาน', roles: ['Admin Central', 'Regional Office'] },
    { path: '/admin/users', icon: Users, label: 'จัดการผู้ใช้งาน', roles: ['Admin Central'] },
    { path: '/admin/system', icon: Settings, label: 'ตั้งค่าระบบ', roles: ['Admin Central'] },
    { path: '/admin/settings', icon: Bell, label: 'ตั้งค่าการแจ้งเตือน', roles: ['Admin Central'] },
  ];

  const filteredNavItems = navItems.filter(item => 
    !item.roles || (user && item.roles.includes(user.role))
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <Link to="/admin/system" className="flex items-center space-x-2">
          <div className="w-8 h-8 flex items-center justify-center overflow-hidden rounded-lg border border-slate-100">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            ) : (
              <School className="h-5 w-5 text-emerald-600" />
            )}
          </div>
          <span className="font-bold text-slate-900 text-sm truncate max-w-[150px]">
            {settings.orgNameTh || 'Admin Panel'}
          </span>
        </Link>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-slate-600 cursor-pointer"
        >
          {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed inset-0 z-40 md:relative md:z-0
        w-full md:w-64 bg-white border-r border-slate-200 flex flex-col
        transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-3 border-b border-slate-100">
          <Link 
            to="/admin/system" 
            className="flex flex-col items-center p-3 mb-2 bg-slate-50 rounded-2xl border border-slate-100 hover:bg-slate-100 transition-colors group"
          >
            <div className="w-14 h-14 bg-white rounded-2xl shadow-sm border border-slate-200 flex items-center justify-center mb-2 overflow-hidden p-2 group-hover:scale-105 transition-transform">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              ) : (
                <School className="h-7 w-7 text-emerald-600" />
              )}
            </div>
            <div className="text-center">
              <p className="text-[10px] font-bold text-emerald-700 line-clamp-1">{settings.orgNameTh}</p>
              <p className="text-[9px] text-slate-400 font-medium line-clamp-1">{settings.orgNameEn}</p>
            </div>
          </Link>

          <div className="bg-slate-50 rounded-3xl p-3">
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold overflow-hidden border-2 border-white shadow-sm ring-1 ring-slate-100">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
                ) : (
                  user?.name?.charAt(0) || 'A'
                )}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-slate-900">{user?.name || 'Administrator'}</p>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  {user?.role === 'Admin Central' ? 'ผู้ดูแลระบบส่วนกลาง' : 
                   user?.role === 'Regional Office' ? 'เจ้าหน้าที่เขตพื้นที่' : 'เจ้าหน้าที่โรงเรียน'}
                </p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-100 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`
                  flex items-center justify-between px-4 py-2.5 rounded-xl transition-all duration-200 cursor-pointer
                  ${isActive 
                    ? 'bg-emerald-50 text-emerald-700 shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                `}
              >
                <div className="flex items-center space-x-3">
                  <item.icon className={`h-5 w-5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                {isActive && <ChevronRight className="h-4 w-4" />}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto h-[calc(100vh-57px)] md:h-screen">
        <div className="p-4 md:p-6 max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
