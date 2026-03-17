import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Users, Activity, HeartHandshake, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// ... (rest of the constants remain the same)
interface QuickReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AFFILIATION_GROUPS = [
  {
    id: 'โรงเรียนเฉพาะความพิการ',
    title: 'โรงเรียนเฉพาะความพิการ',
    description: 'รายงานเหตุการณ์สำหรับโรงเรียนที่จัดการศึกษาให้กับนักเรียนที่มีความบกพร่อง',
    icon: Users,
    color: 'bg-emerald-500',
    lightColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-100',
  },
  {
    id: 'ศูนย์การศึกษาพิเศษ',
    title: 'ศูนย์การศึกษาพิเศษ',
    description: 'รายงานเหตุการณ์สำหรับศูนย์ที่ให้บริการช่วยเหลือระยะแรกเริ่มและเตรียมความพร้อม',
    icon: Activity,
    color: 'bg-blue-500',
    lightColor: 'bg-blue-50',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-100',
  },
  {
    id: 'โรงเรียนการศึกษาสงเคราะห์',
    title: 'โรงเรียนการศึกษาสงเคราะห์',
    description: 'รายงานเหตุการณ์สำหรับโรงเรียนที่จัดการศึกษาให้กับเด็กด้อยโอกาส',
    icon: HeartHandshake,
    color: 'bg-amber-500',
    lightColor: 'bg-amber-50',
    textColor: 'text-amber-700',
    borderColor: 'border-amber-100',
  },
];

export default function QuickReportModal({ isOpen, onClose }: QuickReportModalProps) {
  const navigate = useNavigate();

  const handleSelect = (affiliationId: string) => {
    onClose();
    navigate(`/report-incident?type=${encodeURIComponent(affiliationId)}`);
  };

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
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl overflow-hidden border border-white/20 flex flex-col"
          >
            {/* Header */}
            <div className="bg-slate-900 px-6 py-8 sm:px-8 sm:py-10 text-white relative overflow-hidden shrink-0">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full -mr-32 -mt-32 blur-3xl" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/10 rounded-full -ml-24 -mb-24 blur-3xl" />
              
              <div className="relative z-10 flex justify-between items-start">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black mb-2 tracking-tight">เลือกสังกัดสถานศึกษา</h2>
                  <p className="text-slate-400 text-sm sm:text-base font-light">กรุณาเลือกประเภทสถานศึกษาเพื่อเริ่มต้นการรายงาน</p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 sm:p-10 bg-slate-50 overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {AFFILIATION_GROUPS.map((cat, idx) => (
                  <motion.button
                    key={cat.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() => handleSelect(cat.id)}
                    className="group relative bg-white p-6 sm:p-8 rounded-[1.5rem] sm:rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-emerald-500/30 transition-all duration-500 text-left flex flex-col h-full"
                  >
                    <div className={`w-12 h-12 sm:w-16 sm:h-16 ${cat.lightColor} rounded-xl sm:rounded-2xl flex items-center justify-center mb-4 sm:mb-6 group-hover:scale-110 transition-transform duration-500`}>
                      <cat.icon className={`h-6 w-6 sm:h-8 sm:w-8 ${cat.textColor}`} />
                    </div>
                    
                    <h3 className={`text-lg sm:text-xl font-black ${cat.textColor} mb-2 sm:mb-3 leading-tight`}>
                      {cat.title}
                    </h3>
                    
                    <p className="text-slate-500 text-xs sm:text-sm font-medium leading-relaxed mb-6 sm:mb-8 flex-grow">
                      {cat.description}
                    </p>
                    
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-900 group-hover:text-emerald-600 transition-colors">
                      <span>เริ่มรายงานเหตุ</span>
                      <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 group-hover:translate-x-1 transition-transform" />
                    </div>

                    {/* Hover Effect Background */}
                    <div className={`absolute inset-0 rounded-[1.5rem] sm:rounded-[2rem] opacity-0 group-hover:opacity-[0.03] transition-opacity duration-500 pointer-events-none ${cat.color}`} />
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-8 py-4 sm:py-6 bg-white border-t border-slate-100 flex justify-center shrink-0">
              <p className="text-slate-400 text-[10px] sm:text-xs font-medium">
                ระบบความปลอดภัยสถานศึกษา {new Date().getFullYear()} &copy; สงวนลิขสิทธิ์
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
