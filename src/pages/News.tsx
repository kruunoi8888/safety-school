import React, { useEffect, useState } from 'react';
import { Calendar, ChevronRight, ChevronLeft, Image as ImageIcon, Newspaper, Home, Eye } from 'lucide-react';
import { News as NewsType } from '../types';
import { motion } from 'motion/react';
import { useNavigate, Link } from 'react-router-dom';
import { useSettings } from '../contexts/SettingsContext';
import { formatThaiDate, formatThaiDateTime } from '../lib/utils';

export default function News() {
  const { settings } = useSettings();
  const [news, setNews] = useState<NewsType[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/news')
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
        const processedData = data.map(item => {
          let gallery = item.gallery;
          if (typeof gallery === 'string') {
            try {
              gallery = JSON.parse(gallery);
            } catch (e) {
              if (gallery.startsWith('{') && gallery.endsWith('}')) {
                gallery = gallery.slice(1, -1).split(',').map((s: string) => s.trim().replace(/^"|"$/g, ''));
              } else {
                gallery = [];
              }
            }
          }
          return { ...item, gallery: Array.isArray(gallery) ? gallery : [] };
        });
        setNews(processedData);
      }
    });
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-12">
        <div className="flex items-center gap-4 mb-4">
          <Link to="/" className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors group/back" title="กลับหน้าแรก">
            <Home className="h-5 w-5 text-slate-600 group-hover/back:text-emerald-600" />
          </Link>
          <div className="p-3 bg-emerald-50 rounded-2xl shadow-sm">
            <Newspaper className="h-8 w-8 text-emerald-600" />
          </div>
          <h1 className="text-3xl font-black text-slate-900">ข่าวประชาสัมพันธ์</h1>
        </div>
        <p className="text-slate-500 font-medium ml-16">ติดตามข่าวสารและกิจกรรมต่างๆ ของ{settings.orgNameTh}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {news.map((item, idx) => (
          <motion.div 
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden group hover:shadow-xl transition-all cursor-pointer flex flex-col"
            onClick={() => navigate(`/news/${item.id}`)}
          >
            <div className="px-6 py-3 bg-white border-b border-slate-50 flex items-center justify-between">
              <div className="flex items-center space-x-2 text-emerald-600 text-xs font-bold">
                <Calendar className="h-4 w-4" />
                <span>{formatThaiDateTime(item.date)}</span>
              </div>
              <div className="flex items-center space-x-3">
                {item.gallery && item.gallery.length > 0 && (
                  <div className="flex items-center space-x-1 text-slate-400 text-[10px] font-bold">
                    <ImageIcon className="h-3 w-3" />
                    <span>{item.gallery.length}</span>
                  </div>
                )}
                <div className="flex items-center space-x-1 text-slate-400 text-[10px] font-bold">
                  <Eye className="h-3 w-3" />
                  <span>{item.views || 0}</span>
                </div>
              </div>
            </div>
            <div className="h-48 overflow-hidden">
              <img 
                src={item.image} 
                alt={item.title} 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-3 group-hover:text-emerald-600 transition-colors">
                {item.title}
              </h3>
              <button className="flex items-center space-x-1 text-sm font-bold text-slate-900 group-hover:translate-x-1 transition-transform">
                <span>อ่านเพิ่มเติม</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
