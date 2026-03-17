import React, { useEffect, useState } from 'react';
import { FileText, Download, Search, Calendar, Home, Eye, Printer } from 'lucide-react';
import { Document } from '../types';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { formatThaiDateTime } from '../lib/utils';
import { downloadFile } from '../utils/download';
import Swal from 'sweetalert2';

export default function Documents() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetch('/api/documents')
      .then(res => {
        if (!res.ok) return [];
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          return res.json();
        }
        return [];
      })
      .then(data => {
        if (Array.isArray(data)) setDocs(data);
      });
  }, []);

  const filteredDocs = docs.filter(d => d.title.toLowerCase().includes(searchTerm.toLowerCase()));

  const handlePrint = (url: string) => {
    const isIframe = window.self !== window.top;
    if (isIframe) {
      Swal.fire({
        title: 'ข้อแนะนำการพิมพ์',
        html: `
          <div class="text-left space-y-4">
            <p>เบราว์เซอร์บล็อกการสั่งพิมพ์เมื่อใช้งานผ่านหน้าต่าง Preview</p>
            <div class="bg-amber-50 p-4 rounded-xl border border-amber-200">
              <p class="font-bold text-amber-800 mb-2">วิธีแก้ไข:</p>
              <ol class="list-decimal ml-5 text-sm space-y-2 text-amber-700">
                <li>กดไอคอน <b>"Open in new tab"</b> ที่มุมขวาบนสุดของ AI Studio</li>
                <li>เมื่อแอปเปิดในหน้าต่างใหม่แล้ว ให้กดปุ่ม <b>"พิมพ์"</b> อีกครั้ง</li>
              </ol>
            </div>
          </div>
        `,
        icon: 'info',
        confirmButtonText: 'รับทราบ'
      });
      return;
    }
    
    // For images, we can try to print directly
    if (url.match(/\.(jpeg|jpg|gif|png)$/i)) {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(`<html><body style="margin:0;display:flex;justify-content:center;align-items:center;"><img src="${url}" style="max-width:100%;max-height:100%;" onload="window.print();window.close();"></body></html>`);
        win.document.close();
      }
    } else {
      // For PDF and others, open in new tab is best
      window.open(url, '_blank');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
        <div>
          <div className="flex items-center gap-4 mb-4">
            <Link to="/" className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors group/back" title="กลับหน้าแรก">
              <Home className="h-5 w-5 text-slate-600 group-hover/back:text-emerald-600" />
            </Link>
            <div className="p-3 bg-emerald-50 rounded-2xl shadow-sm">
              <FileText className="h-8 w-8 text-emerald-600" />
            </div>
            <h1 className="text-3xl font-black text-slate-900">คลังเอกสาร</h1>
          </div>
          <p className="text-slate-500 font-medium ml-16">ดาวน์โหลดเอกสาร คู่มือ และแบบฟอร์มต่างๆ ที่เกี่ยวข้อง</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="ค้นหาชื่อเอกสาร..."
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-4">
        {filteredDocs.map((doc, idx) => (
          <motion.div 
            key={doc.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="group bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-xl hover:shadow-emerald-900/5 transition-all duration-300 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6"
          >
            {/* Document Preview Area */}
            <div className="relative w-20 h-28 sm:w-24 sm:h-32 bg-slate-100 rounded-xl overflow-hidden flex-shrink-0 border border-slate-200 shadow-sm">
              {doc.image_url ? (
                <img 
                  src={doc.image_url} 
                  alt={doc.title} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-500 to-teal-600 p-2">
                  <FileText className="h-8 w-8 text-white/20 mb-2" />
                  <span className="text-white/40 text-[8px] font-medium uppercase tracking-wider text-center leading-tight">No Preview</span>
                </div>
              )}
              
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <a 
                  href={doc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-white rounded-full text-emerald-600 hover:bg-emerald-50 transition-colors shadow-lg"
                  title="เปิดดูเอกสาร"
                >
                  <Eye className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 min-w-0 py-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-emerald-600 mb-2">
                <Calendar className="h-3.5 w-3.5" />
                <span>{doc.date ? formatThaiDateTime(doc.date) : '-'}</span>
              </div>
              
              <h3 className="text-lg font-bold text-slate-800 mb-2 group-hover:text-emerald-600 transition-colors leading-snug">
                {doc.title}
              </h3>
              
              <p className="text-sm text-slate-500 line-clamp-1 hidden sm:block">
                {doc.file_url.split('/').pop()}
              </p>
            </div>

            {/* Actions Area */}
            <div className="flex sm:flex-col gap-2 w-full sm:w-auto sm:min-w-[140px]">
              <button 
                onClick={() => handlePrint(doc.file_url)}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl transition-all border border-slate-100"
              >
                <Printer className="h-4 w-4" />
                <span className="text-sm font-bold">พิมพ์</span>
              </button>
              <button 
                onClick={() => downloadFile(doc.file_url, doc.title)}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all shadow-sm shadow-emerald-600/20"
              >
                <Download className="h-4 w-4" />
                <span className="text-sm font-bold">ดาวน์โหลด</span>
              </button>
            </div>
          </motion.div>
        ))}
      </div>
      {filteredDocs.length === 0 && (
        <div className="py-32 text-center bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200">
          <div className="inline-flex p-6 bg-white rounded-full shadow-sm mb-4">
            <Search className="h-10 w-10 text-slate-200" />
          </div>
          <p className="text-slate-400 font-bold text-xl">ไม่พบเอกสารที่ค้นหา</p>
          <p className="text-slate-300 mt-2">ลองเปลี่ยนคำค้นหาใหม่อีกครั้ง</p>
        </div>
      )}
    </div>
  );
}
