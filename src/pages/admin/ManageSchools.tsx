import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  MapPin, 
  Phone, 
  Mail,
  Filter,
  ChevronLeft,
  ChevronRight,
  School as SchoolIcon,
  MoreHorizontal,
  Users,
  Activity,
  Heart,
  Loader2,
  Save
} from 'lucide-react';
import { School } from '../../types';
import { SCHOOL_TYPES, PROVINCES } from '../../lib/utils';
import Swal from 'sweetalert2';
import { useSettings } from '../../contexts/SettingsContext';

export default function ManageSchools() {
  const { user, token } = useSettings();
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<Partial<School> | null>(null);
  const [saving, setSaving] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    if (token) {
      fetchSchools();
    }
  }, [token]);

  const fetchSchools = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/schools', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!res.ok) {
        setSchools([]);
        setLoading(false);
        return;
      }

      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) setSchools(data);
      } else {
        setSchools([]);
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
          const res = await fetch(`/api/schools/${id}`, { 
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (res.ok) {
            setSchools(schools.filter(s => s.id !== id));
            Swal.fire({
              title: 'ลบสำเร็จ!',
              text: 'ข้อมูลสถานศึกษาถูกลบแล้ว',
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
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    const schoolData = {
      school_name: formData.get('school_name'),
      type: formData.get('type'),
      province: formData.get('province'),
      phone: formData.get('phone'),
      email: formData.get('email'),
      latitude: parseFloat(formData.get('latitude') as string),
      longitude: parseFloat(formData.get('longitude') as string),
    };

    try {
      const url = editingSchool?.id ? `/api/schools/${editingSchool.id}` : '/api/schools';
      const method = editingSchool?.id ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(schoolData)
      });

      if (res.ok) {
        await fetchSchools();
        setCurrentPage(1);
        setIsModalOpen(false);
        setEditingSchool(null);
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: 'ข้อมูลสถานศึกษาถูกบันทึกเรียบร้อยแล้ว',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
          customClass: {
            popup: 'rounded-3xl border-none shadow-2xl',
            title: 'text-2xl font-black text-slate-800',
            htmlContainer: 'text-slate-500 font-medium'
          }
        });
      } else {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to save');
      }
    } catch (error: any) {
      Swal.fire({
        title: 'เกิดข้อผิดพลาด!',
        text: error.message || 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
        icon: 'error',
        confirmButtonColor: '#10b981',
        customClass: {
          popup: 'rounded-3xl border-none shadow-2xl',
          confirmButton: 'rounded-xl px-8 py-3 font-bold'
        }
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredSchools = schools.filter(s => {
    // Role-based filtering: School Staff only see their school
    if (user?.role === 'School Staff' && s.id !== user.school_id) {
      return false;
    }

    const matchesSearch = s.school_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         s.province.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = !typeFilter || s.type === typeFilter;
    const matchesProvince = !provinceFilter || s.province === provinceFilter;
    return matchesSearch && matchesType && matchesProvince;
  }).sort((a, b) => (b.id || 0) - (a.id || 0));

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredSchools.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredSchools.length / itemsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const schoolStats = {
    total: schools.length,
    disability: schools.filter(s => s.type === 'โรงเรียนเฉพาะความพิการ').length,
    special: schools.filter(s => s.type === 'ศูนย์การศึกษาพิเศษ').length,
    welfare: schools.filter(s => s.type === 'โรงเรียนการศึกษาสงเคราะห์').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">จัดการสถานศึกษา</h2>
          <p className="text-slate-500">เพิ่ม แก้ไข และลบข้อมูลสถานศึกษาในระบบ</p>
        </div>
        {user?.role !== 'School Staff' && (
          <button 
            onClick={() => {
              setEditingSchool(null);
              setIsModalOpen(true);
            }}
            className="flex items-center justify-center space-x-2 px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 cursor-pointer"
          >
            <Plus className="h-5 w-5" />
            <span>เพิ่มสถานศึกษา</span>
          </button>
        )}
      </div>

      {/* Dashboard Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <button 
          onClick={() => {
            setTypeFilter('');
            setCurrentPage(1);
          }}
          className={`relative overflow-hidden rounded-3xl p-6 text-white transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg cursor-pointer ${typeFilter === '' ? 'ring-4 ring-indigo-200 shadow-indigo-200' : ''} bg-indigo-600`}
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
              <SchoolIcon className="h-6 w-6 text-white" />
            </div>
            <span className="text-[10px] font-bold opacity-60 uppercase tracking-widest">สังกัด</span>
          </div>
          <div className="space-y-1">
            <h3 className="text-4xl font-black">{schoolStats.total}</h3>
            <p className="text-sm font-bold opacity-80">โรงเรียนรวม</p>
          </div>
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
        </button>

        <button 
          onClick={() => {
            setTypeFilter('โรงเรียนเฉพาะความพิการ');
            setCurrentPage(1);
          }}
          className={`relative overflow-hidden rounded-3xl p-6 text-white transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg cursor-pointer ${typeFilter === 'โรงเรียนเฉพาะความพิการ' ? 'ring-4 ring-emerald-200 shadow-emerald-200' : ''} bg-emerald-700`}
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
              <Users className="h-6 w-6 text-white" />
            </div>
            <span className="text-[10px] font-bold opacity-60 uppercase tracking-widest">สังกัด</span>
          </div>
          <div className="space-y-1">
            <h3 className="text-4xl font-black">{schoolStats.disability}</h3>
            <p className="text-sm font-bold opacity-80">โรงเรียนเฉพาะความพิการ</p>
          </div>
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
        </button>

        <button 
          onClick={() => {
            setTypeFilter('ศูนย์การศึกษาพิเศษ');
            setCurrentPage(1);
          }}
          className={`relative overflow-hidden rounded-3xl p-6 text-white transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg cursor-pointer ${typeFilter === 'ศูนย์การศึกษาพิเศษ' ? 'ring-4 ring-amber-200 shadow-amber-200' : ''} bg-amber-500`}
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <span className="text-[10px] font-bold opacity-60 uppercase tracking-widest">สังกัด</span>
          </div>
          <div className="space-y-1">
            <h3 className="text-4xl font-black">{schoolStats.special}</h3>
            <p className="text-sm font-bold opacity-80">ศูนย์การศึกษาพิเศษ</p>
          </div>
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
        </button>

        <button 
          onClick={() => {
            setTypeFilter('โรงเรียนการศึกษาสงเคราะห์');
            setCurrentPage(1);
          }}
          className={`relative overflow-hidden rounded-3xl p-6 text-white transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg cursor-pointer ${typeFilter === 'โรงเรียนการศึกษาสงเคราะห์' ? 'ring-4 ring-teal-200 shadow-teal-200' : ''} bg-teal-700`}
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
              <Heart className="h-6 w-6 text-white" />
            </div>
            <span className="text-[10px] font-bold opacity-60 uppercase tracking-widest">สังกัด</span>
          </div>
          <div className="space-y-1">
            <h3 className="text-4xl font-black">{schoolStats.welfare}</h3>
            <p className="text-sm font-bold opacity-80">โรงเรียนการศึกษาสงเคราะห์</p>
          </div>
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="ค้นหาชื่อโรงเรียน..."
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-slate-600"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        
        <div className="relative">
          <select 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-slate-600 transition-all appearance-none"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">ทุกประเภท</option>
            {SCHOOL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
            <Filter className="h-4 w-4" />
          </div>
        </div>

        <div className="relative">
          <select 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-slate-600 transition-all appearance-none"
            value={provinceFilter}
            onChange={(e) => {
              setProvinceFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">ทุกจังหวัด</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
            <MapPin className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Schools Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">สถานศึกษา</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ประเภท</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">จังหวัด</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">การติดต่อ</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">กำลังโหลดข้อมูล...</td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">ไม่พบข้อมูลสถานศึกษา</td>
                </tr>
              ) : currentItems.map((school) => (
                <tr key={school.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 overflow-hidden">
                        {school.logo_url ? (
                          <img src={school.logo_url} alt={school.school_name} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                        ) : (
                          <SchoolIcon className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{school.school_name}</p>
                        <div className="flex items-center text-[10px] text-slate-400 mt-0.5">
                          <MapPin className="h-3 w-3 mr-1" />
                          {school.latitude.toFixed(4)}, {school.longitude.toFixed(4)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold whitespace-nowrap">
                      {school.type}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-600">{school.province}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center text-xs text-slate-500">
                        <Phone className="h-3 w-3 mr-2" />
                        {school.phone || '-'}
                      </div>
                      <div className="flex items-center text-xs text-slate-500">
                        <Mail className="h-3 w-3 mr-2" />
                        {school.email || '-'}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button 
                        onClick={() => {
                          setEditingSchool(school);
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                        title="แก้ไขข้อมูล"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {user?.role === 'Admin Central' && (
                        <button 
                          onClick={() => handleDelete(school.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                          title="ลบสถานศึกษา"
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
              <option value={100}>100</option>
            </select>
            <span>รายการ จากทั้งหมด {filteredSchools.length} รายการ</span>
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
              // Simple pagination logic to show limited pages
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
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">
                {editingSchool ? 'แก้ไขข้อมูลสถานศึกษา' : 'เพิ่มสถานศึกษาใหม่'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full">
                <Plus className="h-6 w-6 rotate-45" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-0 max-h-[80vh] overflow-y-auto">
              <div className="p-6 space-y-8">
                {/* Section 1: General Info */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2 text-emerald-600 border-b border-emerald-50 pb-2">
                    <SchoolIcon className="h-5 w-5" />
                    <h4 className="font-bold uppercase tracking-wider text-xs">ข้อมูลทั่วไป</h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2 space-y-2">
                      <label className="text-sm font-bold text-slate-700">ชื่อสถานศึกษา</label>
                      <input 
                        name="school_name"
                        required
                        defaultValue={editingSchool?.school_name}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50 focus:bg-white transition-all"
                        placeholder="ระบุชื่อสถานศึกษา..."
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">ประเภท</label>
                      <select 
                        name="type"
                        required
                        defaultValue={editingSchool?.type || ''}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50 focus:bg-white transition-all"
                      >
                        <option value="" disabled>เลือกประเภท...</option>
                        {SCHOOL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">จังหวัด</label>
                      <select 
                        name="province"
                        required
                        defaultValue={editingSchool?.province || ''}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50 focus:bg-white transition-all"
                      >
                        <option value="" disabled>เลือกจังหวัด...</option>
                        {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 2: Contact */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2 text-blue-600 border-b border-blue-50 pb-2">
                    <Phone className="h-5 w-5" />
                    <h4 className="font-bold uppercase tracking-wider text-xs">ข้อมูลการติดต่อ</h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">เบอร์โทรศัพท์</label>
                      <input 
                        name="phone"
                        defaultValue={editingSchool?.phone}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50 focus:bg-white transition-all"
                        placeholder="02-xxx-xxxx"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">อีเมล</label>
                      <input 
                        name="email"
                        type="email"
                        defaultValue={editingSchool?.email}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50 focus:bg-white transition-all"
                        placeholder="school@example.com"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 3: Location */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2 text-amber-600 border-b border-amber-50 pb-2">
                    <MapPin className="h-5 w-5" />
                    <h4 className="font-bold uppercase tracking-wider text-xs">พิกัดที่ตั้ง</h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">ละติจูด</label>
                      <input 
                        name="latitude"
                        type="number"
                        step="any"
                        required
                        defaultValue={editingSchool?.latitude}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50 focus:bg-white transition-all"
                        placeholder="13.xxxx"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">ลองจิจูด</label>
                      <input 
                        name="longitude"
                        type="number"
                        step="any"
                        required
                        defaultValue={editingSchool?.longitude}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50 focus:bg-white transition-all"
                        placeholder="100.xxxx"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-all cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button 
                  type="submit"
                  disabled={saving}
                  className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center min-w-[160px]"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      <span>กำลังบันทึก...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-5 w-5 mr-2" />
                      <span>บันทึกข้อมูล</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
