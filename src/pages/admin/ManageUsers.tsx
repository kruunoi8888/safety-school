import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  User as UserIcon,
  Shield,
  Mail,
  MoreVertical,
  Lock,
  Upload,
  X,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';
import { User, School } from '../../types';
import Swal from 'sweetalert2';
import { useSettings } from '../../contexts/SettingsContext';
import { formatThaiDate } from '../../lib/utils';
import imageCompression from 'browser-image-compression';
import Cropper from 'react-easy-crop';
import getCroppedImg from '../../utils/cropImage';

export default function ManageUsers() {
  const { user: currentUser, token } = useSettings();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [selectedRole, setSelectedRole] = useState('School Staff');
  const [selectedSchoolType, setSelectedSchoolType] = useState('');
  const [selectedProvince, setSelectedProvince] = useState('');

  // Cropper states
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [showCropper, setShowCropper] = useState(false);
  const [makeTransparent, setMakeTransparent] = useState(false);

  useEffect(() => {
    if (currentUser && currentUser.role !== 'Admin Central') {
      navigate('/admin');
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    if (token) {
      fetchUsers();
      fetchSchools();
    }
  }, [token]);

  useEffect(() => {
    if (editingUser) {
      setAvatarUrl(editingUser.avatar_url || '');
      setSelectedRole(editingUser.role || 'School Staff');
      if (editingUser.school_id && schools.length > 0) {
        const school = schools.find(s => s.id === editingUser.school_id);
        if (school) {
          setSelectedSchoolType(school.type || '');
          setSelectedProvince(school.province || '');
        }
      }
    } else {
      setAvatarUrl('');
      setSelectedRole('School Staff');
      setSelectedSchoolType('');
      setSelectedProvince('');
    }
  }, [editingUser, schools]);

  const fetchSchools = async () => {
    try {
      const res = await fetch('/api/schools');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setSchools(data);
      }
    } catch (error) {
      console.error('Fetch schools error:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!res.ok) {
        setUsers([]);
        setLoading(false);
        return;
      }

      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setUsers(data);
        } else {
          console.error('Invalid users data:', data);
          setUsers([]);
        }
      } else {
        setUsers([]);
      }
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageSrc(reader.result as string);
        setShowCropper(true);
      }, false);
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const showCroppedImage = async () => {
    try {
      setUploadingAvatar(true);
      const croppedImage = await getCroppedImg(
        imageSrc as string,
        croppedAreaPixels as any,
        0,
        { horizontal: false, vertical: false },
        512,
        makeTransparent
      );
      
      if (croppedImage) {
        // Convert dataURL to File
        const res_blob = await fetch(croppedImage);
        let blob = await res_blob.blob();
        
        // Compress
        const options = {
          maxSizeMB: 0.5,
          maxWidthOrHeight: 512,
          useWebWorker: true
        };
        blob = await imageCompression(blob as File, options);

        const file = new File([blob], 'avatar.png', { type: 'image/png' });
        
        const uploadFormData = new FormData();
        uploadFormData.append('image', file);
        uploadFormData.append('bucket', 'images');

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: uploadFormData
        });

        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (res.ok && data.success) {
            setAvatarUrl(data.imageUrl);
            setShowCropper(false);
            setImageSrc(null);
          } else {
            throw new Error(data.message || 'ไม่สามารถอัปโหลดรูปโปรไฟล์ได้');
          }
        } else {
          throw new Error('เซิร์ฟเวอร์ตอบกลับไม่ถูกต้องขณะอัปโหลดรูปโปรไฟล์');
        }
      }
    } catch (error: any) {
      console.error(error);
      Swal.fire('ผิดพลาด!', error.message || 'ไม่สามารถอัปโหลดรูปโปรไฟล์ได้', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDelete = (id: number) => {
    Swal.fire({
      title: 'ยืนยันการลบผู้ใช้งาน?',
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
          const res = await fetch(`/api/users/${id}`, { 
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (res.ok) {
            setUsers(users.filter(u => u.id !== id));
            Swal.fire({
              title: 'ลบสำเร็จ!',
              text: 'ข้อมูลผู้ใช้งานถูกลบแล้ว',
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

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const userData: any = {
      username: formData.get('username'),
      name: formData.get('name'),
      role: formData.get('role'),
      school_id: formData.get('school_id') ? Number(formData.get('school_id')) : null,
      avatar_url: avatarUrl
    };

    const password = formData.get('password');
    if (password) {
      userData.password = password;
    }

    try {
      const url = editingUser?.id ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser?.id ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userData)
      });

      if (res.ok) {
        fetchUsers();
        setIsModalOpen(false);
        setEditingUser(null);
        Swal.fire({
          title: 'สำเร็จ!',
          text: 'บันทึกข้อมูลเรียบร้อยแล้ว',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const error = await res.json();
          Swal.fire('ผิดพลาด!', error.message || 'ไม่สามารถบันทึกข้อมูลได้', 'error');
        } else {
          const text = await res.text();
          console.error('Save error response:', text);
          Swal.fire('ผิดพลาด!', 'เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง', 'error');
        }
      }
    } catch (error) {
      Swal.fire('ผิดพลาด!', 'ไม่สามารถบันทึกข้อมูลได้', 'error');
    }
  };

  const filteredUsers = users.filter(u => 
    u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">จัดการผู้ใช้งาน</h2>
          <p className="text-slate-500">จัดการสิทธิ์การเข้าถึงและข้อมูลผู้ดูแลระบบ</p>
        </div>
        <button 
          onClick={() => {
            setEditingUser(null);
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center space-x-2 px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 cursor-pointer"
        >
          <Plus className="h-5 w-5" />
          <span>เพิ่มผู้ใช้งาน</span>
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="ค้นหาชื่อผู้ใช้ หรือชื่อ-นามสกุล..."
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ผู้ใช้งาน</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">บทบาท</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">วันที่สร้าง</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">กำลังโหลดข้อมูล...</td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">ไม่พบข้อมูลผู้ใช้งาน</td>
                </tr>
              ) : filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 overflow-hidden">
                        {user.avatar_url ? (
                          <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
                        ) : (
                          <UserIcon className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-500">@{user.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <Shield className={`h-4 w-4 mr-2 ${user.role === 'Admin Central' ? 'text-emerald-500' : 'text-slate-400'}`} />
                      <span className={`text-sm font-bold ${user.role === 'Admin Central' ? 'text-emerald-700' : 'text-slate-600'}`}>
                        {user.role === 'Admin Central' ? 'ผู้ดูแลระบบส่วนกลาง' : 
                         user.role === 'Regional Office' ? 'เจ้าหน้าที่เขตพื้นที่' : 'เจ้าหน้าที่โรงเรียน'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-500">
                      {formatThaiDate(user.created_at)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button 
                        onClick={() => {
                          setEditingUser(user);
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                        title="แก้ไขผู้ใช้งาน"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {currentUser?.role === 'Admin Central' && (
                        <button 
                          onClick={() => handleDelete(user.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                          title="ลบผู้ใช้งาน"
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
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-xl font-bold text-slate-900">
                {editingUser ? 'แก้ไขผู้ใช้งาน' : 'เพิ่มผู้ใช้งานใหม่'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full">
                <Plus className="h-6 w-6 rotate-45" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-6">
              <div className="space-y-4">
                {/* Avatar Upload */}
                <div className="flex flex-col items-center space-y-3">
                  <div className="relative group">
                    <div className="w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 overflow-hidden border-2 border-dashed border-slate-200">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
                      ) : (
                        <UserIcon className="h-10 w-10" />
                      )}
                    </div>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl('')}
                        className="absolute -top-2 -right-2 bg-rose-500 text-white p-1 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                      id="avatar-upload"
                    />
                    <label
                      htmlFor="avatar-upload"
                      className={`cursor-pointer px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs hover:bg-slate-200 transition-colors flex items-center ${uploadingAvatar ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      <Upload className="h-3 w-3 mr-2" />
                      {uploadingAvatar ? 'กำลังอัปโหลด...' : 'เปลี่ยนรูปโปรไฟล์'}
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">ชื่อผู้ใช้ (Username)</label>
                  <input 
                    name="username"
                    required
                    defaultValue={editingUser?.username}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="เช่น admin_school"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">ชื่อ-นามสกุล</label>
                  <input 
                    name="name"
                    required
                    defaultValue={editingUser?.name}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="ระบุชื่อจริงและนามสกุล..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">
                    รหัสผ่าน {editingUser && '(เว้นว่างไว้หากไม่ต้องการเปลี่ยน)'}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input 
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required={!editingUser}
                      className="w-full pl-12 pr-12 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="ระบุรหัสผ่าน..."
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">บทบาท</label>
                  <select 
                    name="role"
                    required
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Admin Central">ผู้ดูแลระบบส่วนกลาง (Admin Central)</option>
                    <option value="Regional Office">เจ้าหน้าที่เขตพื้นที่ (Regional Office)</option>
                    <option value="School Staff">เจ้าหน้าที่โรงเรียน (School Staff)</option>
                  </select>
                </div>

                {selectedRole === 'School Staff' && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">ประเภทสถานศึกษา</label>
                      <select 
                        value={selectedSchoolType}
                        onChange={(e) => {
                          setSelectedSchoolType(e.target.value);
                          setSelectedProvince('');
                        }}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      >
                        <option value="">เลือกประเภทสถานศึกษา...</option>
                        {Array.from(new Set(schools.map(s => s.type))).filter(Boolean).map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>

                    {selectedSchoolType && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                        <label className="text-sm font-bold text-slate-700">จังหวัด</label>
                        <select 
                          value={selectedProvince}
                          onChange={(e) => setSelectedProvince(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                        >
                          <option value="">เลือกจังหวัด...</option>
                          {Array.from(new Set(schools.filter(s => s.type === selectedSchoolType).map(s => s.province))).filter(Boolean).map(province => (
                            <option key={province} value={province}>{province}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {selectedSchoolType && selectedProvince && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                        <label className="text-sm font-bold text-slate-700">สังกัดสถานศึกษา</label>
                        <select 
                          name="school_id"
                          required
                          defaultValue={editingUser?.school_id || ''}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                        >
                          <option value="" disabled>เลือกสถานศึกษา...</option>
                          {schools.filter(s => s.type === selectedSchoolType && s.province === selectedProvince).map(school => (
                            <option key={school.id} value={school.id}>{school.school_name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}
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
                  disabled={uploadingAvatar}
                  className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 cursor-pointer disabled:opacity-50"
                >
                  บันทึกข้อมูล
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cropper Modal */}
      {showCropper && imageSrc && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden flex flex-col h-[80vh]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800">
                ปรับขนาดและครอบตัดรูปโปรไฟล์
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
                aspect={1}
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
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  onClick={() => setShowCropper(false)}
                  className="px-6 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  onClick={showCroppedImage}
                  disabled={uploadingAvatar}
                  className="px-6 py-2.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 disabled:opacity-50 flex items-center"
                >
                  {uploadingAvatar ? (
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
