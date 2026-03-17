import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, ChevronRight, Calendar, MapPin, ArrowLeft, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Incident } from '../types';
import { cn, STATUS_CONFIG, formatThaiDateTime } from '../lib/utils';

interface CategoryReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  incidents: Incident[];
  onSelectIncident: (incident: Incident) => void;
}

const CATEGORIES = [
  {
    id: 'violence',
    name: 'ภัยที่เกิดจากการใช้ความรุนแรงของมนุษย์ (Violence)',
    color: 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100 hover:border-rose-300',
    iconColor: 'text-rose-600'
  },
  {
    id: 'accident',
    name: 'ภัยที่เกิดจากอุบัติเหตุ (Accident)',
    color: 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100 hover:border-blue-300',
    iconColor: 'text-blue-600'
  },
  {
    id: 'right',
    name: 'ภัยที่เกิดจากการถูกละเมิดสิทธิ์ (Right)',
    color: 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100 hover:border-amber-300',
    iconColor: 'text-amber-600'
  },
  {
    id: 'unhealthiness',
    name: 'ภัยที่เกิดจากผลกระทบทางสุขภาวะทางกายและจิตใจ (Unhealthiness)',
    color: 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300',
    iconColor: 'text-emerald-600'
  }
];

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100, 'all'];

export default function CategoryReportModal({ isOpen, onClose, incidents, onSelectIncident }: CategoryReportModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number | 'all'>(5);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, itemsPerPage]);

  const handleClose = () => {
    setSelectedCategory(null);
    setCurrentPage(1);
    onClose();
  };

  const filteredIncidents = selectedCategory 
    ? incidents.filter(i => i.category === selectedCategory)
    : [];

  const totalItems = filteredIncidents.length;
  const effectiveItemsPerPage = itemsPerPage === 'all' ? totalItems : itemsPerPage;
  const totalPages = Math.ceil(totalItems / (effectiveItemsPerPage || 1));
  
  const paginatedIncidents = itemsPerPage === 'all' 
    ? filteredIncidents 
    : filteredIncidents.slice((currentPage - 1) * effectiveItemsPerPage, currentPage * effectiveItemsPerPage);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-3xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                {selectedCategory ? (
                  <button 
                    onClick={() => setSelectedCategory(null)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <ArrowLeft className="h-5 w-5 text-slate-600" />
                  </button>
                ) : (
                  <div className="p-2 bg-emerald-50 rounded-xl">
                    <AlertTriangle className="h-6 w-6 text-emerald-600" />
                  </div>
                )}
                <h2 className="text-xl font-black text-slate-800">
                  {selectedCategory ? 'รายการเหตุการณ์' : 'เลือกประเภทภัย'}
                </h2>
              </div>
              <button
                onClick={handleClose}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
              {!selectedCategory ? (
                <div className="grid grid-cols-1 gap-4">
                  {CATEGORIES.map((cat) => {
                    const count = incidents.filter(i => i.category === cat.name).length;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.name)}
                        className={cn(
                          "flex items-center justify-between p-4 rounded-2xl border transition-all text-left group",
                          cat.color
                        )}
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn("p-3 bg-white/60 rounded-xl", cat.iconColor)}>
                            <AlertTriangle className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-800 group-hover:text-slate-900">{cat.name}</h3>
                            <p className="text-sm font-medium opacity-80">{count} เหตุการณ์</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  {paginatedIncidents.length > 0 ? (
                    paginatedIncidents.map((incident) => (
                      <div 
                        key={incident.id}
                        onClick={() => {
                          onSelectIncident(incident);
                        }}
                        className="flex items-start space-x-3 p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all cursor-pointer group"
                      >
                        <div className={cn(
                          "w-1.5 h-12 rounded-full shrink-0",
                          (STATUS_CONFIG[incident.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending).dot
                        )} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 text-[10px] font-bold text-slate-400 mb-1">
                            <Calendar className="h-3 w-3" />
                            <span>{formatThaiDateTime(incident.incident_date)}</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-800 group-hover:text-emerald-700 transition-colors leading-tight mb-1">
                            {incident.category}
                            {incident.subcategory && <span className="text-slate-500 font-medium ml-1">({incident.subcategory})</span>}
                          </h4>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            <span className="truncate">{incident.school_name} {incident.province && `(${incident.province})`}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            {(() => {
                              const config = STATUS_CONFIG[incident.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
                              return (
                                <span className={cn(
                                  "text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider whitespace-nowrap",
                                  config.bg,
                                  config.text
                                )}>
                                  {config.label}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <AlertTriangle className="h-8 w-8 text-slate-300" />
                      </div>
                      <p className="text-slate-500 font-medium">ไม่พบเหตุการณ์ในประเภทนี้</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedCategory && totalItems > 0 && (
              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">แสดง</span>
                  <div className="flex bg-white rounded-lg border border-slate-200 p-1">
                    {PAGE_SIZE_OPTIONS.map((option) => (
                      <button
                        key={option}
                        onClick={() => setItemsPerPage(option as any)}
                        className={cn(
                          "px-2 py-1 text-[10px] font-black rounded-md transition-all uppercase",
                          itemsPerPage === option 
                            ? "bg-emerald-600 text-white shadow-sm" 
                            : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                {itemsPerPage !== 'all' && totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      className="p-2 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-emerald-600 hover:border-emerald-200 disabled:opacity-30 disabled:hover:text-slate-400 disabled:hover:border-slate-200 transition-all"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    
                    <div className="flex items-center gap-1 px-2">
                      <span className="text-xs font-bold text-slate-700">{currentPage}</span>
                      <span className="text-xs font-bold text-slate-300">/</span>
                      <span className="text-xs font-bold text-slate-400">{totalPages}</span>
                    </div>

                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      className="p-2 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-emerald-600 hover:border-emerald-200 disabled:opacity-30 disabled:hover:text-slate-400 disabled:hover:border-slate-200 transition-all"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  ทั้งหมด {totalItems} รายการ
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

