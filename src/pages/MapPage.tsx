import React, { useEffect, useState } from 'react';
import MapWidget from '../components/MapWidget';
import { School, Incident } from '../types';
import { SCHOOL_TYPES, PROVINCES } from '../lib/utils';
import { Search, Filter, Layers, Info, Map as MapIcon, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function MapPage() {
  const [schools, setSchools] = useState<School[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [filteredSchools, setFilteredSchools] = useState<School[]>([]);
  const [selectedType, setSelectedType] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [showMarkers, setShowMarkers] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);

  useEffect(() => {
    const safeJson = async (res: Response) => {
      if (!res.ok) return [];
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return res.json();
      }
      return [];
    };

    fetch('/api/schools')
      .then(safeJson)
      .then(data => {
        if (Array.isArray(data)) {
          setSchools(data);
          setFilteredSchools(data);
        }
      });

    fetch('/api/incidents')
      .then(safeJson)
      .then(data => {
        if (Array.isArray(data)) setIncidents(data);
      });
  }, []);

  useEffect(() => {
    let filtered = schools;
    if (selectedType) {
      filtered = filtered.filter(s => s.type === selectedType);
    }

    if (selectedStatus === 'reported') {
      filtered = filtered.filter(s => incidents.some(i => i.school_id === s.id));
    } else if (selectedStatus === 'pending') {
      filtered = filtered.filter(s => incidents.some(i => i.school_id === s.id && i.status === 'pending'));
    } else if (selectedStatus === 'resolved') {
      filtered = filtered.filter(s => {
        const schoolIncidents = incidents.filter(i => i.school_id === s.id);
        return schoolIncidents.length > 0 && schoolIncidents.every(i => i.status === 'resolved');
      });
    }

    setFilteredSchools(filtered);
  }, [selectedType, selectedStatus, schools, incidents]);

  // Base filtered list for counts (only filtered by type)
  const baseFilteredSchools = selectedType 
    ? schools.filter(s => s.type === selectedType) 
    : schools;

  const schoolsWithIncidents = baseFilteredSchools.filter(s => incidents.some(i => i.school_id === s.id));
  const pendingSchoolsCount = schoolsWithIncidents.filter(s => incidents.some(i => i.school_id === s.id && i.status === 'pending')).length;
  const resolvedSchoolsCount = schoolsWithIncidents.filter(s => {
    const schoolIncidents = incidents.filter(i => i.school_id === s.id);
    return schoolIncidents.length > 0 && schoolIncidents.every(i => i.status === 'resolved');
  }).length;

  return (
    <div className="h-[calc(100vh-80px)] bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div className="flex flex-col md:flex-row h-full bg-white shadow-sm border-x border-slate-200">
          {/* Sidebar */}
          <aside className="w-full md:w-80 bg-white border-b md:border-b-0 md:border-r border-slate-200 overflow-y-auto p-4 md:p-6 space-y-6 md:space-y-8 shrink-0">
            <div className="mb-2">
              <div className="flex items-center gap-3 mb-2">
                <Link to="/" className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors group/back" title="กลับหน้าแรก">
                  <Home className="h-4 w-4 text-slate-600 group-hover/back:text-emerald-600" />
                </Link>
                <div className="p-2 bg-emerald-50 rounded-xl shadow-sm">
                  <MapIcon className="h-6 w-6 text-emerald-600" />
                </div>
                <h1 className="text-xl font-bold text-slate-900">แผนที่ความปลอดภัย</h1>
              </div>
              <p className="text-xs text-slate-500 ml-11">แสดงตำแหน่งสถานศึกษาและจุดเกิดเหตุทั่วประเทศ</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">ตัวกรองประเภท</label>
                <select 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  <option value="">ทุกประเภท</option>
                  {SCHOOL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="space-y-2 hidden md:block">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">เลเยอร์แผนที่</label>
                <div className="space-y-2">
                  <label className="flex items-center space-x-3 p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={showMarkers} 
                      onChange={(e) => setShowMarkers(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded" 
                    />
                    <span className="text-sm font-medium text-slate-700">ตำแหน่งสถานศึกษา</span>
                  </label>
                  <label className="flex items-center space-x-3 p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={showHeatmap}
                      onChange={(e) => setShowHeatmap(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded" 
                    />
                    <span className={`text-sm font-medium transition-colors ${showHeatmap ? 'text-red-600 font-bold' : 'text-slate-700'}`}>แผนที่ความร้อน (Heatmap)</span>
                  </label>
                </div>
              </div>

              {/* Heatmap Legend */}
              {showHeatmap && (
                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                  <h3 className="text-sm font-bold text-red-600 flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                    แผนที่ความร้อน (Heatmap)
                  </h3>
                  <div className="space-y-3">
                    <div className="flex gap-3">
                      <div className="w-4 h-4 rounded-full bg-red-500 shrink-0 mt-0.5 shadow-sm shadow-red-200"></div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <span className="font-bold text-red-700">พื้นที่สีแดง (Hot):</span> หมายถึงบริเวณที่มีการรายงานเหตุการณ์เกิดขึ้น บ่อยครั้ง หรือ หนาแน่นมาก
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-4 h-4 rounded-full bg-orange-400 shrink-0 mt-0.5 shadow-sm shadow-orange-200"></div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <span className="font-bold text-orange-700">พื้นที่สีส้ม/เหลือง:</span> หมายถึงบริเวณที่มีเหตุการณ์เกิดขึ้นปานกลาง
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-4 h-4 rounded-full bg-emerald-400 shrink-0 mt-0.5 shadow-sm shadow-emerald-200"></div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <span className="font-bold text-emerald-700">พื้นที่สีเขียว/ฟ้า (Cold):</span> หมายถึงบริเวณที่มีเหตุการณ์เกิดขึ้นน้อย หรือเจือจาง
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 hidden md:block">
              <div className="flex items-start space-x-3">
                <Info className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-xs text-emerald-800 leading-relaxed">
                  คลิกที่หมุดบนแผนที่เพื่อดูรายละเอียดของสถานศึกษาและประวัติการเกิดเหตุ
                </p>
              </div>
            </div>

            <div className="pt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">สรุปข้อมูลในพื้นที่</h3>
                {selectedStatus && (
                  <button 
                    onClick={() => setSelectedStatus(null)}
                    className="text-[10px] font-bold text-emerald-600 hover:underline"
                  >
                    ล้างตัวกรอง
                  </button>
                )}
              </div>
              <div className="space-y-3">
                <button 
                  onClick={() => setSelectedStatus(selectedStatus === 'reported' ? null : 'reported')}
                  className={`w-full flex justify-between items-center p-3 border rounded-xl transition-all cursor-pointer ${
                    selectedStatus === 'reported' 
                    ? 'bg-slate-900 border-slate-900 text-white shadow-md' 
                    : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span className="text-sm">โรงเรียนที่แจ้งเหตุ</span>
                  <span className={`text-sm font-bold ${selectedStatus === 'reported' ? 'text-white' : 'text-slate-900'}`}>{schoolsWithIncidents.length}</span>
                </button>
                <button 
                  onClick={() => setSelectedStatus(selectedStatus === 'pending' ? null : 'pending')}
                  className={`w-full flex justify-between items-center p-3 border rounded-xl transition-all cursor-pointer ${
                    selectedStatus === 'pending' 
                    ? 'bg-red-600 border-red-600 text-white shadow-md' 
                    : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span className="text-sm">รอดำเนินการ</span>
                  <span className={`text-sm font-bold ${selectedStatus === 'pending' ? 'text-white' : 'text-red-600'}`}>{pendingSchoolsCount}</span>
                </button>
                <button 
                  onClick={() => setSelectedStatus(selectedStatus === 'resolved' ? null : 'resolved')}
                  className={`w-full flex justify-between items-center p-3 border rounded-xl transition-all cursor-pointer ${
                    selectedStatus === 'resolved' 
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                    : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span className="text-sm">แก้ไขแล้ว</span>
                  <span className={`text-sm font-bold ${selectedStatus === 'resolved' ? 'text-white' : 'text-emerald-600'}`}>{resolvedSchoolsCount}</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Map Area */}
          <div className="flex-1 relative min-h-[400px] md:min-h-0">
            <MapWidget 
              schools={filteredSchools} 
              incidents={incidents} 
              showMarkers={showMarkers}
              showHeatmap={showHeatmap}
              className="h-full w-full" 
            />
          </div>
        </div>
      </div>
    </div>
  );
}
