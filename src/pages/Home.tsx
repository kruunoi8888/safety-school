import React, { useEffect, useState } from 'react';
import { Shield, School as SchoolIcon, AlertTriangle, CheckCircle, Clock, Map as MapIcon, ChevronRight, Users, Activity, HeartHandshake, Calendar, FileText, Download, Newspaper, Image as ImageIcon, Eye } from 'lucide-react';
import DashboardCard from '../components/DashboardCard';
import PremiumDashboardCard from '../components/PremiumDashboardCard';
import ChartWidget from '../components/ChartWidget';
import MapWidget from '../components/MapWidget';
import { School, Incident, News as NewsType, Document as DocumentType } from '../types';
import { motion } from 'motion/react';
import { useNavigate, Link } from 'react-router-dom';
import { cn, STATUS_CONFIG, formatThaiDate, formatThaiDateTime } from '../lib/utils';
import { useSettings } from '../contexts/SettingsContext';
import { downloadFile } from '../utils/download';
import QuickReportModal from '../components/QuickReportModal';
import IncidentDetailModal from '../components/IncidentDetailModal';
import CategoryReportModal from '../components/CategoryReportModal';

export default function Home() {
  const { settings, user } = useSettings();
  const navigate = useNavigate();
  const [schools, setSchools] = useState<School[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [news, setNews] = useState<NewsType[]>([]);
  const [docs, setDocs] = useState<DocumentType[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isQuickReportOpen, setIsQuickReportOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [schoolsRes, incidentsRes, statsRes, newsRes, docsRes] = await Promise.all([
          fetch('/api/schools'),
          fetch('/api/incidents'),
          fetch('/api/stats'),
          fetch('/api/news'),
          fetch('/api/documents')
        ]);
        
        const safeJson = async (res: Response) => {
          if (!res.ok) return null;
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            return res.json();
          }
          return null;
        };

        const [schoolsData, incidentsData, statsData, newsData, docsData] = await Promise.all([
          safeJson(schoolsRes),
          safeJson(incidentsRes),
          safeJson(statsRes),
          safeJson(newsRes),
          safeJson(docsRes)
        ]);
        
        if (Array.isArray(schoolsData)) setSchools(schoolsData);
        if (Array.isArray(incidentsData)) setIncidents(incidentsData);
        if (statsData && statsData.success !== false) setStats(statsData);
        if (Array.isArray(newsData)) {
          const parsedNews = newsData.map((item: any) => {
            let gallery = item.gallery;
            if (typeof gallery === 'string') {
              try {
                gallery = JSON.parse(gallery);
              } catch (e) {
                // Try parsing Postgres array format if it leaked through
                if (gallery.startsWith('{') && gallery.endsWith('}')) {
                  gallery = gallery.slice(1, -1).split(',').map((s: string) => s.trim().replace(/^"|"$/g, ''));
                } else {
                  gallery = [];
                }
              }
            }
            return { ...item, gallery: Array.isArray(gallery) ? gallery : [] };
          });
          setNews(parsedNews);
        }
        if (Array.isArray(docsData)) setDocs(docsData);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };

    fetchData();
  }, []);

  const categoryChartData = {
    labels: [
      'ความรุนแรง (Violence)',
      'อุบัติเหตุ (Accident)',
      'ละเมิดสิทธิ์ (Right)',
      'สุขภาวะ (Unhealthiness)'
    ],
    datasets: [{
      label: 'จำนวนเหตุการณ์',
      data: [
        'ภัยที่เกิดจากการใช้ความรุนแรงของมนุษย์ (Violence)',
        'ภัยที่เกิดจากอุบัติเหตุ (Accident)',
        'ภัยที่เกิดจากการถูกละเมิดสิทธิ์ (Right)',
        'ภัยที่เกิดจากผลกระทบทางสุขภาวะทางกายและจิตใจ (Unhealthiness)'
      ].map(cat => {
        const stat = stats?.categoryStats?.find((s: any) => s.category === cat);
        return stat ? stat.count : 0;
      }),
      backgroundColor: [
        'rgba(244, 63, 94, 0.7)', // Rose
        'rgba(59, 130, 246, 0.7)', // Blue
        'rgba(245, 158, 11, 0.7)', // Amber
        'rgba(16, 185, 129, 0.7)', // Emerald
      ],
      borderColor: [
        'rgb(244, 63, 94)',
        'rgb(59, 130, 246)',
        'rgb(245, 158, 11)',
        'rgb(16, 185, 129)',
      ],
      borderWidth: 2,
      borderRadius: 8,
    }]
  };

  const victimChartData = {
    labels: ['นักเรียน', 'ครู/บุคลากร', 'สถานศึกษา'],
    datasets: [{
      label: 'จำนวนผู้ประสบเหตุ',
      data: [
        stats?.victimStats?.find((s: any) => s.type === 'นักเรียน')?.count || 0,
        stats?.victimStats?.find((s: any) => s.type === 'ครูและบุคลากร')?.count || 0,
        stats?.victimStats?.find((s: any) => s.type === 'สถานศึกษา')?.count || 0
      ],
      backgroundColor: [
        'rgba(59, 130, 246, 0.7)', // Blue
        'rgba(16, 185, 129, 0.7)', // Emerald
        'rgba(245, 158, 11, 0.7)', // Amber
      ],
      borderColor: [
        'rgb(59, 130, 246)',
        'rgb(16, 185, 129)',
        'rgb(245, 158, 11)',
      ],
      borderWidth: 2,
      borderRadius: 8,
    }]
  };

  const getSchoolTypeCount = (type: string) => {
    const stat = stats?.typeStats?.find((s: any) => s.type === type);
    return stat ? stat.count : 0;
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Section */}
      <section className="relative bg-slate-900 text-white py-16 overflow-hidden">
        <div className="absolute inset-0">
          <img 
            src={settings.bannerUrl || "https://picsum.photos/seed/school-bg/1920/1080?blur=5"} 
            alt="Background" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div 
            className="absolute inset-0" 
            style={{ backgroundColor: settings.bannerOverlayColor }}
          />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl text-center md:text-left mx-auto md:mx-0"
          >
            <h1 
              className="text-3xl md:text-5xl font-extrabold mb-6 leading-tight"
              style={{ color: settings.bannerTitleColor }}
            >
              {settings.bannerTitle}
            </h1>
            <p 
              className="text-xl mb-8 font-light opacity-90"
              style={{ color: settings.bannerSubtitleColor }}
            >
              {settings.bannerSubtitle}
            </p>
            <div className="flex flex-wrap gap-4 justify-center md:justify-start">
              <button 
                onClick={() => {
                  if (user?.role === 'School Staff' && user?.school_id) {
                    navigate(`/report-incident?school_id=${user.school_id}`);
                  } else {
                    setIsQuickReportOpen(true);
                  }
                }}
                className="relative bg-red-600 hover:bg-red-700 text-white px-8 py-4 rounded-xl font-bold transition-all shadow-lg shadow-red-900/20 flex items-center gap-2 overflow-visible cursor-pointer"
              >
                <AlertTriangle className="h-6 w-6" />
                แจ้งเหตุ (เมนูด่วน)
                {/* Pulsing Indicator */}
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-white shadow-sm"></span>
                </span>
              </button>
              <Link to="/map" className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/20 px-8 py-4 rounded-xl font-bold transition-all">
                ดูแผนที่เหตุการณ์
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-20">
        {/* School Type Stats */}
        <div className="mb-12 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm dashboard-container">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-slate-800 text-xl font-black flex items-center gap-3">
              <div className="p-2 bg-emerald-50 rounded-lg backdrop-blur-sm">
                <SchoolIcon className="h-6 w-6 text-emerald-600" />
              </div>
              ข้อมูลสถานศึกษาจำแนกตามสังกัด
            </h2>
            <div className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent ml-6 hidden md:block" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <PremiumDashboardCard 
              title="จำนวนโรงเรียน" 
              value={schools.length} 
              icon={SchoolIcon} 
              color="bg-indigo-600 border-indigo-700" 
            />
            <PremiumDashboardCard 
              title="โรงเรียนเฉพาะความพิการ" 
              value={getSchoolTypeCount('โรงเรียนเฉพาะความพิการ')} 
              icon={Users} 
              color="bg-emerald-600 border-emerald-700" 
            />
            <PremiumDashboardCard 
              title="ศูนย์การศึกษาพิเศษ" 
              value={getSchoolTypeCount('ศูนย์การศึกษาพิเศษ')} 
              icon={Activity} 
              color="bg-amber-500 border-amber-600" 
            />
            <PremiumDashboardCard 
              title="โรงเรียนการศึกษาสงเคราะห์" 
              value={getSchoolTypeCount('โรงเรียนการศึกษาสงเคราะห์')} 
              icon={HeartHandshake} 
              color="bg-teal-600 border-teal-700" 
            />
          </div>
        </div>

        {/* News Section */}
        <div className="mb-12 bg-white p-6 md:p-8 rounded-3xl border-2 border-slate-300 shadow-sm news-section">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-1.5 h-12 bg-emerald-600 rounded-full hidden sm:block" />
              <div>
                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 rounded-xl">
                    <Newspaper className="h-6 w-6 text-emerald-600" />
                  </div>
                  ข่าวประชาสัมพันธ์
                </h2>
                <p className="text-slate-500 text-sm mt-1">ติดตามข่าวสารและกิจกรรมต่างๆ ของ{settings.orgNameTh}</p>
              </div>
            </div>
            <Link to="/news" className="hidden sm:flex items-center gap-1 text-emerald-600 font-bold hover:gap-2 transition-all whitespace-nowrap">
              ดูข่าวทั้งหมด <ChevronRight className="h-5 w-5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {news.slice(0, 3).map((item, idx) => (
              <motion.div 
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="bg-slate-50 rounded-2xl border border-slate-100 shadow-sm overflow-hidden group hover:shadow-md transition-all flex flex-col"
              >
                <div className="px-6 py-3 bg-white border-b border-slate-50 flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-emerald-600 text-[10px] font-bold">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{formatThaiDateTime(item.date)}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    {item.gallery && item.gallery.length > 0 && (
                      <div className="flex items-center space-x-1 text-slate-400 text-[9px] font-bold">
                        <ImageIcon className="h-3 w-3" />
                        <span>{item.gallery.length}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-1 text-slate-400 text-[9px] font-bold">
                      <Eye className="h-3 w-3" />
                      <span>{item.views || 0}</span>
                    </div>
                  </div>
                </div>
                <Link to={`/news/${item.id}`} className="h-48 overflow-hidden block">
                  <img 
                    src={item.image} 
                    alt={item.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </Link>
                <div className="p-6">
                  <h3 className="text-lg font-bold text-slate-800 mb-3 group-hover:text-emerald-600 transition-colors">
                    {item.title}
                  </h3>
                  <Link to={`/news/${item.id}`} className="flex items-center space-x-1 text-sm font-bold text-slate-900 group-hover:translate-x-1 transition-transform">
                    <span>อ่านเพิ่มเติม</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mb-12 bg-white p-6 md:p-8 rounded-3xl border-2 border-slate-300 shadow-sm">
          <h2 className="text-slate-800 text-xl font-black mb-6 flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-xl">
              <Activity className="h-6 w-6 text-emerald-600" />
            </div>
            สรุปสถานะเหตุการณ์ความปลอดภัย
          </h2>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link 
              to="/admin?tab=incidents"
              className="bg-slate-50 p-6 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center hover:border-emerald-500 hover:ring-1 hover:ring-emerald-500 transition-all group"
            >
              <div>
                <p className="text-sm text-slate-500 font-medium mb-1 group-hover:text-emerald-600 transition-colors">สถานศึกษาที่แจ้งเหตุ</p>
                <h3 className="text-3xl font-black text-slate-800">{new Set(incidents.map(i => i.school_id)).size}</h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
                <SchoolIcon className="h-6 w-6" />
              </div>
            </Link>

            <Link 
              to="/admin?tab=incidents&status=pending"
              className="bg-slate-50 p-6 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center hover:border-amber-500 hover:ring-1 hover:ring-amber-500 transition-all group"
            >
              <div>
                <p className="text-sm text-slate-500 font-medium mb-1 group-hover:text-amber-600 transition-colors">เหตุการณ์รอดำเนินการ</p>
                <h3 className="text-3xl font-black text-slate-800">{incidents.filter(i => i.status === 'pending').length}</h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-sm">
                <Clock className="h-6 w-6" />
              </div>
            </Link>
            
            <Link 
              to="/admin?tab=incidents&status=resolved"
              className="bg-slate-50 p-6 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center hover:border-emerald-600 hover:ring-1 hover:ring-emerald-600 transition-all group"
            >
              <div>
                <p className="text-sm text-slate-500 font-medium mb-1 group-hover:text-emerald-600 transition-colors">เหตุการณ์ที่แก้ไขแล้ว</p>
                <h3 className="text-3xl font-black text-slate-800">{incidents.filter(i => i.status === 'resolved').length}</h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
                <CheckCircle className="h-6 w-6" />
              </div>
            </Link>

            <Link 
              to="/admin?tab=incidents"
              className="bg-slate-50 p-6 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center hover:border-red-600 hover:ring-1 hover:ring-red-600 transition-all group"
            >
              <div>
                <p className="text-sm text-slate-500 font-medium mb-1 group-hover:text-red-600 transition-colors">เหตุการณ์ทั้งหมด</p>
                <h3 className="text-3xl font-black text-slate-800">{incidents.length}</h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-red-600 flex items-center justify-center text-white shadow-sm">
                <AlertTriangle className="h-6 w-6" />
              </div>
            </Link>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <ChartWidget 
            title="สถิติภัยรายประเภท" 
            type="doughnut" 
            data={categoryChartData}
            centerText={incidents.length.toString()}
            options={{
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: {
                    boxWidth: 12,
                    padding: 15,
                    font: { size: 12 }
                  }
                }
              },
              cutout: '70%'
            }}
          />
          <ChartWidget 
            title="สถิติแยกตามกลุ่มผู้ประสบเหตุ" 
            type="doughnut" 
            data={victimChartData}
            centerText={incidents.length.toString()}
            options={{
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: {
                    boxWidth: 12,
                    padding: 15,
                    font: { size: 12 }
                  }
                }
              },
              cutout: '70%'
            }}
          />
        </div>

        {/* Map & Incidents Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          <div className="lg:col-span-2 bg-white p-6 md:p-8 rounded-3xl border-2 border-slate-300 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <MapIcon className="h-6 w-6 text-emerald-600" />
                </div>
                แผนที่สถานศึกษาและเหตุการณ์
              </h3>
              <Link to="/map" className="text-emerald-600 text-sm font-bold flex items-center hover:underline whitespace-nowrap">
                ดูเต็มจอ <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <MapWidget 
              schools={schools} 
              incidents={incidents} 
              className="h-[400px] rounded-2xl overflow-hidden shadow-inner border border-slate-100" 
            />
          </div>

          <div className="lg:col-span-1 bg-white p-6 md:p-8 rounded-3xl border-2 border-slate-300 shadow-sm flex flex-col">
            <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-3">
              <div className="p-2 bg-amber-50 rounded-xl">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              เหตุการณ์ล่าสุด
            </h3>
            <div className="space-y-2 flex-1 overflow-hidden">
              {incidents.slice(0, 4).map((incident, idx) => (
                <motion.div 
                  key={incident.id}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  onClick={() => {
                    setSelectedIncident(incident);
                    setIsDetailModalOpen(true);
                  }}
                  className="flex items-start space-x-3 p-2 rounded-xl hover:bg-slate-50 transition-colors group border border-transparent hover:border-slate-100 cursor-pointer"
                >
                  <div className={cn(
                    "w-1 h-10 rounded-full mt-1 shrink-0",
                    (STATUS_CONFIG[incident.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending).dot
                  )} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 text-[9px] font-bold text-slate-400 mb-0.5">
                      <Calendar className="h-2.5 w-2.5" />
                      <span>{formatThaiDateTime(incident.incident_date)}</span>
                    </div>
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="text-sm font-bold text-slate-800 group-hover:text-emerald-700 transition-colors leading-tight line-clamp-1">
                        {incident.category}
                        {incident.subcategory && <span className="text-slate-400 font-medium ml-1">({incident.subcategory})</span>}
                      </h4>
                    </div>
                    <div className="flex flex-col">
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {incident.school_name} {incident.province && <span className="text-emerald-600 ml-1">({incident.province})</span>}
                      </p>
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      {(() => {
                        const config = STATUS_CONFIG[incident.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
                        return (
                          <span className={cn(
                            "text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider whitespace-nowrap",
                            config.bg,
                            config.text
                          )}>
                            {config.label}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            <button 
              onClick={() => setIsCategoryModalOpen(true)}
              className="mt-4 w-full block text-center py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all shadow-sm cursor-pointer"
            >
              ดูรายงานทั้งหมด
            </button>
          </div>
        </div>

        {/* Documents Section */}
        <div className="mb-12 bg-white p-6 md:p-8 rounded-3xl border-2 border-slate-300 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-1.5 h-12 bg-emerald-600 rounded-full hidden sm:block" />
              <div>
                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 rounded-xl">
                    <FileText className="h-6 w-6 text-emerald-600" />
                  </div>
                  คลังเอกสารความปลอดภัย
                </h2>
                <p className="text-slate-500 text-sm mt-1">ดาวน์โหลดเอกสาร คู่มือ และแบบฟอร์มต่างๆ ที่เกี่ยวข้องเพื่อการปฏิบัติงานที่ถูกต้อง</p>
              </div>
            </div>
            <Link to="/documents" className="hidden sm:flex items-center gap-1 text-emerald-600 font-bold hover:gap-2 transition-all whitespace-nowrap">
              ดูทั้งหมด <ChevronRight className="h-5 w-5" />
            </Link>
          </div>
          
          <div className="space-y-4">
            {docs.slice(0, 5).map((doc, idx) => (
              <motion.div 
                key={doc.id}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="group bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-xl hover:shadow-emerald-900/5 transition-all duration-300 flex items-center gap-4 sm:gap-6"
              >
                {/* Document Icon/Preview */}
                <div className="relative w-12 h-16 sm:w-16 sm:h-20 bg-slate-100 rounded-xl overflow-hidden flex-shrink-0 border border-slate-200 shadow-sm">
                  {doc.image_url ? (
                    <img 
                      src={doc.image_url} 
                      alt={doc.title} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-500 to-teal-600 p-1">
                      <FileText className="h-6 w-6 text-white/20" />
                    </div>
                  )}
                </div>

                {/* Content Area */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 text-[10px] font-bold text-emerald-600 mb-1">
                    <Calendar className="h-3 w-3" />
                    <span>{formatThaiDateTime(doc.date)}</span>
                  </div>
                  
                  <h3 className="text-base font-bold text-slate-800 group-hover:text-emerald-600 transition-colors leading-snug">
                    {doc.title}
                  </h3>
                </div>

                {/* Actions Area */}
                <div className="flex items-center gap-2">
                  <a 
                    href={doc.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl transition-all border border-slate-100"
                    title="เปิดดู"
                  >
                    <Eye className="h-4 w-4" />
                  </a>
                  <button 
                    onClick={() => downloadFile(doc.file_url, doc.title)}
                    className="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all shadow-sm shadow-emerald-600/20"
                    title="ดาวน์โหลด"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-8 sm:hidden">
            <Link to="/documents" className="flex items-center justify-center gap-2 text-emerald-600 font-bold p-4 bg-emerald-50 rounded-2xl">
              ดูเอกสารทั้งหมด <ChevronRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>

      <QuickReportModal 
        isOpen={isQuickReportOpen} 
        onClose={() => setIsQuickReportOpen(false)} 
      />

      <IncidentDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        incident={selectedIncident}
      />

      <CategoryReportModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        incidents={incidents}
        onSelectIncident={(incident) => {
          setSelectedIncident(incident);
          setIsDetailModalOpen(true);
        }}
      />
    </div>
  );
}
