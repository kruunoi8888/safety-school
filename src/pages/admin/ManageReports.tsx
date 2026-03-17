import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, 
  Download, 
  Printer, 
  Loader2,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  X
} from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { formatThaiDate, formatThaiDateTime, formatThaiFullDate } from '../../lib/utils';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import Swal from 'sweetalert2';

interface Incident {
  id: number;
  category: string;
  subcategory: string;
  involved_person?: string;
  description: string;
  status: string;
  created_at: string;
  school_name?: string;
}

export default function ManageReports() {
  const { token, user, settings } = useSettings();
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  
  // Filter states
  const [reportType, setReportType] = useState('incidents');
  const [periodType, setPeriodType] = useState('monthly');
  
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [selectedWeek, setSelectedWeek] = useState(format(new Date(), "yyyy-'W'II"));
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  
  // Report generation states
  const [isReportGenerated, setIsReportGenerated] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reportData, setReportData] = useState<Incident[]>([]);
  const [reportConfig, setReportConfig] = useState<any>(null);
  
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (token) {
      fetchData();
    }
  }, [token]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const incRes = await fetch('/api/incidents', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (incRes.ok) {
        const data = await incRes.json();
        if (Array.isArray(data)) setIncidents(data);
      }
    } catch (error) {
      console.error('Error fetching data for report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = () => {
    let start = 0;
    let end = Infinity;
    let periodText = '';

    if (periodType === 'yearly') {
      start = new Date(`${selectedYear}-01-01T00:00:00`).getTime();
      end = new Date(`${selectedYear}-12-31T23:59:59`).getTime();
      periodText = `ประจำปี พ.ศ. ${parseInt(selectedYear) + 543}`;
    } else if (periodType === 'monthly') {
      if (!selectedMonth) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกเดือน', 'warning');
      const [year, month] = selectedMonth.split('-');
      start = new Date(`${year}-${month}-01T00:00:00`).getTime();
      const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
      end = new Date(`${year}-${month}-${lastDay}T23:59:59`).getTime();
      const monthName = format(new Date(`${year}-${month}-01`), 'MMMM', { locale: th });
      periodText = `ประจำเดือน${monthName} พ.ศ. ${parseInt(year) + 543}`;
    } else if (periodType === 'weekly') {
      if (!selectedWeek) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกสัปดาห์', 'warning');
      const [yearStr, weekStr] = selectedWeek.split('-W');
      if (yearStr && weekStr) {
        const y = parseInt(yearStr);
        const w = parseInt(weekStr);
        const simple = new Date(y, 0, 1 + (w - 1) * 7);
        const dow = simple.getDay();
        const ISOweekStart = new Date(simple);
        if (dow <= 4) {
            ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
        } else {
            ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
        }
        ISOweekStart.setHours(0, 0, 0, 0);
        
        const ISOweekEnd = new Date(ISOweekStart);
        ISOweekEnd.setDate(ISOweekStart.getDate() + 6);
        ISOweekEnd.setHours(23, 59, 59, 999);
        
        start = ISOweekStart.getTime();
        end = ISOweekEnd.getTime();
        
        periodText = `ประจำสัปดาห์ที่ ${w} (${formatThaiDate(ISOweekStart)} - ${formatThaiDate(ISOweekEnd)})`;
      }
    } else if (periodType === 'custom') {
      if (!dateRange.start || !dateRange.end) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกวันที่เริ่มต้นและสิ้นสุด', 'warning');
      start = new Date(dateRange.start).getTime();
      end = new Date(dateRange.end).getTime() + 86400000 - 1;
      periodText = `ตั้งแต่วันที่ ${formatThaiFullDate(dateRange.start)} ถึง ${formatThaiFullDate(dateRange.end)}`;
    }

    let filtered: any[] = [];
    if (reportType === 'incidents') {
      filtered = incidents.filter(incident => {
        const incidentDate = new Date(incident.created_at).getTime();
        return incidentDate >= start && incidentDate <= end;
      });
    }

    setReportData(filtered);
    setReportConfig({
      type: reportType,
      periodText,
      generatedAt: new Date()
    });
    setIsReportGenerated(true);
    setIsModalOpen(true);
  };

  const handlePrint = () => {
    const element = document.getElementById('report-content');
    if (!element) return;

    // Create a new window for printing
    const printWindow = window.open('', '_blank', 'width=1000,height=800');
    if (!printWindow) {
      Swal.fire('แจ้งเตือน', 'กรุณาอนุญาตให้เปิดหน้าต่างใหม่เพื่อพิมพ์เอกสาร', 'warning');
      return;
    }

    // Get all styles from the current document to ensure Tailwind works
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('\n');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>รายงาน - ${reportConfig?.periodText}</title>
          ${styles}
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700;800&display=swap');
            
            :root {
              --emerald-50: #ecfdf5;
              --emerald-100: #d1fae5;
              --emerald-500: #10b981;
              --emerald-600: #059669;
              --emerald-700: #047857;
              --slate-50: #f8fafc;
              --slate-100: #f1f5f9;
              --slate-200: #e2e8f0;
              --slate-300: #cbd5e1;
              --slate-400: #94a3b8;
              --slate-500: #64748b;
              --slate-600: #475569;
              --slate-700: #334155;
              --slate-800: #1e293b;
              --slate-900: #0f172a;
              --amber-50: #fffbeb;
              --amber-100: #fef3c7;
              --amber-600: #d97706;
              --amber-700: #b45309;
              --rose-600: #e11d48;
            }

            body { 
              font-family: 'Sarabun', sans-serif !important;
              background: white !important; 
              margin: 0; 
              padding: 0; 
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            
            #print-area {
              width: 210mm;
              height: 297mm;
              margin: 0 auto;
              padding: 25mm 20mm 20mm 20mm;
              box-sizing: border-box;
              display: flex;
              flex-direction: column;
              background: white;
              overflow: hidden;
            }

            @media print {
              @page { 
                margin: 0; 
                size: A4; 
              }
              body { margin: 0; }
              #print-area { 
                width: 210mm;
                height: 297mm;
                padding: 25mm 20mm 20mm 20mm;
                page-break-after: always;
              }
              .print\\:hidden { display: none !important; }
            }

            /* Fix for oklch colors in some browsers/print engines */
            * { color-scheme: light !important; }
          </style>
        </head>
        <body>
          <div id="print-area">
            ${element.innerHTML}
          </div>
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.onafterprint = () => window.close();
                setTimeout(() => {
                  if (!window.closed) window.close();
                }, 1000);
              }, 1000);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const generatePDF = async () => {
    const element = document.getElementById('report-content');
    if (!element) {
      Swal.fire('ผิดพลาด', 'ไม่พบข้อมูลรายงานที่จะสร้าง PDF', 'error');
      return;
    }
    
    setGenerating(true);
    
    // 1. Show "Generating" status
    Swal.fire({
      title: 'กำลังสร้างไฟล์ PDF...',
      html: 'กรุณารอสักครู่ ระบบกำลังจัดหน้ากระดาษและประมวลผลข้อมูล...',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    try {
      // 2. Generate PDF in main window
      const canvas = await html2canvas(element, {
        scale: 3, // Even higher scale for crisp text
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 1123, // A4 width at 96dpi * scale
        windowHeight: 1587 // A4 height at 96dpi * scale
      });
      
      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      // Force to 1 page if it's within 25% of A4 height
      // This ensures reports with 5-15 items stay on one page as requested
      if (imgHeight <= 370) {
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      } else {
        // Standard multi-page logic for very long reports
        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pdfHeight;

        while (heightLeft > 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
          heightLeft -= pdfHeight;
        }
      }
      
      const pdfBlob = pdf.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      const fileName = `report_${format(new Date(), 'yyyyMMdd_HHmm')}.pdf`;

      // 3. Show "Ready to Download" Portal - This is the most professional and reliable way
      Swal.fire({
        title: 'สร้างไฟล์สำเร็จ!',
        html: `
          <div class="py-4">
            <p class="text-slate-600 mb-6">ไฟล์รายงานของคุณพร้อมสำหรับการดาวน์โหลดแล้ว</p>
            <a href="${pdfUrl}" download="${fileName}" 
               class="inline-flex items-center justify-center px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl transition-all transform hover:scale-105 shadow-lg shadow-emerald-200 no-underline"
               onclick="Swal.close()">
               <svg class="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
               </svg>
               คลิกเพื่อดาวน์โหลด PDF
            </a>
          </div>
        `,
        icon: 'success',
        showConfirmButton: false,
        showCloseButton: true,
      });

    } catch (error: any) {
      console.error('PDF Error:', error);
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถสร้างไฟล์ PDF ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
        icon: 'error'
      });
    } finally {
      setGenerating(false);
    }
  };

  const resetFilters = () => {
    setPeriodType('monthly');
    setSelectedYear(currentYear.toString());
    setSelectedMonth(format(new Date(), 'yyyy-MM'));
    setSelectedWeek(format(new Date(), "yyyy-'W'II"));
    setDateRange({ start: '', end: '' });
    setIsReportGenerated(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">จัดการรายงาน</h2>
          <p className="text-slate-500">สร้าง ดาวน์โหลด และพิมพ์รายงานสรุปข้อมูลในระบบ</p>
        </div>
        {isReportGenerated && (
          <div className="flex items-center space-x-3 print:hidden">
            <button 
              onClick={handlePrint}
              disabled={generating}
              className="flex items-center space-x-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Printer className="h-5 w-5" />
              <span className="hidden sm:inline">พิมพ์เอกสาร</span>
            </button>
            <button 
              onClick={generatePDF}
              disabled={generating}
              className="flex items-center space-x-2 px-6 py-2 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 cursor-pointer"
            >
              {generating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
              <span>{generating ? 'กำลังสร้าง PDF...' : 'ดาวน์โหลด PDF'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Filters Section - Hidden when printing */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Report Type - Hidden as there is only one type left */}
          <div className="md:col-span-4 space-y-2">
            <label className="text-sm font-bold text-slate-700 flex items-center">
              <FileText className="h-4 w-4 mr-1.5 text-emerald-600" /> ประเภทรายงาน
            </label>
            <div className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 font-medium">
              รายงานเหตุการณ์ความไม่ปลอดภัย
            </div>
          </div>

          {/* Period Type */}
          <div className="md:col-span-4 space-y-2">
            <label className="text-sm font-bold text-slate-700 flex items-center">
              <Filter className="h-4 w-4 mr-1.5 text-emerald-600" /> รูปแบบช่วงเวลา
            </label>
            <select 
              value={periodType}
              onChange={(e) => {
                setPeriodType(e.target.value);
                setIsReportGenerated(false);
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
            >
              <option value="yearly">ประจำปี</option>
              <option value="monthly">ประจำเดือน</option>
              <option value="weekly">ประจำสัปดาห์</option>
              <option value="custom">กำหนดเอง</option>
            </select>
          </div>

          {/* Dynamic Period Input */}
          <div className="md:col-span-4 space-y-2">
            <label className="text-sm font-bold text-slate-700 flex items-center">
              <Calendar className="h-4 w-4 mr-1.5 text-emerald-600" /> เลือกช่วงเวลา
            </label>
            
            {periodType === 'yearly' && (
              <select 
                value={selectedYear}
                onChange={(e) => { setSelectedYear(e.target.value); setIsReportGenerated(false); }}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
              >
                {Array.from({ length: 5 }).map((_, i) => {
                  const year = currentYear - i;
                  return <option key={year} value={year}>พ.ศ. {year + 543}</option>;
                })}
              </select>
            )}

            {periodType === 'monthly' && (
              <input 
                type="month" 
                value={selectedMonth}
                onChange={(e) => { setSelectedMonth(e.target.value); setIsReportGenerated(false); }}
                className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
              />
            )}

            {periodType === 'weekly' && (
              <input 
                type="week" 
                value={selectedWeek}
                onChange={(e) => { setSelectedWeek(e.target.value); setIsReportGenerated(false); }}
                className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
              />
            )}

            {periodType === 'custom' && (
              <div className="flex items-center space-x-2">
                <input 
                  type="date" 
                  value={dateRange.start}
                  onChange={(e) => { setDateRange({...dateRange, start: e.target.value}); setIsReportGenerated(false); }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                />
                <span className="text-slate-400">-</span>
                <input 
                  type="date" 
                  value={dateRange.end}
                  onChange={(e) => { setDateRange({...dateRange, end: e.target.value}); setIsReportGenerated(false); }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-sm"
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end space-x-3 pt-6 border-t border-slate-100">
          <button 
            onClick={resetFilters}
            className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            ล้างค่า
          </button>
          <button 
            onClick={handleGenerateReport}
            disabled={loading}
            className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all shadow-md disabled:opacity-50 cursor-pointer flex items-center"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileText className="h-4 w-4 mr-2" />}
            สร้างรายงาน
          </button>
        </div>
      </div>

      {/* Main View - Empty State or Generated State */}
      {!isReportGenerated ? (
        <div className="bg-white border border-slate-200 border-dashed rounded-3xl p-16 flex flex-col items-center justify-center text-center print:hidden mt-8 transition-all hover:border-emerald-300 hover:bg-emerald-50/30 group">
          <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500 group-hover:bg-emerald-100">
            <FileText className="h-12 w-12 text-slate-300 group-hover:text-emerald-500 transition-colors" />
          </div>
          <h3 className="text-xl font-bold text-slate-700 mb-3">พร้อมสร้างรายงานของคุณแล้ว</h3>
          <p className="text-slate-500 max-w-md leading-relaxed">
            เลือกประเภทรายงานและช่วงเวลาที่ต้องการ จากนั้นกดปุ่ม <span className="text-emerald-600 font-bold">"สร้างรายงาน"</span> เพื่อเริ่มต้นจัดการเอกสารของคุณ
          </p>
        </div>
      ) : (
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-3xl p-10 flex flex-col md:flex-row items-center justify-between text-white shadow-xl shadow-emerald-200 mt-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col md:flex-row items-center md:items-start text-center md:text-left mb-6 md:mb-0">
            <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-4 md:mb-0 md:mr-6 shrink-0">
              <CheckCircle2 className="h-10 w-10 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-black mb-2">รายงานพร้อมใช้งานแล้ว!</h3>
              <p className="text-emerald-50 opacity-90 max-w-md">
                ระบบได้รวบรวมข้อมูลและจัดรูปแบบรายงาน <span className="font-bold underline decoration-emerald-300 underline-offset-4">{reportConfig?.periodText}</span> เรียบร้อยแล้ว
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-8 py-3.5 bg-white text-emerald-700 rounded-2xl font-black hover:bg-emerald-50 transition-all shadow-lg flex items-center justify-center group"
            >
              <FileText className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
              เปิดดูตัวอย่าง
            </button>
            <button 
              onClick={() => setIsReportGenerated(false)}
              className="px-8 py-3.5 bg-emerald-800/30 text-white border border-white/20 backdrop-blur-md rounded-2xl font-bold hover:bg-emerald-800/50 transition-all flex items-center justify-center"
            >
              สร้างใหม่
            </button>
          </div>
        </div>
      )}

      {/* Report Preview Modal */}
      {isModalOpen && isReportGenerated && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col max-h-[95vh] animate-in fade-in zoom-in duration-300">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50 rounded-t-2xl sticky top-0 z-10">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mr-3">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">ตัวอย่างรายงาน (A4)</h3>
                  <p className="text-xs text-slate-500">ตรวจสอบข้อมูลก่อนพิมพ์หรือดาวน์โหลด</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={handlePrint}
                  className="flex items-center px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all shadow-sm"
                >
                  <Printer className="h-4 w-4 mr-2" />
                  พิมพ์เอกสาร
                </button>
                <button 
                  onClick={generatePDF}
                  className="flex items-center px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-sm"
                >
                  <Download className="h-4 w-4 mr-2" />
                  ดาวน์โหลด PDF
                </button>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Modal Content - The A4 Report */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-100/80">
              <div className="report-container-parent">
                <div className="report-preview-area print:p-0 print:bg-white print:border-none">
                  <div 
                    id="report-content"
                    ref={reportRef} 
                    className="bg-white pt-[25mm] pb-[20mm] px-[20mm] w-full max-w-[210mm] min-h-[297mm] mx-auto shadow-sm print:shadow-none relative flex flex-col"
                  >
                    <div className="flex-grow">
                      {/* Report Header */}
                      <div className="text-center mb-6">
                        <div className="w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                          {settings.logoUrl ? (
                            <img 
                              src={settings.logoUrl} 
                              alt="Organization Logo" 
                              className="w-full h-full object-contain"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <FileText className="h-12 w-12 text-emerald-600" />
                          )}
                        </div>
                        
                        <h1 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">
                          รายงานสรุปเหตุการณ์ความไม่ปลอดภัย
                        </h1>

                        <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-slate-100 text-slate-700 font-bold text-xs mb-4">
                          <Calendar className="h-4 w-4 mr-2 text-slate-500" />
                          {reportConfig?.periodText}
                        </div>
                        
                        <div className="flex justify-center items-center space-x-3 text-[11px] text-slate-500 mb-6">
                          <span className="flex items-center">
                            <Clock className="h-3.5 w-3.5 mr-1.5" />
                            พิมพ์เมื่อ: {formatThaiDateTime(reportConfig?.generatedAt || new Date())}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="flex items-center">
                            ผู้พิมพ์: {user?.name || 'ผู้ดูแลระบบ'} ({user?.role})
                          </span>
                        </div>

                        <div className="w-full h-0.5 bg-slate-800 mb-8"></div>
                      </div>

                    {/* Summary Cards */}
                    <div className="grid grid-cols-3 gap-4 mb-8">
                      <div className="bg-[#f1f5f9] p-4 rounded-2xl border border-slate-200 text-center shadow-sm">
                        <div className="text-slate-600 text-xs font-bold mb-2 uppercase tracking-wider">จำนวนรายการทั้งหมด</div>
                        <div className="text-4xl font-black text-slate-900">{reportData.length}</div>
                      </div>
                      <div className="bg-[#ecfdf5] p-4 rounded-2xl border border-emerald-100 text-center shadow-sm">
                        <div className="text-emerald-600 text-xs font-bold mb-2 uppercase tracking-wider">แก้ไขแล้ว</div>
                        <div className="text-4xl font-black text-emerald-600">
                          {reportData.filter((i: any) => i.status === 'resolved').length}
                        </div>
                      </div>
                      <div className="bg-[#fffbeb] p-4 rounded-2xl border border-amber-100 text-center shadow-sm">
                        <div className="text-amber-600 text-xs font-bold mb-2 uppercase tracking-wider">กำลังดำเนินการ</div>
                        <div className="text-4xl font-black text-amber-600">
                          {reportData.filter((i: any) => i.status !== 'resolved').length}
                        </div>
                      </div>
                    </div>

                    {/* Report Content */}
                    <div className="mb-8">
                      <div className="mb-4 flex justify-between items-end">
                        <h3 className="text-lg font-black text-slate-900 flex items-center">
                          <div className="w-1.5 h-6 bg-emerald-500 rounded-full mr-3"></div>
                          รายละเอียดข้อมูล
                        </h3>
                      </div>

                      <div className="overflow-hidden rounded-xl border border-slate-200">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#0f172a] text-white">
                              <th className="px-2 py-3 text-[11px] font-bold text-center w-10">ลำดับ</th>
                              <th className="px-2 py-3 text-[11px] font-bold w-24">วันที่รายงาน</th>
                              <th className="px-3 py-3 text-[11px] font-bold w-44">หัวข้อเหตุการณ์</th>
                              <th className="px-2 py-3 text-[11px] font-bold w-28">ประเภท</th>
                              <th className="px-2 py-3 text-[11px] font-bold w-24">เกิดขึ้นกับใคร</th>
                              <th className="px-3 py-3 text-[11px] font-bold min-w-[140px]">สถานศึกษา</th>
                              <th className="px-2 py-3 text-[11px] font-bold text-center w-24">สถานะ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {reportData.length > 0 ? (
                              reportData.map((item: any, index: number) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-2 py-3 text-[11px] text-slate-600 text-center font-bold">{index + 1}</td>
                                  <td className="px-2 py-3 text-[11px] text-slate-600 leading-tight">
                                    <div className="font-bold">{formatThaiDate(item.created_at || item.date)}</div>
                                    <div className="text-[10px] opacity-70">
                                      {format(new Date(item.created_at || item.date), 'HH:mm', { locale: th })} น.
                                    </div>
                                  </td>
                                  <td className="px-3 py-3 text-[11px] text-slate-900 font-bold leading-snug">
                                    {item.category}
                                  </td>
                                  <td className="px-2 py-3 text-[11px] text-slate-600 leading-tight">
                                    {item.subcategory || '-'}
                                  </td>
                                  <td className="px-2 py-3 text-[11px] text-slate-600">
                                    {item.involved_person || '-'}
                                  </td>
                                  <td className="px-3 py-3 text-[11px] text-slate-600 leading-tight">
                                    {item.school_name || item.school}
                                  </td>
                                  <td className="px-2 py-3 text-[10px] text-center">
                                    <div className={`flex flex-col items-center justify-center font-bold leading-tight ${
                                      item.status === 'resolved' ? 'text-emerald-600' : 'text-rose-600'
                                    }`}>
                                      {item.status === 'resolved' ? (
                                        <>
                                          <CheckCircle2 className="h-3 w-3 mb-0.5" />
                                          <span>แก้ไขแล้ว</span>
                                        </>
                                      ) : (
                                        <>
                                          <AlertTriangle className="h-3 w-3 mb-0.5" />
                                          <span>รอดำเนินการ</span>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={7} className="px-4 py-12 text-center text-slate-500 bg-slate-50">
                                  <div className="flex flex-col items-center justify-center">
                                    <FileText className="h-8 w-8 text-slate-300 mb-2" />
                                    <p>ไม่พบข้อมูลในช่วงเวลาที่เลือก</p>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                    
                    {/* Report Footer */}
                    <div className="mt-auto pt-8 flex flex-col items-center pb-6">
                      <div className="text-center">
                        <div className="inline-flex flex-col items-center">
                          <p className="text-xs text-slate-400 mb-4">--------------------------------------------------</p>
                          <p className="text-xs text-slate-500 mb-2">(..................................................)</p>
                          <p className="text-lg font-black text-slate-900">ผู้รับรองรายงาน</p>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono text-center w-full pt-4">
                        REF: {format(reportConfig?.generatedAt || new Date(), 'yyyyMMddHHmmss')} / SPECIAL-CARE-SAFETY
                      </div>
                    </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Print styles removed as we use New Window method */}
    </div>
  );
}

