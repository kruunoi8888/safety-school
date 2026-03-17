import React from 'react';
import { 
  School, 
  AlertTriangle, 
  Users, 
  Settings, 
  Bell,
  ChevronRight,
  LayoutGrid,
  Newspaper,
  FileText,
  BarChart
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useSettings } from '../../contexts/SettingsContext';
import { User as UserIcon } from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useSettings();

  const menuItems = [
    { 
      path: '/admin/schools', 
      icon: School, 
      label: 'จัดการสถานศึกษา', 
      desc: 'เพิ่มและแก้ไขข้อมูลสถานศึกษา',
      color: 'bg-blue-600',
      roles: ['Admin Central', 'Regional Office', 'School Staff']
    },
    { 
      path: '/admin/incidents', 
      icon: AlertTriangle, 
      label: 'จัดการเหตุการณ์', 
      desc: 'รายงานเหตุและสถานะการแก้ไข',
      color: 'bg-rose-600',
      roles: ['Admin Central', 'Regional Office', 'School Staff']
    },
    { 
      path: '/admin/news', 
      icon: Newspaper, 
      label: 'จัดการข่าวประชาสัมพันธ์', 
      desc: 'เพิ่มและแก้ไขข่าวสารประชาสัมพันธ์',
      color: 'bg-emerald-600',
      roles: ['Admin Central', 'Regional Office']
    },
    { 
      path: '/admin/documents', 
      icon: FileText, 
      label: 'จัดการเอกสาร', 
      desc: 'จัดการไฟล์เอกสารดาวน์โหลด',
      color: 'bg-teal-600',
      roles: ['Admin Central', 'Regional Office']
    },
    { 
      path: '/admin/reports', 
      icon: BarChart, 
      label: 'จัดการรายงาน', 
      desc: 'สร้างและดาวน์โหลดรายงาน PDF',
      color: 'bg-green-600',
      roles: ['Admin Central', 'Regional Office']
    },
    { 
      path: '/admin/users', 
      icon: Users, 
      label: 'จัดการผู้ใช้งาน', 
      desc: 'สิทธิ์การเข้าถึงและบัญชีผู้ใช้',
      color: 'bg-violet-600',
      roles: ['Admin Central']
    },
    { 
      path: '/admin/system', 
      icon: Settings, 
      label: 'ตั้งค่าระบบ', 
      desc: 'จัดการข้อมูลองค์กรและโลโก้',
      color: 'bg-slate-700',
      roles: ['Admin Central']
    },
    { 
      path: '/admin/settings', 
      icon: Bell, 
      label: 'ตั้งค่าการแจ้งเตือน', 
      desc: 'ตั้งค่าการแจ้งเตือนและการแสดงผล',
      color: 'bg-orange-600',
      roles: ['Admin Central']
    },
  ];

  const filteredMenuItems = menuItems.filter(item => 
    !item.roles || (user && item.roles.includes(user.role))
  );

  return (
    <div className="space-y-4">
      {/* Welcome Section */}
      <div className="bg-white rounded-3xl p-4 md:p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-4">
        <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-2xl overflow-hidden shadow-inner border-4 border-white ring-1 ring-slate-100">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
          ) : (
            user?.name?.charAt(0) || <UserIcon className="w-10 h-10" />
          )}
        </div>
        <div className="text-center md:text-left">
          <h1 className="text-2xl font-bold text-slate-900">ยินดีต้อนรับ, {user?.name || 'ผู้ดูแลระบบ'}</h1>
          <p className="text-slate-500">
            {user?.role === 'Admin Central' ? 'ผู้ดูแลระบบส่วนกลาง' : 
             user?.role === 'Regional Office' ? 'เจ้าหน้าที่เขตพื้นที่' : 'เจ้าหน้าที่โรงเรียน'}
          </p>
        </div>
        <div className="ml-auto hidden md:flex items-center space-x-2 bg-slate-50 px-4 py-2 rounded-full border border-slate-200">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">System Online</span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center space-x-2 text-emerald-700">
          <LayoutGrid className="h-5 w-5" />
          <h2 className="font-bold uppercase tracking-wider text-sm">เมนูจัดการระบบ</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {filteredMenuItems.map((item, index) => (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link
                to={item.path}
                className="group bg-white p-4 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 flex flex-col items-center text-center h-full cursor-pointer"
              >
                <div className={`${item.color} p-3 rounded-2xl text-white shadow-lg group-hover:scale-110 transition-transform duration-300 mb-2`}>
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-slate-900 mb-1">{item.label}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
