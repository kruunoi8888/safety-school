import React, { useEffect, useState, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  FileText,
  Calendar,
  ChevronLeft,
  ChevronRight,
  X,
  Save,
  ExternalLink,
  Download,
  Camera,
  Loader2,
  Check,
  Eye,
  AlertTriangle,
  Printer,
  Clock
} from 'lucide-react';
import Swal from 'sweetalert2';
import imageCompression from 'browser-image-compression';
import Cropper from 'react-easy-crop';
import getCroppedImg from '../../utils/cropImage';
import { useSettings } from '../../contexts/SettingsContext';
import { formatThaiDate, formatThaiDateTime } from '../../lib/utils';
import { downloadFile } from '../../utils/download';

interface DocumentItem {
  id: number;
  title: string;
  file_url: string;
  image_url?: string;
  date: string;
  created_at?: string;
}

export default function ManageDocuments() {
  const { user, token } = useSettings();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Partial<DocumentItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Cropper state
  const [cropImage, setCropImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Form state
  const [formState, setFormState] = useState({
    title: '',
    date: '',
    file_url: ''
  });

  useEffect(() => {
    if (token) {
      fetchDocuments();
    }
  }, [token]);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/documents', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!res.ok) {
        setDocuments([]);
        setLoading(false);
        return;
      }

      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) setDocuments(data);
      } else {
        setDocuments([]);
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
          const res = await fetch(`/api/documents/${id}`, { 
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (res.ok) {
            setDocuments(documents.filter(d => d.id !== id));
            Swal.fire({
              title: 'ลบสำเร็จ!',
              text: 'เอกสารที่เกี่ยวข้องถูกลบแล้ว',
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

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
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
      setCropImage(reader.result as string);
      setIsCropping(true);
    });
    reader.readAsDataURL(fileToProcess);
  };

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCropSave = async () => {
    if (!cropImage || !croppedAreaPixels) return;

    try {
      setIsProcessingImage(true);
      // Use targetSize to resize directly on canvas for better quality/performance
      const croppedImageDataUrl = await getCroppedImg(cropImage, croppedAreaPixels, 0, { horizontal: false, vertical: false }, 512);
      if (!croppedImageDataUrl) {
        setIsProcessingImage(false);
        return;
      }

      // Convert dataURL to Blob
      const res = await fetch(croppedImageDataUrl);
      const blob = await res.blob();
      const file = new File([blob], 'document-icon.jpg', { type: 'image/jpeg' });
      
      const options = {
        maxSizeMB: 0.1, // Target 100KB for icons
        maxWidthOrHeight: 512,
        useWebWorker: true
      };
      const compressedFile = await imageCompression(file, options);
      
      setImageFile(compressedFile);
      setImagePreview(URL.createObjectURL(compressedFile));
      setIsCropping(false);
      setCropImage(null);
    } catch (error) {
      console.error('Crop error:', error);
      Swal.fire('ผิดพลาด', 'ไม่สามารถประมวลผลรูปภาพได้ กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData(e.currentTarget);

    try {
      let imageUrl = editingDoc?.image_url || '';

      if (imageFile) {
        const uploadFormData = new FormData();
        uploadFormData.append('image', imageFile);
        uploadFormData.append('bucket', 'documents');
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: uploadFormData
        });
        
        const contentType = uploadRes.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const uploadData = await uploadRes.json();
          if (uploadRes.ok && uploadData.success) {
            imageUrl = uploadData.imageUrl;
          } else {
            throw new Error(uploadData.message || 'ไม่สามารถอัปโหลดรูปภาพได้');
          }
        } else {
          const errorText = await uploadRes.text();
          console.error('Upload error response:', errorText);
          throw new Error(`เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง (Status: ${uploadRes.status}) กรุณาลองใหม่อีกครั้ง`);
        }
      }

      const docData = {
        title: formState.title,
        file_url: formState.file_url,
        image_url: imageUrl,
        date: formState.date || new Date().toISOString().split('T')[0],
      };

      const url = editingDoc?.id ? `/api/documents/${editingDoc.id}` : '/api/documents';
      const method = editingDoc?.id ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(docData)
      });

      if (res.ok) {
        fetchDocuments();
        setIsModalOpen(false);
        setEditingDoc(null);
        setImageFile(null);
        setImagePreview(null);
        Swal.fire({
          title: 'สำเร็จ!',
          text: 'บันทึกเอกสารเรียบร้อยแล้ว',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        const errorData = await res.json();
        throw new Error(errorData.message || 'ไม่สามารถบันทึกข้อมูลได้');
      }
    } catch (error: any) {
      Swal.fire('ผิดพลาด!', error.message || 'ไม่สามารถบันทึกข้อมูลได้', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredDocs = documents.filter(d => 
    d.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredDocs.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredDocs.length / itemsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">จัดการเอกสารที่เกี่ยวข้อง</h2>
          <p className="text-slate-500">เพิ่ม แก้ไข และลบเอกสารดาวน์โหลดสำหรับผู้ใช้งาน</p>
        </div>
        <button 
          onClick={() => {
            setEditingDoc(null);
            setFormState({
              title: '',
              date: new Date().toISOString().split('T')[0],
              file_url: ''
            });
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center space-x-2 px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 cursor-pointer"
        >
          <Plus className="h-5 w-5" />
          <span>เพิ่มเอกสารใหม่</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="ค้นหาชื่อเอกสาร..."
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-slate-600"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Documents Table */}
      {documents.length > 0 && documents.every(d => d.image_url === undefined || d.image_url === '') && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold">ตรวจพบข้อผิดพลาดในระบบฐานข้อมูล</p>
            <p className="mt-1">ระบบไม่สามารถดึงข้อมูลรูปภาพเอกสารได้ เนื่องจากขาดคอลัมน์ <code className="bg-amber-100 px-1 rounded">image_url</code> ในตาราง <code className="bg-amber-100 px-1 rounded">documents</code></p>
            <p className="mt-2 font-bold underline">วิธีแก้ไข:</p>
            <ol className="list-decimal ml-4 mt-1 space-y-1">
              <li>เปิด Supabase SQL Editor</li>
              <li>รันคำสั่ง: <code className="bg-amber-100 px-2 py-0.5 rounded font-mono text-xs">ALTER TABLE documents ADD COLUMN image_url TEXT;</code></li>
              <li>รีเฟรชหน้านี้และลองอัปโหลดรูปภาพใหม่อีกครั้ง</li>
            </ol>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ตัวอย่าง</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ชื่อเอกสาร</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">วันที่อัปโหลด</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">กำลังโหลดข้อมูล...</td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">ไม่พบข้อมูลเอกสาร</td>
                </tr>
              ) : currentItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="w-16 h-20 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 shrink-0 overflow-hidden border border-slate-200 shadow-sm group relative cursor-zoom-in"
                         onClick={() => {
                           Swal.fire({
                             title: item.title,
                             imageUrl: item.image_url || 'https://placehold.co/400x600?text=No+Preview',
                             imageAlt: item.title,
                             showCloseButton: true,
                             showConfirmButton: false,
                             width: 'auto'
                           });
                         }}
                    >
                      {item.image_url ? (
                        <img src={item.image_url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="flex flex-col items-center">
                          <FileText className="h-8 w-8 mb-1 opacity-20" />
                          <span className="text-[8px] font-bold uppercase opacity-30">No Preview</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Eye className="h-5 w-5 text-white" />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{item.title}</p>
                      <div className="flex items-center space-x-3 mt-1">
                        <a 
                          href={item.file_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[10px] text-emerald-600 hover:underline flex items-center font-medium"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          เปิดดู
                        </a>
                        <button 
                          onClick={() => window.open(item.file_url, '_blank')}
                          className="text-[10px] text-slate-500 hover:text-slate-700 hover:underline flex items-center font-medium cursor-pointer"
                        >
                          <Printer className="h-3 w-3 mr-1" />
                          พิมพ์
                        </button>
                        <button 
                          onClick={() => downloadFile(item.file_url, item.title)}
                          className="text-[10px] text-slate-500 hover:text-slate-700 hover:underline flex items-center font-medium cursor-pointer"
                        >
                          <Download className="h-3 w-3 mr-1" />
                          ดาวน์โหลด
                        </button>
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
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button 
                        onClick={() => {
                          setEditingDoc(item);
                          setFormState({
                            title: item.title,
                            date: new Date(item.date).toISOString().split('T')[0],
                            file_url: item.file_url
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
                          title="ลบเอกสาร"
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
            <span>รายการ จากทั้งหมด {filteredDocs.length} รายการ</span>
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
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {isCropping && cropImage ? (
              <div className="flex flex-col h-[500px]">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="text-xl font-bold text-slate-900">ปรับแต่งรูปภาพ</h3>
                  <button 
                    onClick={() => {
                      setIsCropping(false);
                      setCropImage(null);
                    }} 
                    className="p-2 text-slate-400 hover:bg-slate-100 rounded-full"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <div className="flex-1 relative bg-slate-900">
                  <Cropper
                    image={cropImage}
                    crop={crop}
                    zoom={zoom}
                    aspect={210 / 297}
                    onCropChange={setCrop}
                    onCropComplete={onCropComplete}
                    onZoomChange={setZoom}
                  />
                </div>
                <div className="p-6 border-t border-slate-100 flex items-center justify-between bg-white">
                  <div className="flex items-center space-x-4 flex-1 max-w-xs">
                    <span className="text-sm font-bold text-slate-600">ซูม</span>
                    <input
                      type="range"
                      value={zoom}
                      min={1}
                      max={3}
                      step={0.1}
                      aria-labelledby="Zoom"
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                  </div>
                  <button
                    onClick={handleCropSave}
                    disabled={isProcessingImage}
                    className="flex items-center space-x-2 px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50"
                  >
                    {isProcessingImage ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Check className="h-5 w-5" />
                    )}
                    <span>{isProcessingImage ? 'กำลังประมวลผล...' : 'ตกลง'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="text-xl font-bold text-slate-900">
                    {editingDoc ? 'แก้ไขเอกสารที่เกี่ยวข้อง' : 'เพิ่มเอกสารใหม่'}
                  </h3>
                  <button 
                    onClick={() => {
                      setIsModalOpen(false);
                      setImageFile(null);
                      setImagePreview(null);
                    }} 
                    className="p-2 text-slate-400 hover:bg-slate-100 rounded-full"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <form onSubmit={handleSave} className="p-6 space-y-6">
                  <div className="space-y-4">
                    <div className="flex flex-col md:flex-row gap-6">
                      {/* Image Upload */}
                      <div className="shrink-0">
                        <label className="text-sm font-bold text-slate-700 mb-2 block">ภาพไอคอนเอกสาร</label>
                        <div className="relative group">
                          <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden transition-all group-hover:border-emerald-500">
                            {imagePreview || editingDoc?.image_url ? (
                              <img 
                                src={imagePreview || editingDoc?.image_url} 
                                alt="Preview" 
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <FileText className="h-8 w-8 text-slate-300" />
                            )}
                            <label className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                              <Camera className="h-6 w-6" />
                              <input 
                                type="file" 
                                className="hidden" 
                                accept="image/*"
                                onChange={handleImageChange}
                              />
                            </label>
                          </div>
                          {(imagePreview || editingDoc?.image_url) && (
                            <button
                              type="button"
                              onClick={() => {
                                setImageFile(null);
                                setImagePreview(null);
                                if (editingDoc) {
                                  setEditingDoc({ ...editingDoc, image_url: '' });
                                }
                              }}
                              className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full shadow-md hover:bg-red-600 transition-all"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-2 text-center">แนะนำขนาด 256x256px</p>
                      </div>

                      <div className="flex-1 space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-slate-700">ชื่อเอกสาร</label>
                          <input 
                            name="title"
                            required
                            value={formState.title}
                            onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                            placeholder="ระบุชื่อเอกสาร..."
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-slate-700">วันที่อัปโหลด</label>
                          <input 
                            name="date"
                            type="date"
                            required
                            value={formState.date}
                            onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">URL ไฟล์เอกสาร (PDF, Word, etc.)</label>
                      <input 
                        name="file_url"
                        required
                        value={formState.file_url}
                        onChange={(e) => setFormState({ ...formState, file_url: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                        placeholder="https://example.com/document.pdf"
                      />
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
                      {saving ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <Save className="h-5 w-5" />
                      )}
                      <span>{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
