import React, { useState, useCallback, useEffect } from 'react';
import { useSettings } from '../../contexts/SettingsContext';
import { Save, Building2, MapPin, Phone, Mail, Image as ImageIcon, Upload, X, Newspaper, FileText, ChevronRight, Layout, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import Cropper from 'react-easy-crop';
import getCroppedImg from '../../utils/cropImage';
import imageCompression from 'browser-image-compression';

export default function SystemSettings() {
  const { settings, updateSettings } = useSettings();
  const [formData, setFormData] = useState({
    orgNameTh: settings.orgNameTh,
    orgNameEn: settings.orgNameEn,
    address: settings.address,
    phone: settings.phone,
    orgEmail: settings.orgEmail,
    logoUrl: settings.logoUrl,
    bannerUrl: settings.bannerUrl,
    bannerTitle: settings.bannerTitle,
    bannerSubtitle: settings.bannerSubtitle,
    bannerTitleColor: settings.bannerTitleColor,
    bannerSubtitleColor: settings.bannerSubtitleColor,
    bannerTextColor: settings.bannerTextColor,
    bannerOverlayColor: settings.bannerOverlayColor,
    footerBgColor: settings.footerBgColor,
    primaryFont: settings.primaryFont,
    bodyBgColor: settings.bodyBgColor,
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFormData({
      orgNameTh: settings.orgNameTh,
      orgNameEn: settings.orgNameEn,
      address: settings.address,
      phone: settings.phone,
      orgEmail: settings.orgEmail,
      logoUrl: settings.logoUrl,
      bannerUrl: settings.bannerUrl,
      bannerTitle: settings.bannerTitle,
      bannerSubtitle: settings.bannerSubtitle,
      bannerTitleColor: settings.bannerTitleColor,
      bannerSubtitleColor: settings.bannerSubtitleColor,
      bannerTextColor: settings.bannerTextColor,
      bannerOverlayColor: settings.bannerOverlayColor,
      footerBgColor: settings.footerBgColor,
      primaryFont: settings.primaryFont,
      bodyBgColor: settings.bodyBgColor,
    });
  }, [settings]);

  const parseRgba = (rgba: string) => {
    const match = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!match) return { hex: '#000000', alpha: 1 };
    const r = parseInt(match[1]);
    const g = parseInt(match[2]);
    const b = parseInt(match[3]);
    const a = match[4] ? parseFloat(match[4]) : 1;
    const hex = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    return { hex, alpha: a };
  };

  const toRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const overlayValues = parseRgba(formData.bannerOverlayColor);

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadType, setUploadType] = useState<'logo' | 'banner'>('logo');
  
  // Cropper states
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [showCropper, setShowCropper] = useState(false);
  const [makeTransparent, setMakeTransparent] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      updateSettings(formData);
      Swal.fire({
        title: 'บันทึกสำเร็จ!',
        text: 'ข้อมูลระบบถูกอัปเดตแล้ว',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      Swal.fire('ผิดพลาด!', 'ไม่สามารถบันทึกการตั้งค่าได้', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'banner') => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setUploadType(type);
      let imageDataUrl = await readFile(file);
      setImageSrc(imageDataUrl);
      setShowCropper(true);
    }
  };

  const readFile = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result as string), false);
      reader.readAsDataURL(file);
    });
  };

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const showCroppedImage = async () => {
    try {
      setUploadingLogo(true);
      const croppedImage = await getCroppedImg(
        imageSrc as string,
        croppedAreaPixels as any,
        0,
        { horizontal: false, vertical: false },
        uploadType === 'logo' ? 256 : 1920,
        uploadType === 'logo' ? makeTransparent : false
      );
      
      if (croppedImage) {
        // Convert dataURL to File
        const res_blob = await fetch(croppedImage);
        let blob = await res_blob.blob();
        
        // Compress if it's a banner and too large
        if (uploadType === 'banner' && blob.size > 1024 * 1024) {
          const options = {
            maxSizeMB: 1,
            maxWidthOrHeight: 1920,
            useWebWorker: true
          };
          blob = await imageCompression(blob as File, options);
        }

        const fileName = uploadType === 'logo' ? 'logo.png' : 'banner.jpg';
        const file = new File([blob], fileName, { type: uploadType === 'logo' ? 'image/png' : 'image/jpeg' });

        const uploadFormData = new FormData();
        uploadFormData.append('image', file);
        uploadFormData.append('bucket', 'images');

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: uploadFormData
        });

        const safeJson = async (r: Response) => {
          const contentType = r.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            return r.json();
          }
          return null;
        };

        const data = await safeJson(res);
        if (!res.ok || !data || !data.success) throw new Error(data?.message || 'Upload failed');
        
        if (uploadType === 'logo') {
          setFormData(prev => ({ ...prev, logoUrl: data.imageUrl }));
        } else {
          setFormData(prev => ({ ...prev, bannerUrl: data.imageUrl }));
        }
        setShowCropper(false);
        setImageSrc(null);
      }
    } catch (e: any) {
      console.error(e);
      Swal.fire('ผิดพลาด!', e.message || `ไม่สามารถอัปโหลด${uploadType === 'logo' ? 'โลโก้' : 'แบนเนอร์'}ได้`, 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8 pb-12">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">ตั้งค่าระบบ</h2>
        <p className="text-slate-500">จัดการข้อมูลองค์กร โลโก้ และข้อมูลการติดต่อ</p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        
        <div className="grid grid-cols-1 gap-8">
          {/* Logo Upload */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center space-x-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
                <ImageIcon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">โลโก้องค์กร</h3>
                <p className="text-xs text-slate-500">อัปโหลดและปรับแต่งโลโก้</p>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col items-center justify-center space-y-4">
              {formData.logoUrl ? (
                <div className="relative group">
                  <div className="w-32 h-32 flex items-center justify-center p-4 bg-white rounded-full border border-slate-200 shadow-inner overflow-hidden">
                    <img src={formData.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, logoUrl: '' })}
                    className="absolute top-0 right-0 bg-rose-500 text-white p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all hover:scale-110 z-10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="w-32 h-32 rounded-full border-2 border-dashed border-slate-300 flex flex-col items-center justify-center bg-slate-50 text-slate-400">
                  <ImageIcon className="h-8 w-8 mb-2" />
                  <span className="text-xs font-medium">ไม่มีโลโก้</span>
                </div>
              )}
              
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => onFileChange(e, 'logo')}
                  className="hidden"
                  id="logo-upload"
                />
                <label
                  htmlFor="logo-upload"
                  className={`cursor-pointer px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold text-sm hover:bg-indigo-100 transition-colors flex items-center ${uploadingLogo ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  {uploadingLogo && uploadType === 'logo' ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  {uploadingLogo && uploadType === 'logo' ? 'กำลังอัปโหลด...' : 'อัปโหลดโลโก้'}
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Organization Info */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center space-x-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">ข้อมูลองค์กร</h3>
              <p className="text-xs text-slate-500">ชื่อและรายละเอียดของหน่วยงาน</p>
            </div>
          </div>
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">ชื่อองค์กร (ภาษาไทย)</label>
                <input 
                  type="text"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={formData.orgNameTh}
                  onChange={(e) => setFormData({ ...formData, orgNameTh: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">ชื่อองค์กร (ภาษาอังกฤษ)</label>
                <input 
                  type="text"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={formData.orgNameEn}
                  onChange={(e) => setFormData({ ...formData, orgNameEn: e.target.value })}
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-bold text-slate-700 flex items-center">
                  <MapPin className="h-4 w-4 mr-1 text-slate-400" /> ที่อยู่
                </label>
                <textarea 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 min-h-[80px]"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 flex items-center">
                  <Phone className="h-4 w-4 mr-1 text-slate-400" /> เบอร์โทรศัพท์
                </label>
                <input 
                  type="text"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 flex items-center">
                  <Mail className="h-4 w-4 mr-1 text-slate-400" /> อีเมลติดต่อ
                </label>
                <input 
                  type="email"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={formData.orgEmail}
                  onChange={(e) => setFormData({ ...formData, orgEmail: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Theme & Website Content */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center space-x-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
              <Layout className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">จัดการธีมและเนื้อหาเว็บไซต์</h3>
              <p className="text-xs text-slate-500">ปรับแต่งรูปลักษณ์และเนื้อหาหลักของเว็บไซต์</p>
            </div>
          </div>
          <div className="p-6 space-y-8">
            {/* Banner Section */}
            <div className="space-y-6">
              <h4 className="text-sm font-bold text-slate-900 flex items-center">
                <ImageIcon className="h-4 w-4 mr-2 text-indigo-500" /> ส่วนแบนเนอร์หน้าแรก
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2 space-y-4">
                  <label className="text-sm font-bold text-slate-700">รูปภาพแบนเนอร์</label>
                  <div className="flex flex-col space-y-4">
                    {formData.bannerUrl ? (
                      <div className="relative group rounded-2xl overflow-hidden border border-slate-200 aspect-[3/1] bg-slate-100">
                        <img src={formData.bannerUrl} alt="Banner" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, bannerUrl: '' })}
                          className="absolute top-4 right-4 bg-rose-500 text-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    ) : (
                      <div className="aspect-[3/1] rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center bg-slate-50 text-slate-400">
                        <ImageIcon className="h-12 w-12 mb-2 opacity-20" />
                        <span className="text-sm font-medium">ยังไม่ได้อัปโหลดแบนเนอร์</span>
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-4">
                      <div className="flex-1">
                        <input 
                          type="text"
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          placeholder="หรือใส่ URL รูปภาพ..."
                          value={formData.bannerUrl}
                          onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
                        />
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => onFileChange(e, 'banner')}
                        className="hidden"
                        id="banner-upload"
                      />
                      <label
                        htmlFor="banner-upload"
                        className={`cursor-pointer px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all flex items-center shadow-lg shadow-indigo-100 ${uploadingLogo ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        {uploadingLogo && uploadType === 'banner' ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-2" />
                        )}
                        {uploadingLogo && uploadType === 'banner' ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปภาพ'}
                      </label>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">หัวข้อแบนเนอร์</label>
                  <input 
                    type="text"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
                    value={formData.bannerTitle}
                    onChange={(e) => setFormData({ ...formData, bannerTitle: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">คำอธิบายแบนเนอร์</label>
                  <textarea 
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 min-h-[80px]"
                    value={formData.bannerSubtitle}
                    onChange={(e) => setFormData({ ...formData, bannerSubtitle: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">สีหัวข้อแบนเนอร์</label>
                  <div className="flex items-center space-x-3">
                    <input 
                      type="color"
                      className="w-12 h-12 rounded-lg border border-slate-200 cursor-pointer"
                      value={formData.bannerTitleColor}
                      onChange={(e) => setFormData({ ...formData, bannerTitleColor: e.target.value })}
                    />
                    <input 
                      type="text"
                      className="flex-1 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.bannerTitleColor}
                      onChange={(e) => setFormData({ ...formData, bannerTitleColor: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">สีคำอธิบายแบนเนอร์</label>
                  <div className="flex items-center space-x-3">
                    <input 
                      type="color"
                      className="w-12 h-12 rounded-lg border border-slate-200 cursor-pointer"
                      value={formData.bannerSubtitleColor}
                      onChange={(e) => setFormData({ ...formData, bannerSubtitleColor: e.target.value })}
                    />
                    <input 
                      type="text"
                      className="flex-1 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.bannerSubtitleColor}
                      onChange={(e) => setFormData({ ...formData, bannerSubtitleColor: e.target.value })}
                    />
                  </div>
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-sm font-bold text-slate-700">สีเลเยอร์ทับภาพ (Overlay)</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">เลือกสี</label>
                      <div className="flex items-center space-x-3">
                        <input 
                          type="color"
                          className="w-12 h-12 rounded-lg border border-slate-200 cursor-pointer"
                          value={overlayValues.hex}
                          onChange={(e) => setFormData({ ...formData, bannerOverlayColor: toRgba(e.target.value, overlayValues.alpha) })}
                        />
                        <input 
                          type="text"
                          className="flex-1 px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          value={overlayValues.hex}
                          onChange={(e) => setFormData({ ...formData, bannerOverlayColor: toRgba(e.target.value, overlayValues.alpha) })}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">ความโปร่งใส ({Math.round(overlayValues.alpha * 100)}%)</label>
                      <input 
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-4"
                        value={overlayValues.alpha}
                        onChange={(e) => setFormData({ ...formData, bannerOverlayColor: toRgba(overlayValues.hex, parseFloat(e.target.value)) })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* Global Theme Section */}
            <div className="space-y-6">
              <h4 className="text-sm font-bold text-slate-900 flex items-center">
                <Layout className="h-4 w-4 mr-2 text-indigo-500" /> ธีมและฟอนต์
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">ฟอนต์หลักของระบบ (Google Fonts)</label>
                  <select 
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    value={formData.primaryFont}
                    onChange={(e) => setFormData({ ...formData, primaryFont: e.target.value })}
                  >
                    <option value="Prompt">Prompt (แนะนำ)</option>
                    <option value="Sarabun">Sarabun (ทางการ)</option>
                    <option value="Kanit">Kanit (ทันสมัย)</option>
                    <option value="Mitr">Mitr (เป็นกันเอง)</option>
                    <option value="Chakra Petch">Chakra Petch (เทคโนโลยี)</option>
                    <option value="Noto Sans Thai">Noto Sans Thai (มาตรฐาน)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">สีพื้นหลังเว็บไซต์</label>
                  <div className="flex items-center space-x-3">
                    <input 
                      type="color"
                      className="w-12 h-12 rounded-lg border border-slate-200 cursor-pointer"
                      value={formData.bodyBgColor}
                      onChange={(e) => setFormData({ ...formData, bodyBgColor: e.target.value })}
                    />
                    <input 
                      type="text"
                      className="flex-1 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.bodyBgColor}
                      onChange={(e) => setFormData({ ...formData, bodyBgColor: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">สีพื้นหลังส่วนท้าย (Footer)</label>
                  <div className="flex items-center space-x-3">
                    <input 
                      type="color"
                      className="w-12 h-12 rounded-lg border border-slate-200 cursor-pointer"
                      value={formData.footerBgColor}
                      onChange={(e) => setFormData({ ...formData, footerBgColor: e.target.value })}
                    />
                    <input 
                      type="text"
                      className="flex-1 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.footerBgColor}
                      onChange={(e) => setFormData({ ...formData, footerBgColor: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <button 
            type="submit"
            disabled={saving || uploadingLogo}
            className="flex items-center space-x-2 px-10 py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-5 w-5" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลระบบ'}</span>
          </button>
        </div>
      </form>

      {/* Cropper Modal */}
      {showCropper && imageSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden flex flex-col h-[80vh]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800">
                {uploadType === 'logo' ? 'ปรับขนาดและครอบตัดโลโก้' : 'ปรับขนาดและครอบตัดแบนเนอร์'}
              </h3>
              <button onClick={() => setShowCropper(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="relative flex-1 bg-slate-900">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={uploadType === 'logo' ? 1 : 3 / 1}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
                objectFit="contain"
              />
            </div>
            <div className="p-6 bg-white border-t border-slate-100 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-600 mb-2 block">ซูมภาพ</label>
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
              {uploadType === 'logo' && (
                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="makeTransparent"
                    checked={makeTransparent}
                    onChange={(e) => setMakeTransparent(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <label htmlFor="makeTransparent" className="text-sm text-slate-700 font-medium">
                    ลบพื้นหลังสีขาวให้โปร่งใสอัตโนมัติ
                  </label>
                </div>
              )}
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  onClick={() => setShowCropper(false)}
                  className="px-6 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  onClick={showCroppedImage}
                  disabled={uploadingLogo}
                  className="px-6 py-2.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 disabled:opacity-50 flex items-center"
                >
                  {uploadingLogo ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      กำลังอัปโหลด...
                    </>
                  ) : (
                    'ยืนยันการครอบตัด'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
