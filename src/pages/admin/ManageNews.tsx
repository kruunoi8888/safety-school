import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Image as ImageIcon,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Newspaper,
  X,
  Save,
  Camera,
  Upload,
  Loader2,
  Clock,
  Eye,
  Printer
} from 'lucide-react';
import Swal from 'sweetalert2';
import Cropper from 'react-easy-crop';
import imageCompression from 'browser-image-compression';
import getCroppedImg from '../../utils/imageUtils';
import { useSettings } from '../../contexts/SettingsContext';
import { formatThaiDate, formatThaiDateTime } from '../../lib/utils';

interface NewsItem {
  id: number;
  title: string;
  image: string;
  content: string;
  date: string;
  gallery?: string[];
  views?: number;
  created_at?: string;
}

export default function ManageNews() {
  const { user, token } = useSettings();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<Partial<NewsItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [compressingGallery, setCompressingGallery] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  // Cropping state
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [mainImageFile, setMainImageFile] = useState<File | null>(null);
  const [mainImagePreview, setMainImagePreview] = useState<string | null>(null);

  // Gallery state
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [existingGallery, setExistingGallery] = useState<string[]>([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Form state
  const [formState, setFormState] = useState({
    title: '',
    date: '',
    content: ''
  });

  useEffect(() => {
    if (token) {
      fetchNews();
    }
  }, [token]);

  const fetchNews = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/news', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!res.ok) {
        setNews([]);
        setLoading(false);
        return;
      }

      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) setNews(data);
      } else {
        setNews([]);
      }
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const handleDelete = (id: number) => {
    Swal.fire({
      title: 'ยืนยันการลบ?',
      text: "คุณไม่สามารถกู้คืนข้อมูลนี้ได้!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'ใช่, ลบเลย!',
      cancelButtonText: 'ยกเลิก'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await fetch(`/api/news/${id}`, { 
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (res.ok) {
            setNews(news.filter(n => n.id !== id));
            Swal.fire({
              title: 'ลบสำเร็จ!',
              text: 'ข่าวประชาสัมพันธ์ถูกลบแล้ว',
              icon: 'success',
              timer: 1500,
              showConfirmButton: false
            });
          }
        } catch (error) {
          Swal.fire('ผิดพลาด!', 'ไม่สามารถลบข้อมูลได้', 'error');
        }
      }
    });
  };

  const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const handleMainImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      
      // If file is very large, compress it before showing in cropper to avoid memory issues
      let fileToProcess = file;
      if (file.size > 2 * 1024 * 1024) { // > 2MB
        try {
          setIsProcessingImage(true);
          const options = {
            maxSizeMB: 1,
            maxWidthOrHeight: 1920,
            useWebWorker: true
          };
          fileToProcess = await imageCompression(file, options);
        } catch (error) {
          console.error('Initial compression error:', error);
        } finally {
          setIsProcessingImage(false);
        }
      }

      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageToCrop(reader.result as string);
      });
      reader.readAsDataURL(fileToProcess);
    }
  };

  const handleCropConfirm = async () => {
    try {
      if (!imageToCrop || !croppedAreaPixels) return;
      setCropping(true);
      setIsProcessingImage(true);
      // Use targetSize for better quality/performance
      const croppedResult = await getCroppedImg(imageToCrop, croppedAreaPixels, 0, { horizontal: false, vertical: false }, 1200);
      if (croppedResult) {
        // Handle both Blob and string (dataURL) for safety
        const blob = croppedResult instanceof Blob 
          ? croppedResult 
          : await (await fetch(croppedResult)).blob();
        
        const file = new File([blob], 'news-main-image.jpg', { type: 'image/jpeg' });
        
        // Compress
        const options = {
          maxSizeMB: 0.5,
          maxWidthOrHeight: 1200,
          useWebWorker: true
        };
        const compressedFile = await imageCompression(file, options);
        
        setMainImageFile(compressedFile);
        setMainImagePreview(URL.createObjectURL(compressedFile));
        setImageToCrop(null);
      }
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Failed to crop image', 'error');
    } finally {
      setCropping(false);
      setIsProcessingImage(false);
    }
  };

  const handleGallerySelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setCompressingGallery(true);
      const files = Array.from(e.target.files) as File[];
      const options = {
        maxSizeMB: 0.8,
        maxWidthOrHeight: 1000,
        useWebWorker: true
      };

      const compressedFiles: File[] = [];
      const previews: string[] = [];

      for (const file of files) {
        try {
          const compressed = await imageCompression(file, options);
          compressedFiles.push(compressed);
          previews.push(URL.createObjectURL(compressed));
        } catch (err) {
          console.error(err);
        }
      }

      setGalleryFiles(prev => [...prev, ...compressedFiles]);
      setGalleryPreviews(prev => [...prev, ...previews]);
      setCompressingGallery(false);
    }
  };

  const removeGalleryItem = (index: number, isExisting: boolean) => {
    if (isExisting) {
      setExistingGallery(existingGallery.filter((_, i) => i !== index));
    } else {
      setGalleryFiles(galleryFiles.filter((_, i) => i !== index));
      setGalleryPreviews(galleryPreviews.filter((_, i) => i !== index));
    }
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData(e.currentTarget);

    // Show loading popup
    Swal.fire({
      title: 'กำลังบันทึกข้อมูล...',
      text: 'กรุณารอสักครู่ ระบบกำลังอัปโหลดรูปภาพและบันทึกข้อมูล',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    try {
      let mainImageUrl = editingNews?.image || '';

      // Upload main image if changed
      if (mainImageFile) {
        const mainUploadData = new FormData();
        mainUploadData.append('image', mainImageFile);
        mainUploadData.append('bucket', 'news');
        const res = await fetch('/api/upload', {
          method: 'POST',
          body: mainUploadData
        });
        
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (res.ok && data.success) {
            mainImageUrl = data.imageUrl;
          } else {
            throw new Error(data.message || 'ไม่สามารถอัปโหลดรูปภาพหน้าปกได้');
          }
        } else {
          const text = await res.text();
          console.error('Upload error response:', text);
          throw new Error('เซิร์ฟเวอร์ตอบกลับไม่ถูกต้องขณะอัปโหลดรูปภาพหน้าปก');
        }
      }

      // Upload gallery images
      const newGalleryUrls: string[] = [];
      for (const file of galleryFiles) {
        const galleryUploadData = new FormData();
        galleryUploadData.append('image', file);
        galleryUploadData.append('bucket', 'news');
        const res = await fetch('/api/upload', {
          method: 'POST',
          body: galleryUploadData
        });
        
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (res.ok && data.success) {
            newGalleryUrls.push(data.imageUrl);
          } else {
            throw new Error(data.message || 'ไม่สามารถอัปโหลดรูปภาพประกอบได้');
          }
        } else {
          const text = await res.text();
          console.error('Gallery upload error response:', text);
          throw new Error('เซิร์ฟเวอร์ตอบกลับไม่ถูกต้องขณะอัปโหลดรูปภาพประกอบ');
        }
      }

      const newsData = {
        title: formState.title,
        image: mainImageUrl,
        content: formState.content,
        date: formState.date || new Date().toISOString().split('T')[0],
        gallery: [...existingGallery, ...newGalleryUrls]
      };

      const url = editingNews?.id ? `/api/news/${editingNews.id}` : '/api/news';
      const method = editingNews?.id ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newsData)
      });

      let responseData;
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        responseData = await res.json();
      } else {
        const text = await res.text();
        console.error('Non-JSON response:', text);
        throw new Error(`เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง (Status: ${res.status}). กรุณาลองใหม่อีกครั้งหรือติดต่อผู้ดูแลระบบ`);
      }

      if (res.ok) {
        fetchNews();
        setIsModalOpen(false);
        setEditingNews(null);
        setMainImageFile(null);
        setMainImagePreview(null);
        setGalleryFiles([]);
        setGalleryPreviews([]);
        setExistingGallery([]);
        Swal.fire({
          icon: 'success',
          title: 'สำเร็จ!',
          text: 'บันทึกข่าวประชาสัมพันธ์เรียบร้อยแล้ว',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        if (res.status === 401) {
          throw new Error('เซสชันของคุณหมดอายุ กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่อีกครั้ง');
        }
        throw new Error(responseData.message || 'ไม่สามารถบันทึกข้อมูลได้');
      }
    } catch (error: any) {
      console.error('Save error:', error);
      Swal.fire({
        icon: 'error',
        title: 'ผิดพลาด!',
        text: error.message || 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
        confirmButtonText: 'ตกลง',
        confirmButtonColor: '#ef4444'
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredNews = news.filter(n => 
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredNews.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredNews.length / itemsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">จัดการข่าวประชาสัมพันธ์</h2>
          <p className="text-slate-500">เพิ่ม แก้ไข และลบข่าวสารประชาสัมพันธ์ของหน่วยงาน</p>
        </div>
        <button 
          onClick={() => {
            setEditingNews(null);
            setMainImageFile(null);
            setMainImagePreview(null);
            setGalleryFiles([]);
            setGalleryPreviews([]);
            setExistingGallery([]);
            setFormState({
              title: '',
              date: (() => {
                const d = new Date();
                const tzOffset = d.getTimezoneOffset() * 60000;
                return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
              })(),
              content: ''
            });
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center space-x-2 px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 cursor-pointer"
        >
          <Plus className="h-5 w-5" />
          <span>เพิ่มข่าวใหม่</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="ค้นหาข่าวประชาสัมพันธ์..."
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-slate-600"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* News Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ข่าวประชาสัมพันธ์</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">วันที่ประกาศ</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">ยอดเข้าชม</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-slate-500">กำลังโหลดข้อมูล...</td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-slate-500">ไม่พบข้อมูลข่าวประชาสัมพันธ์</td>
                </tr>
              ) : currentItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-4">
                      <div className="w-16 h-12 bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center text-slate-400 shrink-0">
                        {item.image ? (
                          <img src={item.image} alt={item.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <Newspaper className="h-6 w-6" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">{item.title}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <div className="flex items-center text-sm text-slate-900 font-bold">
                        <Calendar className="h-4 w-4 mr-2 text-slate-400" />
                        {formatThaiDate(item.date)}
                      </div>
                      <div className="flex items-center text-xs text-slate-500 mt-1 ml-6">
                        <Clock className="h-3 w-3 mr-1.5" />
                        {formatThaiDateTime(item.date).split(' ').slice(-2).join(' ')}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
                      <Eye className="h-3.5 w-3.5 mr-1.5" />
                      {item.views || 0}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button 
                        onClick={() => window.open(`/news/${item.id}`, '_blank')}
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all cursor-pointer"
                        title="ดูตัวอย่างและพิมพ์"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => {
                          setEditingNews(item);
                          setMainImageFile(null);
                          setMainImagePreview(null);
                          setGalleryFiles([]);
                          setGalleryPreviews([]);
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
                          setExistingGallery(Array.isArray(gallery) ? gallery : []);
                          setFormState({
                            title: item.title,
                            date: (() => {
                              const d = new Date(item.date);
                              const tzOffset = d.getTimezoneOffset() * 60000;
                              return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
                            })(),
                            content: item.content
                          });
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                        title="แก้ไขข้อมูล"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {user?.role === 'Admin Central' && (
                        <button 
                          onClick={() => handleDelete(item.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                          title="ลบข่าว"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="px-6 py-4 bg-white border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2 text-sm text-slate-600">
            <span>แสดง</span>
            <select 
              className="px-2 py-1 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>รายการ จากทั้งหมด {filteredNews.length} รายการ</span>
          </div>

          <div className="flex items-center space-x-1">
            <button 
              onClick={() => paginate(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              ก่อนหน้า
            </button>
            
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => {
              if (
                number === 1 || 
                number === totalPages || 
                (number >= currentPage - 1 && number <= currentPage + 1)
              ) {
                return (
                  <button
                    key={number}
                    onClick={() => paginate(number)}
                    className={`w-10 h-10 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                      currentPage === number 
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' 
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {number}
                  </button>
                );
              } else if (
                number === currentPage - 2 || 
                number === currentPage + 2
              ) {
                return <span key={number} className="px-1 text-slate-400">...</span>;
              }
              return null;
            })}

            <button 
              onClick={() => paginate(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              ถัดไป
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          {/* Cropper Overlay */}
          {imageToCrop && (
            <div className="fixed inset-0 z-[70] bg-slate-900 flex flex-col items-center justify-center p-4">
              <div className="relative w-full max-w-4xl aspect-video bg-black rounded-2xl overflow-hidden">
                <Cropper
                  image={imageToCrop}
                  crop={crop}
                  zoom={zoom}
                  aspect={16 / 9}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                />
              </div>
              <div className="mt-6 flex space-x-4">
                <button 
                  onClick={() => setImageToCrop(null)}
                  className="px-6 py-2 bg-slate-700 text-white rounded-xl font-bold hover:bg-slate-600 transition-all"
                >
                  ยกเลิก
                </button>
                <button 
                  onClick={handleCropConfirm}
                  disabled={cropping || isProcessingImage}
                  className="px-8 py-2 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-900/20 flex items-center disabled:opacity-50"
                >
                  {cropping || isProcessingImage ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      กำลังประมวลผล...
                    </>
                  ) : (
                    'ยืนยันการครอป'
                  )}
                </button>
              </div>
              <div className="mt-4 w-full max-w-xs">
                <input 
                  type="range" 
                  min={1} 
                  max={3} 
                  step={0.1} 
                  value={zoom} 
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <p className="text-center text-slate-400 text-xs mt-2">เลื่อนเพื่อซูม</p>
              </div>
            </div>
          )}
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">
                {editingNews ? 'แก้ไขข่าวประชาสัมพันธ์' : 'เพิ่มข่าวประชาสัมพันธ์ใหม่'}
              </h3>
              <button 
                onClick={() => {
                  setIsModalOpen(false);
                  setMainImageFile(null);
                  setMainImagePreview(null);
                  setGalleryFiles([]);
                  setGalleryPreviews([]);
                  setExistingGallery([]);
                }} 
                className="p-2 text-slate-400 hover:bg-slate-100 rounded-full"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">หัวข้อข่าว</label>
                  <input 
                    name="title"
                    required
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="ระบุหัวข้อข่าว..."
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">วันที่ประกาศ</label>
                    <input 
                      name="date"
                      type="datetime-local"
                      required
                      value={formState.date}
                      onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">รูปภาพหน้าปก</label>
                    <div className="flex items-center space-x-4">
                      <div className="relative w-24 h-16 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center text-slate-400">
                        {mainImagePreview || editingNews?.image ? (
                          <img 
                            src={mainImagePreview || editingNews?.image} 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <ImageIcon className="h-6 w-6" />
                        )}
                        <label className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                          <Camera className="h-5 w-5 text-white" />
                          <input type="file" className="hidden" accept="image/*" onChange={handleMainImageSelect} />
                        </label>
                      </div>
                      <div className="text-xs text-slate-500">
                        <p>คลิกเพื่ออัปโหลดและครอปรูปภาพ</p>
                        <p>รองรับ JPG, PNG, WebP</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">เนื้อหาข่าว</label>
                  <textarea 
                    name="content"
                    required
                    value={formState.content}
                    onChange={(e) => setFormState({ ...formState, content: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 min-h-[120px]"
                    placeholder="ระบุรายละเอียดข่าวประชาสัมพันธ์..."
                  />
                </div>

                {/* Gallery Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-bold text-slate-700">รูปภาพประกอบข่าว (Gallery)</label>
                    <label className="flex items-center space-x-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer">
                      <Plus className="h-4 w-4" />
                      <span>เพิ่มรูปภาพ</span>
                      <input type="file" className="hidden" multiple accept="image/*" onChange={handleGallerySelect} />
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                    {/* Existing Gallery */}
                    {existingGallery && existingGallery.length > 0 && existingGallery.map((url, idx) => (
                      <div key={`exist-${idx}`} className="relative aspect-square bg-slate-100 rounded-lg overflow-hidden border border-slate-200 group">
                        <img 
                          src={url} 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                        <button 
                          type="button"
                          onClick={() => removeGalleryItem(idx, true)}
                          className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    
                    {/* New Previews */}
                    {galleryPreviews && galleryPreviews.length > 0 && galleryPreviews.map((url, idx) => (
                      <div key={`new-${idx}`} className="relative aspect-square bg-slate-100 rounded-lg overflow-hidden border border-emerald-200 group">
                        <img 
                          src={url} 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-emerald-500/10 pointer-events-none" />
                        <button 
                          type="button"
                          onClick={() => removeGalleryItem(idx, false)}
                          className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}

                    {/* Loading State */}
                    {compressingGallery && (
                      <div className="aspect-square bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-center">
                        <div className="w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}

                    {/* Add Button Placeholder */}
                    <label className="aspect-square border-2 border-dashed border-slate-200 rounded-lg flex flex-col items-center justify-center text-slate-400 hover:border-emerald-500 hover:text-emerald-500 transition-all cursor-pointer">
                      <Upload className="h-5 w-5" />
                      <span className="text-[10px] mt-1">อัปโหลด</span>
                      <input type="file" className="hidden" multiple accept="image/*" onChange={handleGallerySelect} />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button 
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-5 w-5" />
                  <span>{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
