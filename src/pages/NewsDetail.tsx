import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Calendar, ChevronLeft, Image as ImageIcon, Printer, Eye } from 'lucide-react';
import { News as NewsType } from '../types';
import { motion } from 'motion/react';
import { formatThaiDate, formatThaiDateTime } from '../lib/utils';

export default function NewsDetail() {
  const { id } = useParams<{ id: string }>();
  const [news, setNews] = useState<NewsType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNewsDetail = async () => {
      try {
        const res = await fetch(`/api/news/${id}`);
        
        if (!res.ok) {
          setNews(null);
          setLoading(false);
          return;
        }

        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (data && !data.error) {
            // The backend already normalizes gallery to an array of strings
            // but we'll ensure it's an array just in case
            if (typeof data.gallery === 'string') {
              try {
                data.gallery = JSON.parse(data.gallery);
              } catch (e) {
                if (data.gallery.startsWith('{') && data.gallery.endsWith('}')) {
                  data.gallery = data.gallery.slice(1, -1).split(',').map((s: string) => s.trim().replace(/^"|"$/g, ''));
                } else {
                  data.gallery = [];
                }
              }
            }
            
            if (!Array.isArray(data.gallery)) {
              data.gallery = [];
            }
            
            setNews(data);
            
            // Increment views after successful fetch
            fetch(`/api/news/${id}/view`, { method: 'POST' }).catch(err => console.error('Error incrementing views:', err));
          }
        }
      } catch (error) {
        console.error('Error fetching news detail:', error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchNewsDetail();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!news) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">ไม่พบข่าวที่ต้องการ</h2>
        <Link to="/news" className="text-emerald-600 font-bold hover:underline">
          กลับไปหน้าข่าวประชาสัมพันธ์
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-6">
          <Link to="/" className="inline-flex items-center text-slate-500 font-bold hover:text-emerald-600 transition-all">
            <ChevronLeft className="h-5 w-5" />
            กลับหน้าแรก
          </Link>
          <div className="w-px h-4 bg-slate-300" />
          <Link to="/news" className="inline-flex items-center text-emerald-600 font-bold hover:gap-1 transition-all">
            กลับไปหน้าข่าวประชาสัมพันธ์
          </Link>
        </div>
        <button 
          onClick={() => window.print()}
          className="flex items-center space-x-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-all shadow-sm cursor-pointer print:hidden"
        >
          <Printer className="h-5 w-5" />
          <span>พิมพ์ข่าว</span>
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 news-section"
      >
        <div className="p-6 md:p-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3 text-emerald-600 text-sm font-bold">
              <Calendar className="h-5 w-5" />
              <span>{formatThaiDateTime(news.date)}</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-400 text-sm font-bold">
              <Eye className="h-5 w-5" />
              <span>{news.views || 0} ครั้ง</span>
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-8 leading-tight">
            {news.title}
          </h1>

          <div className="rounded-2xl overflow-hidden mb-10 shadow-lg">
            <img
              src={news.image}
              alt={news.title}
              className="w-full h-auto max-h-[600px] object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="prose prose-slate max-w-none mb-12">
            <p className="text-slate-600 leading-relaxed whitespace-pre-wrap text-lg">
              {news.content}
            </p>
          </div>

          {/* Gallery Section */}
          {news.gallery && news.gallery.length > 0 && (
            <div className="space-y-6 pt-10 border-t border-slate-100">
              <div className="flex items-center space-x-2 text-slate-900 font-bold text-xl">
                <ImageIcon className="h-6 w-6 text-emerald-600" />
                <span>รูปภาพประกอบข่าว</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {news.gallery.map((imgUrl, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ scale: 1.02 }}
                    className="aspect-video rounded-2xl overflow-hidden shadow-md border border-slate-100 cursor-zoom-in"
                    onClick={() => window.open(imgUrl, '_blank')}
                  >
                    <img
                      src={imgUrl}
                      alt={`Gallery ${index + 1}`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Print styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .news-section, .news-section * {
            visibility: visible;
          }
          .news-section {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 25mm !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
          }
          @page {
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
}
