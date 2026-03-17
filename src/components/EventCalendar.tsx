import React, { useState } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  isToday
} from 'date-fns';
import { th } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, MapPin, AlertCircle } from 'lucide-react';
import { Incident } from '../types';
import { cn, formatThaiDate, STATUS_CONFIG } from '../lib/utils';
import IncidentDetailModal from './IncidentDetailModal';

interface EventCalendarProps {
  incidents: Incident[];
}

export default function EventCalendar({ incidents }: EventCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const getIncidentsForDate = (date: Date) => {
    return incidents.filter(incident => isSameDay(new Date(incident.incident_date), date));
  };

  const selectedDateIncidents = getIncidentsForDate(selectedDate);

  // Thai Month Display
  const thaiMonthYear = new Intl.DateTimeFormat('th-TH', {
    month: 'long',
    year: 'numeric',
  }).format(currentMonth);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-xl">
              <CalendarIcon className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">ปฏิทินเหตุการณ์</h3>
              <p className="text-xs text-slate-500 font-medium">ตรวจสอบเหตุการณ์รายวันในรูปแบบปฏิทิน</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={prevMonth}
              className="p-2 hover:bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all text-slate-600"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-slate-800 min-w-[120px] text-center">
              {thaiMonthYear}
            </span>
            <button 
              onClick={nextMonth}
              className="p-2 hover:bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all text-slate-600"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-7">
        {/* Calendar Grid */}
        <div className="lg:col-span-4 p-6 border-r border-slate-100">
          <div className="grid grid-cols-7 mb-4">
            {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((day, i) => (
              <div key={day} className={cn(
                "text-center text-[10px] font-black uppercase tracking-widest mb-2",
                i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-slate-400"
              )}>
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, idx) => {
              const dayIncidents = getIncidentsForDate(day);
              const isCurrentMonth = isSameMonth(day, monthStart);
              const isSelected = isSameDay(day, selectedDate);
              const hasIncidents = dayIncidents.length > 0;

              return (
                <button
                  key={idx}
                  onClick={() => setSelectedDate(day)}
                  className={cn(
                    "relative aspect-square flex flex-col items-center justify-center rounded-2xl transition-all group",
                    !isCurrentMonth && "opacity-20",
                    isSelected ? "bg-emerald-600 text-white shadow-lg shadow-emerald-200" : "hover:bg-slate-50",
                    isToday(day) && !isSelected && "border-2 border-emerald-200"
                  )}
                >
                  <span className={cn(
                    "text-sm font-bold",
                    isSelected ? "text-white" : "text-slate-700"
                  )}>
                    {format(day, 'd')}
                  </span>
                  {hasIncidents && (
                    <div className="absolute bottom-2 flex gap-0.5">
                      {dayIncidents.slice(0, 3).map((_, i) => (
                        <div key={i} className={cn(
                          "w-1 h-1 rounded-full",
                          isSelected ? "bg-white/60" : "bg-emerald-500"
                        )} />
                      ))}
                      {dayIncidents.length > 3 && (
                        <div className={cn("w-1 h-1 rounded-full", isSelected ? "bg-white/60" : "bg-emerald-500")} />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Day Details */}
        <div className="lg:col-span-3 bg-slate-50/50 p-6">
          <div className="mb-6">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-emerald-600" />
              เหตุการณ์วันที่ {formatThaiDate(selectedDate)}
            </h4>
          </div>

          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {selectedDateIncidents.length > 0 ? (
              selectedDateIncidents.map((incident) => {
                // Map investigating to processing if needed
                const statusKey = incident.status === 'investigating' ? 'processing' : incident.status;
                const status = STATUS_CONFIG[statusKey as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
                return (
                  <div 
                    key={incident.id}
                    onClick={() => {
                      setSelectedIncident(incident);
                      setIsDetailModalOpen(true);
                    }}
                    className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:border-emerald-200 transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={cn(
                        "text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider",
                        status.bg,
                        status.text
                      )}>
                        {status.label}
                      </span>
                      <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                        <Clock className="h-3 w-3" />
                        <span>{new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(incident.incident_date))} น.</span>
                      </div>
                    </div>
                    <h5 className="text-sm font-bold text-slate-800 mb-1 group-hover:text-emerald-600 transition-colors">
                      {incident.category}
                    </h5>
                    {incident.subcategory && (
                      <p className="text-xs text-slate-500 mb-2">({incident.subcategory})</p>
                    )}
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="h-3 w-3 text-slate-400" />
                      <span className="truncate">{incident.school_name}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm border border-slate-100">
                  <AlertCircle className="h-8 w-8 text-slate-200" />
                </div>
                <p className="text-sm font-bold text-slate-400">ไม่มีเหตุการณ์ในวันที่เลือก</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <IncidentDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        incident={selectedIncident}
      />
    </div>
  );
}
