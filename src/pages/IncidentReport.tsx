import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { AlertTriangle, Camera, Send, ChevronLeft, X, Home, Sparkles, RotateCcw, Loader2, Calendar, Clock, Search, School as SchoolIcon, Check, Printer } from 'lucide-react';
import { School } from '../types';
import { INCIDENT_STRUCTURE, PROVINCES, cn, analyzeIncidentKeywords } from '../lib/utils';
import Swal from 'sweetalert2';
import { motion, AnimatePresence } from 'motion/react';
import { useSettings } from '../contexts/SettingsContext';
import ImageCropper from '../components/ImageCropper';

import imageCompression from 'browser-image-compression';

export default function IncidentReport() {
  const { settings } = useSettings();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolSearch, setSchoolSearch] = useState('');
  const [isSchoolDropdownOpen, setIsSchoolDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [submittedData, setSubmittedData] = useState<any>(null);
  const [images, setImages] = useState<{ blob: Blob; preview: string; name: string }[]>([]);
  const [croppingImage, setCroppingImage] = useState<{ url: string; name: string } | null>(null);

  const imagesRef = React.useRef(images);
  const croppingImageRef = React.useRef(croppingImage);

  useEffect(() => {
    imagesRef.current = images;
    croppingImageRef.current = croppingImage;
  }, [images, croppingImage]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      imagesRef.current.forEach(img => URL.revokeObjectURL(img.preview));
      if (croppingImageRef.current && croppingImageRef.current.url.startsWith('blob:')) {
        URL.revokeObjectURL(croppingImageRef.current.url);
      }
    };
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (images.length >= 3) {
      Swal.fire('แจ้งเตือน', 'สามารถอัพโหลดได้สูงสุด 3 รูป', 'warning');
      return;
    }

    // Show cropper immediately using object URL for better performance
    const objectUrl = URL.createObjectURL(file);
    setCroppingImage({ url: objectUrl, name: file.name });
    
    // Reset input
    e.target.value = '';
  };

  const onCropComplete = (croppedBlob: Blob) => {
    if (!croppingImage) return;
    const preview = URL.createObjectURL(croppedBlob);
    setImages(prev => [...prev, { blob: croppedBlob, preview, name: croppingImage.name }]);
    if (croppingImage.url.startsWith('blob:')) {
      URL.revokeObjectURL(croppingImage.url);
    }
    setCroppingImage(null);
  };

  const handleCancelCrop = () => {
    if (croppingImage && croppingImage.url.startsWith('blob:')) {
      URL.revokeObjectURL(croppingImage.url);
    }
    setCroppingImage(null);
  };

  const removeImage = (index: number) => {
    setImages(prev => {
      const newImages = [...prev];
      URL.revokeObjectURL(newImages[index].preview);
      newImages.splice(index, 1);
      return newImages;
    });
  };

  const [formData, setFormData] = useState({
    school_id: searchParams.get('school_id') || '',
    category: '',
    subcategory: '',
    involved_person: searchParams.get('victim') || 'นักเรียน',
    description: '',
    incident_date: new Date().toISOString().split('T')[0],
    incident_time: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false }).replace(':', ':'),
    reporter_name: '',
    reporter_phone: '',
    image_url: ''
  });

  const selectedSchool = schools.find(s => String(s.id) === formData.school_id);
  const schoolTypeFilter = searchParams.get('type');

  const filteredSchools = schools.filter(s => {
    const matchesType = !schoolTypeFilter || s.type === schoolTypeFilter;
    const matchesSearch = !schoolSearch || s.school_name.toLowerCase().includes(schoolSearch.toLowerCase()) || (s.province && s.province.toLowerCase().includes(schoolSearch.toLowerCase()));
    return matchesType && matchesSearch;
  });

  // Automatic Analysis (Keyword-based)
  useEffect(() => {
    if (!formData.description || formData.category) return;

    const timer = setTimeout(() => {
      const result = analyzeIncidentKeywords(formData.description);
      if (result) {
        setFormData(prev => ({
          ...prev,
          category: result.category,
          subcategory: result.subcategory
        }));
        
        // Optional: Show a small toast or indicator
        const Toast = Swal.mixin({
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
        Toast.fire({
          icon: 'success',
          title: 'วิเคราะห์ประเภทอัตโนมัติสำเร็จ'
        });
      }
    }, 1000); // 1s debounce

    return () => clearTimeout(timer);
  }, [formData.description, formData.category]);

  useEffect(() => {
    fetch('/api/schools')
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
          setSchools(data);
        }
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const imageUrls: string[] = [];
      
      for (const img of images) {
        const uploadFormData = new FormData();
        // Convert blob to file for upload
        let file = new File([img.blob], `incident_${Date.now()}.jpg`, { type: 'image/jpeg' });
        
        // Compress the image before uploading
        const options = {
          maxSizeMB: 1,
          maxWidthOrHeight: 1200,
          useWebWorker: true
        };
        try {
          file = await imageCompression(file, options);
        } catch (error) {
          console.error("Error compressing image:", error);
        }

        uploadFormData.append('image', file);
        uploadFormData.append('bucket', 'images');
        
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: uploadFormData
        });
        
        const contentType = uploadRes.headers.get('content-type');
        let uploadData;
        if (contentType && contentType.includes('application/json')) {
          uploadData = await uploadRes.json();
        } else {
          const text = await uploadRes.text();
          console.error('Upload error response:', text);
          throw new Error('เซิร์ฟเวอร์ตอบกลับไม่ถูกต้องขณะอัปโหลดรูปภาพ');
        }

        if (uploadRes.ok && uploadData.success) {
          imageUrls.push(uploadData.imageUrl);
        } else {
          throw new Error(uploadData.message || 'ไม่สามารถอัปโหลดรูปภาพได้');
        }
      }

      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` // Ensure token is sent if needed
        },
        body: JSON.stringify({ 
          ...formData, 
          school_id: Number(formData.school_id),
          incident_date: `${formData.incident_date} ${formData.incident_time}`,
          image_url: imageUrls.join(',') // Store as comma-separated string
        })
      });

      if (res.ok) {
        const result = await res.json();
        setSubmittedData({
          ...formData,
          id: result.id || 'INC-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
          school_name: selectedSchool?.school_name,
          province: selectedSchool?.province,
          image_urls: imageUrls
        });
        
        window.scrollTo(0, 0);
        
        Swal.fire({
          title: 'ส่งรายงานสำเร็จ',
          text: 'ระบบได้รับข้อมูลเหตุการณ์ของท่านแล้ว',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false
        });
      } else {
        const contentType = res.headers.get('content-type');
        let errorMessage = 'ไม่สามารถส่งรายงานได้';
        if (contentType && contentType.includes('application/json')) {
          const errorData = await res.json();
          errorMessage = errorData.message || errorMessage;
        } else {
          const text = await res.text();
          console.error('Incident report error response:', text);
        }
        throw new Error(errorMessage);
      }
    } catch (error: any) {
      Swal.fire('เกิดข้อผิดพลาด', error.message || 'ไม่สามารถส่งรายงานได้ในขณะนี้', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (submittedData) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl border border-slate-100 shadow-2xl overflow-hidden"
        >
          <div className="bg-emerald-600 p-8 text-white text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-3xl font-black mb-2">ส่งรายงานสำเร็จ</h1>
            <p className="text-emerald-50">รหัสอ้างอิง: {submittedData.id}</p>
          </div>

          <div className="p-8 space-y-8" id="receipt-content">
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">สถานศึกษา</p>
                <p className="text-lg font-bold text-slate-800">{submittedData.school_name}</p>
                <p className="text-sm text-slate-500">{submittedData.province}</p>
              </div>
              <div className="space-y-1 text-right">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">วันเวลาที่เกิดเหตุ</p>
                <p className="text-lg font-bold text-slate-800">
                  {new Date(submittedData.incident_date).toLocaleDateString('th-TH', { 
                    year: 'numeric', month: 'long', day: 'numeric' 
                  })}
                </p>
                <p className="text-sm text-slate-500">{submittedData.incident_time} น.</p>
              </div>
            </div>

            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-100 text-red-600 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">ประเภทเหตุการณ์</p>
                  <p className="text-lg font-bold text-slate-800">{submittedData.category} - {submittedData.subcategory}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">รายละเอียด</p>
                <p className="text-slate-700 leading-relaxed">{submittedData.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">ผู้แจ้งเหตุ</p>
                <p className="text-base font-bold text-slate-800">{submittedData.reporter_name}</p>
              </div>
              <div className="space-y-1 text-right">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">เบอร์โทรศัพท์</p>
                <p className="text-base font-bold text-slate-800">{submittedData.reporter_phone}</p>
              </div>
            </div>

            {submittedData.image_urls && submittedData.image_urls.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">ภาพประกอบ</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {submittedData.image_urls.map((url: string, index: number) => (
                    <div key={index} className="aspect-square rounded-xl overflow-hidden border border-slate-200">
                      <img 
                        src={url} 
                        alt={`ภาพประกอบ ${index + 1}`} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-8 border-t border-slate-100 flex flex-col sm:flex-row gap-4">
              <button 
                onClick={() => navigate('/')}
                className="w-full flex items-center justify-center gap-2 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
              >
                <Home className="h-5 w-5" />
                <span>กลับหน้าหลัก</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>ย้อนกลับ</span>
        </button>
        <Link to="/" className="flex items-center space-x-2 text-emerald-600 hover:text-emerald-700 font-bold transition-colors">
          <Home className="h-5 w-5" />
          <span>กลับหน้าแรก</span>
        </Link>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden"
      >
        <div className="bg-red-600 p-8 text-white">
          <div className="flex items-center space-x-4 mb-2">
            <AlertTriangle className="h-8 w-8" />
            <h1 className="text-2xl font-bold">รายงานเหตุการณ์ไม่ปลอดภัย</h1>
          </div>
          <p className="text-red-100 font-light">กรุณากรอกข้อมูลตามความเป็นจริงเพื่อให้เจ้าหน้าที่เข้าช่วยเหลือได้อย่างรวดเร็ว</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-2 relative">
            <label className="text-sm font-bold text-slate-700">สถานศึกษา *</label>
            
            {schoolTypeFilter && (
              <div className="mb-2 flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                  กำลังกรอง: {schoolTypeFilter}
                </span>
                <button 
                  type="button"
                  onClick={() => navigate('/report-incident')}
                  className="text-[10px] font-bold text-slate-400 hover:text-red-500 transition-colors"
                >
                  ล้างการกรอง
                </button>
              </div>
            )}

            <div className="relative">
              <div 
                onClick={() => !searchParams.get('school_id') && setIsSchoolDropdownOpen(!isSchoolDropdownOpen)}
                className={cn(
                  "w-full px-4 py-3 rounded-xl border border-slate-200 flex items-center justify-between cursor-pointer transition-all",
                  isSchoolDropdownOpen ? "ring-2 ring-red-500 border-red-500" : "hover:border-slate-300",
                  searchParams.get('school_id') && "bg-slate-50 text-slate-500 cursor-not-allowed"
                )}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <SchoolIcon className={cn("h-5 w-5 shrink-0", selectedSchool ? "text-red-500" : "text-slate-400")} />
                  <span className={cn("truncate", !selectedSchool && "text-slate-400")}>
                    {selectedSchool ? `${selectedSchool.school_name} (${selectedSchool.province})` : 'ค้นหาและเลือกโรงเรียน...'}
                  </span>
                </div>
                {!searchParams.get('school_id') && (
                  <ChevronLeft className={cn("h-5 w-5 text-slate-400 transition-transform", isSchoolDropdownOpen ? "rotate-90" : "-rotate-90")} />
                )}
              </div>

              <AnimatePresence>
                {isSchoolDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-[60]" 
                      onClick={() => setIsSchoolDropdownOpen(false)} 
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl z-[70] overflow-hidden"
                    >
                      <div className="p-3 border-b border-slate-100 bg-slate-50">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            type="text"
                            placeholder="พิมพ์ชื่อโรงเรียนหรือจังหวัด..."
                            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                            value={schoolSearch}
                            onChange={(e) => setSchoolSearch(e.target.value)}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                      <div className="max-h-[300px] overflow-y-auto p-2">
                        {filteredSchools.length > 0 ? (
                          filteredSchools.map((school) => (
                            <button
                              key={school.id}
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, school_id: String(school.id) });
                                setIsSchoolDropdownOpen(false);
                                setSchoolSearch('');
                              }}
                              className={cn(
                                "w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all mb-1",
                                String(school.id) === formData.school_id 
                                  ? "bg-red-50 text-red-700" 
                                  : "hover:bg-slate-50 text-slate-700"
                              )}
                            >
                              <div className="flex flex-col">
                                <span className="font-bold text-sm">{school.school_name}</span>
                                <span className="text-[10px] opacity-70">{school.type} • {school.province}</span>
                              </div>
                              {String(school.id) === formData.school_id && (
                                <Check className="h-4 w-4 text-red-600" />
                              )}
                            </button>
                          ))
                        ) : (
                          <div className="py-8 text-center">
                            <SchoolIcon className="h-8 w-8 text-slate-200 mx-auto mb-2" />
                            <p className="text-xs text-slate-400">ไม่พบข้อมูลโรงเรียน</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
            <input type="hidden" required value={formData.school_id} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-red-500" />
                <span>วันที่เกิดเหตุ *</span>
              </label>
              <input
                required
                type="date"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all bg-slate-50/50"
                value={formData.incident_date}
                onChange={(e) => setFormData({ ...formData, incident_date: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <Clock className="h-4 w-4 text-red-500" />
                <span>เวลาที่เกิดเหตุ *</span>
              </label>
              <input
                required
                type="time"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all bg-slate-50/50"
                value={formData.incident_time}
                onChange={(e) => setFormData({ ...formData, incident_time: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex justify-between items-center h-8">
                <label className="text-sm font-bold text-slate-700">ประเภทภัย *</label>
                {formData.category && (
                  <motion.button
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: '', subcategory: '' })}
                    className="flex items-center space-x-1.5 text-[11px] font-black text-red-600 hover:text-white transition-all bg-red-50 hover:bg-red-600 px-3 py-1 rounded-full border border-red-200 shadow-sm"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="uppercase tracking-tighter">รีเซตประเภทภัย</span>
                  </motion.button>
                )}
              </div>
              <select
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value, subcategory: '' })}
              >
                <option value="">เลือกประเภท</option>
                {INCIDENT_STRUCTURE.map(i => <option key={i.category} value={i.category}>{i.category}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center h-8">
                <label className="text-sm font-bold text-slate-700">ประเภทย่อย *</label>
              </div>
              <select
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all disabled:bg-slate-50 disabled:text-slate-400"
                value={formData.subcategory}
                disabled={!formData.category}
                onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
              >
                <option value="">เลือกประเภทย่อย</option>
                {INCIDENT_STRUCTURE.find(i => i.category === formData.category)?.subcategories.map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-bold text-slate-700">เหตุการณ์เกิดขึ้นกับ *</label>
            <div className="flex flex-wrap gap-4">
              {['นักเรียน', 'ครูและบุคลากร', 'สถานศึกษา'].map((option) => (
                <label key={option} className="flex items-center space-x-2 cursor-pointer group bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50 transition-all">
                  <input
                    type="radio"
                    name="involved_person"
                    value={option}
                    checked={formData.involved_person === option}
                    onChange={(e) => setFormData({ ...formData, involved_person: e.target.value })}
                    className="w-4 h-4 text-red-600 focus:ring-red-500 border-slate-300"
                  />
                  <span className={cn(
                    "text-sm font-medium transition-colors",
                    formData.involved_person === option ? "text-red-600" : "text-slate-600"
                  )}>
                    {option}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-1">
              <label className="text-base font-black text-slate-800 flex items-center space-x-2">
                <span className="w-1.5 h-6 bg-red-600 rounded-full"></span>
                <span>รายละเอียดเหตุการณ์ *</span>
              </label>
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center space-x-3 bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500 px-5 py-2.5 rounded-2xl shadow-xl shadow-emerald-200/50 border border-white/20 relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <Sparkles className="h-5 w-5 text-white animate-pulse" />
                <div className="flex flex-col">
                  <span className="text-[12px] font-black text-white uppercase tracking-widest leading-none mb-0.5">
                    AI Smart Analysis
                  </span>
                  <span className="text-[10px] font-medium text-emerald-50 leading-none">
                    ระบบวิเคราะห์ข้อมูลอัตโนมัติ
                  </span>
                </div>
              </motion.div>
            </div>
            <textarea
              required
              rows={5}
              placeholder="กรุณาบรรยายเหตุการณ์ที่เกิดขึ้นโดยละเอียด เช่น 'พบนักเรียนทะเลาะวิวาทบริเวณหลังโรงเรียน' หรือ 'มีบุคคลภายนอกบุกรุกเข้ามาในพื้นที่' เพื่อให้ AI ช่วยจำแนกประเภทภัยให้ท่าน..."
              className="w-full px-5 py-4 rounded-2xl border-2 border-slate-100 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 outline-none transition-all text-slate-700 placeholder:text-slate-400 text-lg leading-relaxed shadow-inner bg-slate-50/50"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="space-y-4">
            <label className="text-sm font-bold text-slate-700">รูปภาพประกอบ (สูงสุด 3 รูป)</label>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <AnimatePresence>
                {images.map((img, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 group"
                  >
                    <img 
                      src={img.preview} 
                      alt={`Preview ${idx}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-black/50 p-1 text-center">
                      <span className="text-[10px] text-white truncate block px-1">{img.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>

              {images.length < 3 && (
                <label className="flex flex-col items-center justify-center aspect-[4/3] border-2 border-slate-200 border-dashed rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-all">
                  <div className="flex flex-col items-center justify-center">
                    <Camera className="w-6 h-6 mb-2 text-slate-400" />
                    <p className="text-xs text-slate-500">เพิ่มรูปภาพ</p>
                  </div>
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleImageSelect}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">ชื่อผู้แจ้ง *</label>
              <input
                required
                type="text"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                value={formData.reporter_name}
                onChange={(e) => setFormData({ ...formData, reporter_name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">เบอร์โทรศัพท์ติดต่อ *</label>
              <input
                required
                type="tel"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                value={formData.reporter_phone}
                onChange={(e) => setFormData({ ...formData, reporter_phone: e.target.value })}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center space-x-3 bg-gradient-to-r from-red-600 to-red-700 text-white py-4 rounded-2xl font-black text-xl hover:from-red-700 hover:to-red-800 transition-all shadow-xl shadow-red-200 disabled:opacity-70 disabled:cursor-not-allowed group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <Send className="h-6 w-6 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            )}
            <span className="tracking-wide">
              {loading ? 'กำลังส่งรายงานความปลอดภัย...' : 'ส่งรายงานเหตุการณ์'}
            </span>
          </button>
        </form>
      </motion.div>

      <AnimatePresence>
        {croppingImage && (
          <ImageCropper 
            image={croppingImage.url}
            onCropComplete={onCropComplete}
            onCancel={handleCancelCrop}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
