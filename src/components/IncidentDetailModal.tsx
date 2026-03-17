import React from 'react';
import { createPortal } from 'react-dom';
import { X, Calendar, MapPin, AlertCircle, User, FileText, ShieldAlert, ImageOff } from 'lucide-react';
import { Incident } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { cn, STATUS_CONFIG, formatThaiDateTime } from '../lib/utils';

interface IncidentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  incident: Incident | null;
}

export default function IncidentDetailModal({ isOpen, onClose, incident }: IncidentDetailModalProps) {
  if (!incident) return null;

  const statusConfig = STATUS_CONFIG[incident.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200"
          >
            {/* Header */}
            <div className="relative h-32 bg-gradient-to-br from-slate-900 to-slate-800 p-8 flex items-end">
              <button
                onClick={onClose}
                className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md"
              >
                <X className="h-5 w-5" />
              </button>
              
              <div className="flex items-center gap-4">
                <div className={cn(
                  "p-3 rounded-2xl shadow-lg",
                  statusConfig.bg,
                  "bg-opacity-100"
                )}>
                  <ShieldAlert className={cn("h-8 w-8", statusConfig.text.replace('text-', 'text-'))} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white tracking-tight leading-tight">รายละเอียดเหตุการณ์</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn(
                      "text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest border",
                      statusConfig.bg,
                      statusConfig.text,
                      statusConfig.border
                    )}>
                      {statusConfig.label}
                    </span>
                    <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Confidential Report</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Column: Core Info */}
                <div className="space-y-6">
                  <section>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">ประเภทภัย</label>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <h3 className="text-lg font-bold text-slate-800 leading-snug">{incident.category}</h3>
                      {incident.subcategory && (
                        <p className="text-sm text-emerald-600 font-bold mt-1">{incident.subcategory}</p>
                      )}
                    </div>
                  </section>

                  <section>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">สถานที่เกิดเหตุ</label>
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-blue-50 rounded-lg shrink-0">
                        <MapPin className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{incident.school_name}</p>
                        <p className="text-xs text-slate-500 font-medium">{incident.province ? `จังหวัด${incident.province}` : 'ไม่ระบุจังหวัด'}</p>
                      </div>
                    </div>
                  </section>

                  <section>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">วันและเวลาที่เกิดเหตุ</label>
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-purple-50 rounded-lg shrink-0">
                        <Calendar className="h-4 w-4 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{formatThaiDateTime(incident.incident_date)}</p>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Right Column: Details & Privacy */}
                <div className="space-y-6">
                  <section>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">ผู้ประสบเหตุ / ผู้เกี่ยวข้อง</label>
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-rose-50 rounded-lg shrink-0">
                        <User className="h-4 w-4 text-rose-600" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">{incident.involved_person || 'ไม่ระบุ'}</p>
                    </div>
                  </section>

                  <section>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">รายละเอียดเหตุการณ์</label>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 italic text-slate-600 text-sm leading-relaxed">
                      <FileText className="h-4 w-4 text-slate-300 mb-2" />
                      {incident.description || 'ไม่มีรายละเอียดเพิ่มเติม'}
                    </div>
                  </section>

                  {/* Image Privacy Section */}
                  <section>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">ไฟล์ภาพแนบ</label>
                    <div className="p-4 bg-amber-50 rounded-2xl border border-dashed border-amber-200 flex flex-col items-center text-center">
                      <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mb-3 shadow-sm">
                        <ImageOff className="h-6 w-6 text-amber-500" />
                      </div>
                      <h4 className="text-xs font-black text-amber-800 uppercase tracking-wider mb-1">ภาพถูกปิดการมองเห็น</h4>
                      <p className="text-[10px] text-amber-600 font-medium leading-tight">
                        เพื่อรักษาความเป็นส่วนตัวและข้อมูลความลับ <br />
                        ระบบจึงไม่อนุญาตให้แสดงภาพถ่ายในหน้าต่างนี้
                      </p>
                    </div>
                  </section>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={onClose}
                className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
