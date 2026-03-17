import React, { useEffect, useState, useRef } from 'react';
import { TrendingUp, CheckCircle2, Clock, BarChart3, Home } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import ChartWidget from '../components/ChartWidget';
import EventCalendar from '../components/EventCalendar';

export default function Reports() {
  const [stats, setStats] = useState<any>(null);
  const [incidents, setIncidents] = useState<any[]>([]);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch Stats
    fetch('/api/stats')
      .then(res => {
        if (!res.ok) return null;
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          return res.json();
        }
        return null;
      })
      .then(data => {
        if (data && data.success !== false) setStats(data);
      });

    // Fetch Incidents for Calendar
    fetch('/api/incidents')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setIncidents(data);
      })
      .catch(err => console.error('Error fetching incidents:', err));
  }, []);

  const monthlyChartData = {
    labels: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'],
    datasets: [{
      label: 'จำนวนเหตุการณ์',
      data: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'].map(m => {
        const stat = stats?.monthlyStats?.find((s: any) => s.month === m);
        return stat ? stat.count : 0;
      }),
      borderColor: '#10b981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      fill: true,
      tension: 0.4
    }]
  };

  const provinceStats = stats?.provinceStats || [
    { province: 'กรุงเทพมหานคร', count: 0, percent: 0 },
    { province: 'เชียงใหม่', count: 0, percent: 0 },
    { province: 'นครราชสีมา', count: 0, percent: 0 },
    { province: 'ขอนแก่น', count: 0, percent: 0 },
    { province: 'สงขลา', count: 0, percent: 0 },
  ];

  const maxProvinceCount = Math.max(...provinceStats.map((p: any) => p.count), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
        <div className="flex items-center gap-4">
          <Link to="/" className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors group/back" title="กลับหน้าแรก">
            <Home className="h-5 w-5 text-slate-600 group-hover/back:text-emerald-600" />
          </Link>
          <div>
            <h1 className="text-3xl font-black text-slate-900 mb-2 tracking-tight flex items-center gap-4">
              <div className="p-3 bg-emerald-50 rounded-2xl shadow-sm">
                <BarChart3 className="h-8 w-8 text-emerald-600" />
              </div>
              สถิติเหตุการณ์
            </h1>
            <p className="text-slate-500 font-medium ml-16">สรุปข้อมูลความปลอดภัยและสถิติเหตุการณ์</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Row 1: Trend and Summary */}
        <div className="lg:col-span-2">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm h-full">
            <ChartWidget 
              title="แนวโน้มการเกิดเหตุรายเดือน" 
              type="line" 
              data={monthlyChartData} 
            />
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm h-full relative overflow-hidden group">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-12">
                <div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-1">สรุปภาพรวม</h3>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Live Updates</span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-slate-400" />
                </div>
              </div>

              <div className="space-y-8">
                <div className="relative group/item">
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center space-x-5">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shadow-inner">
                        <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">แก้ไขแล้วเสร็จ</p>
                        <p className="text-sm text-slate-400 font-medium leading-tight">ดำเนินการเรียบร้อย</p>
                      </div>
                    </div>
                    <span className="text-5xl font-black text-slate-900 tracking-tighter">{stats?.resolvedCount || 0}</span>
                  </div>
                </div>

                <div className="h-px bg-slate-100"></div>

                <div className="relative group/item">
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center space-x-5">
                      <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center shadow-inner">
                        <Clock className="h-7 w-7 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">รอดำเนินการ</p>
                        <p className="text-sm text-slate-400 font-medium leading-tight">กำลังรอเจ้าหน้าที่</p>
                      </div>
                    </div>
                    <span className="text-5xl font-black text-slate-900 tracking-tighter">{stats?.pendingCount || 0}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Provinces and Problem Solving */}
        <div className="lg:col-span-2">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm h-full">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
              <TrendingUp className="h-5 w-5 mr-2 text-emerald-600" />
              สรุปข้อมูลรายจังหวัด (Top 5)
            </h3>
            <div className="space-y-6">
              {provinceStats.map((item: any, idx: number) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-bold text-slate-700">{item.province}</span>
                    <span className="font-black text-emerald-600">{item.count} ครั้ง</span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(item.count / maxProvinceCount) * 100}%` }}
                      transition={{ duration: 1, delay: idx * 0.1 }}
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-center h-full">
            <h3 className="text-lg font-bold text-slate-800 mb-6 text-center">สถิติการแก้ไขปัญหา</h3>
            <div className="text-center space-y-4">
              <div className="relative inline-flex items-center justify-center w-32 h-32">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="58"
                    stroke="currentColor"
                    strokeWidth="12"
                    fill="transparent"
                    className="text-slate-100"
                  />
                  <motion.circle
                    cx="64"
                    cy="64"
                    r="58"
                    stroke="currentColor"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={364.4}
                    initial={{ strokeDashoffset: 364.4 }}
                    animate={{ strokeDashoffset: 364.4 * (1 - (stats?.successRate || 0) / 100) }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="text-emerald-500"
                  />
                </svg>
                <span className="absolute text-3xl font-black text-slate-900">{stats?.successRate || 0}%</span>
              </div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">อัตราการแก้ไขปัญหาสำเร็จ</p>
              <p className="text-[10px] text-slate-400 italic">ภายใน 24 ชั่วโมง</p>
            </div>
          </div>
        </div>
      </div>

      {/* Event Calendar Section */}
      <div className="mt-12">
        <EventCalendar incidents={incidents} />
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}</style>
    </div>
  );
}
