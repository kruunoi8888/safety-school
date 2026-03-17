import React, { useState, useEffect } from 'react';
import { Search, Filter, Download, AlertCircle, Users, Activity, HeartHandshake, School as SchoolIcon, ChevronLeft, ChevronRight, Home, Phone, Mail } from 'lucide-react';
import { School } from '../types';
import { SCHOOL_TYPES, PROVINCES, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { Link, useSearchParams } from 'react-router-dom';
import PremiumDashboardCard from '../components/PremiumDashboardCard';
import { useSettings } from '../contexts/SettingsContext';

export default function Schools() {
  const { settings, user } = useSettings();
  const [searchParams] = useSearchParams();
  const [schools, setSchools] = useState<School[]>([]);
  const [filteredSchools, setFilteredSchools] = useState<School[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || '');
  const [selectedProvince, setSelectedProvince] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);

  useEffect(() => {
    fetch('/api/schools')
      .then(res => {
        if (!res.ok) return [];
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          return res.json();
        }
        return [];
      })
      .then(data => {
        if (Array.isArray(data)) {
          let finalData = data;
          if (user?.role === 'School Staff' && user?.school_id) {
            finalData = data.filter(s => String(s.id) === String(user.school_id));
          }
          setSchools(finalData);
          setFilteredSchools(finalData);
        }
      });
  }, [user]);

  useEffect(() => {
    let result = schools;
    if (searchTerm) {
      result = result.filter(s => s.school_name.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (selectedType) {
      result = result.filter(s => s.type === selectedType);
    }
    if (selectedProvince) {
      result = result.filter(s => s.province === selectedProvince);
    }
    setFilteredSchools(result);
    setCurrentPage(1); // Reset to first page on filter change
  }, [searchTerm, selectedType, selectedProvince, schools]);

  const totalPages = pageSize === 'all' ? 1 : Math.ceil(filteredSchools.length / pageSize);
  const paginatedSchools = pageSize === 'all' 
    ? filteredSchools 
    : filteredSchools.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-12">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors group/back" title="กลับหน้าแรก">
              <Home className="h-5 w-5 text-slate-600 group-hover/back:text-emerald-600" />
            </Link>
            <h1 className="text-3xl font-black text-slate-900 flex items-center gap-4">
              <div className="p-3 bg-emerald-50 rounded-2xl shadow-sm">
                <SchoolIcon className="h-8 w-8 text-emerald-600" />
              </div>
              {user?.role === 'School Staff' ? 'ข้อมูลสถานศึกษาของท่าน' : 'รายชื่อสถานศึกษา'}
            </h1>
          </div>
          <div className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent ml-8 hidden md:block" />
        </div>
        <p className="text-slate-500 font-medium ml-16">
          {user?.role === 'School Staff' 
            ? 'จัดการและดูรายละเอียดข้อมูลสถานศึกษาที่ท่านดูแล' 
            : `ข้อมูลสถานศึกษาในสังกัด${settings.orgNameTh}ทั่วประเทศ`}
        </p>
      </div>

      {/* Summary Cards */}
      {user?.role !== 'School Staff' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <PremiumDashboardCard
            title="โรงเรียนรวม"
            value={schools.length}
            icon={SchoolIcon}
            color="bg-indigo-600 border-indigo-700"
            onClick={() => setSelectedType('')}
            isActive={selectedType === ''}
          />
          <PremiumDashboardCard
            title="โรงเรียนเฉพาะความพิการ"
            value={schools.filter(s => s.type === 'โรงเรียนเฉพาะความพิการ').length}
            icon={Users}
            color="bg-emerald-600 border-emerald-700"
            onClick={() => setSelectedType('โรงเรียนเฉพาะความพิการ')}
            isActive={selectedType === 'โรงเรียนเฉพาะความพิการ'}
          />
          <PremiumDashboardCard
            title="ศูนย์การศึกษาพิเศษ"
            value={schools.filter(s => s.type === 'ศูนย์การศึกษาพิเศษ').length}
            icon={Activity}
            color="bg-amber-500 border-amber-600"
            onClick={() => setSelectedType('ศูนย์การศึกษาพิเศษ')}
            isActive={selectedType === 'ศูนย์การศึกษาพิเศษ'}
          />
          <PremiumDashboardCard
            title="โรงเรียนการศึกษาสงเคราะห์"
            value={schools.filter(s => s.type === 'โรงเรียนการศึกษาสงเคราะห์').length}
            icon={HeartHandshake}
            color="bg-teal-600 border-teal-700"
            onClick={() => setSelectedType('โรงเรียนการศึกษาสงเคราะห์')}
            isActive={selectedType === 'โรงเรียนการศึกษาสงเคราะห์'}
          />
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหาชื่อโรงเรียน..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all appearance-none bg-white"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="">ทุกประเภท</option>
            {SCHOOL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all appearance-none bg-white"
            value={selectedProvince}
            onChange={(e) => setSelectedProvince(e.target.value)}
          >
            <option value="">ทุกจังหวัด</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-sm font-bold text-slate-600 text-center">ลำดับ</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600 text-center">ชื่อโรงเรียน</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600 text-center w-32">จังหวัด</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600 text-center">ประเภท</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600 text-center min-w-[250px]">ติดต่อ</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600 text-center">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedSchools.map((school, index) => (
                <motion.tr 
                  key={school.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="px-6 py-4 text-sm text-slate-500 text-center">
                    {pageSize === 'all' ? index + 1 : (currentPage - 1) * pageSize + index + 1}
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-800">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center overflow-hidden border border-slate-100 flex-shrink-0">
                        {school.logo_url ? (
                          <img src={school.logo_url} alt={school.school_name} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                        ) : (
                          <SchoolIcon className="h-5 w-5 text-slate-300" />
                        )}
                      </div>
                      <div className="flex flex-col min-w-[200px] max-w-[400px]">
                        <span className="whitespace-normal leading-relaxed">{school.school_name}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 text-center whitespace-nowrap w-32">{school.province}</td>
                  <td className="px-6 py-4 text-sm text-center">
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold whitespace-nowrap">
                      {school.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500 min-w-[250px]">
                    <div className="flex flex-col items-start justify-center space-y-2 w-fit mx-auto">
                      <div className="flex items-center space-x-2 text-slate-400">
                        <Phone className="h-4 w-4 shrink-0" />
                        <span className="text-slate-500 whitespace-nowrap">{school.phone || '-'}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-slate-400">
                        <Mail className="h-4 w-4 shrink-0" />
                        <span className="text-slate-500 break-all">{school.email || '-'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <Link 
                      to={`/report-incident?school_id=${school.id}`}
                      className="inline-flex items-center space-x-2 text-red-600 hover:text-red-700 font-bold text-sm group/btn whitespace-nowrap"
                    >
                      <AlertCircle className="h-5 w-5 shrink-0" />
                      <span>แจ้งเหตุ</span>
                    </Link>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredSchools.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-slate-400">ไม่พบข้อมูลสถานศึกษาที่ค้นหา</p>
          </div>
        )}

        {filteredSchools.length > 0 && (
          <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/50">
            <div className="flex items-center space-x-2 text-sm text-slate-600">
              <span>แสดง</span>
              <select 
                value={pageSize}
                onChange={(e) => {
                  setPageSize(e.target.value === 'all' ? 'all' : Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value="all">ทั้งหมด</option>
              </select>
              <span>รายการ จากทั้งหมด {filteredSchools.length} รายการ</span>
            </div>
            
            {pageSize !== 'all' && totalPages > 0 && (
              <div className="flex items-center space-x-1">
                <button 
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  ก่อนหน้า
                </button>
                <div className="flex items-center px-2 space-x-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                    if (
                      page === 1 || 
                      page === totalPages || 
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={cn(
                            "w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium transition-colors",
                            currentPage === page 
                              ? "bg-emerald-600 text-white shadow-lg shadow-emerald-200" 
                              : "text-slate-600 hover:bg-slate-100"
                          )}
                        >
                          {page}
                        </button>
                      );
                    } else if (
                      page === currentPage - 2 || 
                      page === currentPage + 2
                    ) {
                      return <span key={page} className="text-slate-400">...</span>;
                    }
                    return null;
                  })}
                </div>
                <button 
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  ถัดไป
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
