import React, { useEffect, useState } from 'react';
import { 
  Search, 
  Trash2, 
  AlertTriangle,
  Clock,
  CheckCircle2,
  Filter,
  Eye,
  MoreVertical,
  School as SchoolIcon,
  ChevronLeft,
  ChevronRight,
  Edit2,
  X,
  Plus,
  Image as ImageIcon
} from 'lucide-react';
import { Incident } from '../../types';
import { INCIDENT_CATEGORIES, INCIDENT_STRUCTURE, STATUS_CONFIG, formatThaiDate, formatThaiDateTime, INVOLVED_PERSONS } from '../../lib/utils';
import Swal from 'sweetalert2';
import { useSettings } from '../../contexts/SettingsContext';

export default function ManageIncidents() {
  const { user, token } = useSettings();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState<Partial<Incident>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const safeSplit = (str: string | undefined | null) => {
    if (!str) return [];
    const parts = str.split(',');
    const result: string[] = [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].startsWith('data:') && i + 1 < parts.length && !parts[i].includes(';base64,')) {
        // This handles the case where the first part is the data header
        result.push(parts[i] + ',' + parts[i+1]);
        i++;
      } else if (parts[i].startsWith('data:') && parts[i].includes(';base64,')) {
        // This handles the case where the part already contains the comma (unlikely with split(','))
        result.push(parts[i]);
      } else {
        result.push(parts[i]);
      }
    }
    return result.filter(Boolean);
  };

  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
      };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const resizedImages: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const resized = await resizeImage(files[i]);
        resizedImages.push(resized);
      }

      setEditFormData(prev => {
        const currentImages = safeSplit(prev.image_url);
        return { ...prev, image_url: [...currentImages, ...resizedImages].join(',') };
      });
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const removeImage = (index: number) => {
    setEditFormData(prev => {
      const images = safeSplit(prev.image_url);
      const newImages = images.filter((_, i) => i !== index);
      return { ...prev, image_url: newImages.join(',') };
    });
  };

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    if (token) {
      fetchIncidents();
    }
  }, [token]);

  const fetchIncidents = async () => {
    try {
      const res = await fetch('/api/incidents', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!res.ok) {
        setIncidents([]);
        setLoading(false);
        return;
      }

      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setIncidents(data);
        } else {
          console.error('Invalid incidents data:', data);
          setIncidents([]);
        }
      } else {
        setIncidents([]);
      }
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(`/api/incidents/${id}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      if (res.ok) {
        setIncidents(incidents.map(i => i.id === id ? { ...i, status } : i));
        Swal.fire({
          title: 'อัปเดตสถานะสำเร็จ',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      }
    } catch (error) {
      Swal.fire('ผิดพลาด!', 'ไม่สามารถอัปเดตสถานะได้', 'error');
    }
  };

  const handleDelete = (id: number) => {
    Swal.fire({
      title: 'ยืนยันการลบเหตุการณ์?',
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
          const res = await fetch(`/api/incidents/${id}`, { 
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (res.ok) {
            setIncidents(incidents.filter(i => i.id !== id));
            Swal.fire({
              title: 'ลบสำเร็จ!',
              text: 'ข้อมูลเหตุการณ์ถูกลบแล้ว',
              icon: 'success',
              timer: 1500,
              showConfirmButton: false
            });
            if (selectedIncident?.id === id) {
              setSelectedIncident(null);
            }
          }
        } catch (error) {
          Swal.fire('ผิดพลาด!', 'ไม่สามารถลบข้อมูลได้', 'error');
        }
      }
    });
  };

  const handleSaveEdit = async () => {
    if (!selectedIncident) return;
    setSaving(true);

    // Clean data: convert nulls to undefined to satisfy Zod
    // and remove fields that are not in the database schema
    const allowedFields = [
      'school_id', 'category', 'subcategory', 'involved_person', 
      'description', 'incident_date', 'image_url', 'severity',
      'reporter_name', 'reporter_phone'
    ];

    const cleanData: any = {};
    allowedFields.forEach(field => {
      const value = (editFormData as any)[field];
      if (value !== null && value !== undefined) {
        cleanData[field] = value;
      }
    });
    
    // Ensure required fields have values
    if (!cleanData.subcategory) cleanData.subcategory = 'ไม่ระบุ';
    if (!cleanData.involved_person) cleanData.involved_person = 'ไม่ระบุ';
    if (!cleanData.description) cleanData.description = 'ไม่ระบุ';

    try {
      const res = await fetch(`/api/incidents/${selectedIncident.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(cleanData)
      });

      if (res.ok) {
        setIncidents(incidents.map(i => i.id === selectedIncident.id ? { ...i, ...editFormData } : i));
        setSelectedIncident(null);
        setIsEditing(false);
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: 'ข้อมูลเหตุการณ์ถูกอัปเดตแล้ว',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update');
      }
    } catch (error: any) {
      Swal.fire('ผิดพลาด!', error.message || 'ไม่สามารถอัปเดตข้อมูลได้', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredIncidents = incidents.filter(i => {
    // Role-based filtering: School Staff only see their school's incidents
    if (user?.role === 'School Staff' && i.school_id !== user.school_id) {
      return false;
    }

    const matchesSearch = 
      (i.school_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus ? i.status === filterStatus : true;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    reportingSchools: new Set(incidents.map(i => i.school_id)).size,
    pending: incidents.filter(i => i.status === 'pending').length,
    resolved: incidents.filter(i => i.status === 'resolved').length,
    totalIncidents: incidents.length,
  };

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredIncidents.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredIncidents.length / itemsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const getStatusBadge = (status: string) => {
    const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
    const baseClasses = "px-3 py-1 rounded-full text-xs font-bold flex items-center w-fit transition-all whitespace-nowrap border";
    
    return (
      <span className={`${baseClasses} ${config.bg} ${config.text} ${config.border}`}>
        <div className={`w-1.5 h-1.5 rounded-full mr-2 ${config.dot}`} />
        {config.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">จัดการเหตุการณ์</h2>
        <p className="text-slate-500">ตรวจสอบและจัดการสถานะการรายงานเหตุความไม่ปลอดภัย</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <button 
          onClick={() => {
            setFilterStatus('');
            setCurrentPage(1);
          }}
          className={`bg-white rounded-2xl p-6 border transition-all text-left flex items-center justify-between group hover:shadow-md cursor-pointer ${filterStatus === '' ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-slate-100 shadow-sm'}`}
        >
          <div>
            <p className="text-sm font-bold text-slate-500 mb-1">สถานศึกษาที่แจ้งเหตุ</p>
            <h3 className="text-3xl font-black text-slate-900">{stats.reportingSchools}</h3>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg transition-all ${filterStatus === '' ? 'bg-emerald-600 shadow-emerald-200' : 'bg-emerald-600/10 group-hover:bg-emerald-600 shadow-emerald-50'}`}>
            <SchoolIcon className={`h-6 w-6 transition-colors ${filterStatus === '' ? 'text-white' : 'text-emerald-600 group-hover:text-white'}`} />
          </div>
        </button>

        <button 
          onClick={() => {
            setFilterStatus('pending');
            setCurrentPage(1);
          }}
          className={`bg-white rounded-2xl p-6 border transition-all text-left flex items-center justify-between group hover:shadow-md cursor-pointer ${filterStatus === 'pending' ? 'border-amber-500 ring-2 ring-amber-100' : 'border-slate-100 shadow-sm'}`}
        >
          <div>
            <p className="text-sm font-bold text-slate-500 mb-1">เหตุการณ์รอดำเนินการ</p>
            <h3 className="text-3xl font-black text-slate-900">{stats.pending}</h3>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg transition-all ${filterStatus === 'pending' ? 'bg-amber-500 shadow-amber-200' : 'bg-amber-500/10 group-hover:bg-amber-500 shadow-amber-50'}`}>
            <Clock className={`h-6 w-6 transition-colors ${filterStatus === 'pending' ? 'text-white' : 'text-amber-500 group-hover:text-white'}`} />
          </div>
        </button>

        <button 
          onClick={() => {
            setFilterStatus('resolved');
            setCurrentPage(1);
          }}
          className={`bg-white rounded-2xl p-6 border transition-all text-left flex items-center justify-between group hover:shadow-md cursor-pointer ${filterStatus === 'resolved' ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-slate-100 shadow-sm'}`}
        >
          <div>
            <p className="text-sm font-bold text-slate-500 mb-1">เหตุการณ์ที่แก้ไขแล้ว</p>
            <h3 className="text-3xl font-black text-slate-900">{stats.resolved}</h3>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg transition-all ${filterStatus === 'resolved' ? 'bg-emerald-600 shadow-emerald-200' : 'bg-emerald-600/10 group-hover:bg-emerald-600 shadow-emerald-50'}`}>
            <CheckCircle2 className={`h-6 w-6 transition-colors ${filterStatus === 'resolved' ? 'text-white' : 'text-emerald-600 group-hover:text-white'}`} />
          </div>
        </button>

        <button 
          onClick={() => {
            setFilterStatus('');
            setCurrentPage(1);
          }}
          className={`bg-white rounded-2xl p-6 border transition-all text-left flex items-center justify-between group hover:shadow-md cursor-pointer ${filterStatus === '' ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-100 shadow-sm'}`}
        >
          <div>
            <p className="text-sm font-bold text-slate-500 mb-1">เหตุการณ์ทั้งหมด</p>
            <h3 className="text-3xl font-black text-slate-900">{stats.totalIncidents}</h3>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg transition-all ${filterStatus === '' ? 'bg-red-600 shadow-red-200' : 'bg-red-600/10 group-hover:bg-red-600 shadow-red-50'}`}>
            <AlertTriangle className={`h-6 w-6 transition-colors ${filterStatus === '' ? 'text-white' : 'text-red-600 group-hover:text-white'}`} />
          </div>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="ค้นหาโรงเรียน หรือรายละเอียดเหตุการณ์..."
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
            className="px-6 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-sm font-medium text-slate-600 appearance-none pr-12"
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">ทุกสถานะ</option>
            {Object.entries(STATUS_CONFIG).map(([key, config]) => (
              <option key={key} value={key}>{config.label}</option>
            ))}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
            <Filter className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Incidents List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">วันเวลาที่เกิดเหตุ</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">สถานศึกษา</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ประเภทเหตุการณ์</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">สถานะ</th>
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
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">ไม่พบข้อมูลเหตุการณ์</td>
                </tr>
              ) : currentItems.map((incident) => (
                <tr key={incident.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-900">
                        {formatThaiDate(incident.incident_date)}
                      </span>
                      <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-medium">
                        <Clock className="h-3 w-3" />
                        <span>{incident.incident_date ? formatThaiDateTime(incident.incident_date).split(' ').slice(-2).join(' ') : ''}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{incident.school_name || 'ไม่ระบุ'}</p>
                        <p className="text-xs text-slate-500">{incident.province || '-'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-700">{incident.category}</span>
                      <span className="text-xs text-slate-500">{incident.subcategory}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(incident.status)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      {user?.role !== 'School Staff' ? (
                        <>
                          <button 
                            onClick={() => setSelectedIncident(incident)}
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                            title="ดูรายละเอียด"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => {
                              const newStatus = incident.status === 'pending' ? 'resolved' : 'pending';
                              handleUpdateStatus(incident.id, newStatus);
                            }}
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                              incident.status === 'pending' 
                                ? 'text-amber-600 hover:bg-amber-50' 
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={incident.status === 'pending' ? 'ทำเครื่องหมายว่าแก้ไขแล้ว' : 'เปลี่ยนกลับเป็นรอดำเนินการ'}
                          >
                            {incident.status === 'pending' ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                          </button>
                        </>
                      ) : (
                        <button 
                          onClick={() => {
                            setSelectedIncident(incident);
                            setEditFormData(incident);
                            setIsEditing(true);
                          }}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                          title="แก้ไขข้อมูล"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      )}
                      {((user?.role === 'Admin Central') || (user?.role === 'School Staff' && incident.school_id === user.school_id)) && (
                        <button 
                          onClick={() => handleDelete(incident.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                          title="ลบเหตุการณ์"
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
            <span>รายการ จากทั้งหมด {filteredIncidents.length} รายการ</span>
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

      {/* Incident Details Modal */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{isEditing ? 'แก้ไขรายละเอียดเหตุการณ์' : 'รายละเอียดเหตุการณ์'}</h3>
                <p className="text-sm text-slate-500">{selectedIncident.school_name}</p>
              </div>
              <div className="flex items-center space-x-2">
                {!isEditing && ((user?.role === 'Admin Central') || (user?.role === 'School Staff' && selectedIncident.school_id === user.school_id)) && (
                  <button 
                    onClick={() => {
                      setEditFormData(selectedIncident);
                      setIsEditing(true);
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="แก้ไขข้อมูล"
                  >
                    <Edit2 className="h-5 w-5" />
                  </button>
                )}
                <button 
                  onClick={() => {
                    setSelectedIncident(null);
                    setIsEditing(false);
                  }}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <MoreVertical className="h-5 w-5 text-slate-500 rotate-45" />
                </button>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
              {isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-bold text-slate-700 block mb-1">ประเภท</label>
                      <select
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                        value={editFormData.category || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value, subcategory: '' })}
                      >
                        <option value="">เลือกประเภท</option>
                        {INCIDENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-slate-700 block mb-1">ประเภทย่อย</label>
                      <select
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                        value={editFormData.subcategory || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, subcategory: e.target.value })}
                        disabled={!editFormData.category}
                      >
                        <option value="">เลือกประเภทย่อย</option>
                        {INCIDENT_STRUCTURE.find(s => s.category === editFormData.category)?.subcategories.map(sub => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-slate-700 block mb-1">เกิดขึ้นกับ</label>
                    <select
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                      value={editFormData.involved_person || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, involved_person: e.target.value })}
                    >
                      <option value="">เลือกผู้เกี่ยวข้อง</option>
                      {INVOLVED_PERSONS.map(person => (
                        <option key={person} value={person}>{person}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-slate-700 block mb-1">รายละเอียด</label>
                    <textarea
                      rows={4}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={editFormData.description || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold text-slate-700 block mb-2">รูปภาพประกอบ</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {safeSplit(editFormData.image_url).map((url, idx) => (
                        <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 group">
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      <label className="aspect-square rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition-all">
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageUpload}
                          disabled={uploading}
                        />
                        {uploading ? (
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600" />
                        ) : (
                          <>
                            <Plus className="h-6 w-6 text-slate-400" />
                            <span className="text-[10px] font-bold text-slate-400 mt-1">เพิ่มรูปภาพ</span>
                          </>
                        )}
                      </label>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">ประเภท</p>
                      <p className="text-sm font-bold text-slate-700">{selectedIncident.category}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">ประเภทย่อย</p>
                      <p className="text-sm font-bold text-slate-700">{selectedIncident.subcategory || '-'}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">เกิดขึ้นกับ</p>
                      <p className="text-sm font-bold text-slate-700">{selectedIncident.involved_person || '-'}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">รายละเอียด</p>
                    <div className="p-4 bg-slate-50 rounded-2xl text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
                      {selectedIncident.description}
                    </div>
                  </div>

                  {selectedIncident.image_url && (
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">รูปภาพประกอบ</p>
                      <div className="grid grid-cols-2 gap-4">
                        {safeSplit(selectedIncident.image_url).map((url, idx) => (
                          <div key={idx} className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-100 shadow-sm">
                            <img 
                              src={url} 
                              alt={`Incident ${idx}`} 
                              className="w-full h-full object-cover hover:scale-110 transition-transform duration-500 cursor-zoom-in"
                              referrerPolicy="no-referrer"
                              onClick={() => window.open(url, '_blank')}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <span className="text-xs text-slate-500">
                        {formatThaiDateTime(selectedIncident.incident_date)}
                      </span>
                    </div>
                    {getStatusBadge(selectedIncident.status)}
                  </div>
                </>
              )}
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex space-x-3">
              {isEditing ? (
                <>
                  <button 
                    onClick={handleSaveEdit}
                    disabled={saving}
                    className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {saving ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
                  </button>
                  <button 
                    onClick={() => {
                      setIsEditing(false);
                      setSelectedIncident(null);
                    }}
                    disabled={saving}
                    className="px-8 py-3 bg-white border border-slate-200 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </>
              ) : (
                <>
                  {user?.role === 'Admin Central' && (
                    <button 
                      onClick={() => {
                        const newStatus = selectedIncident.status === 'pending' ? 'resolved' : 'pending';
                        handleUpdateStatus(selectedIncident.id, newStatus);
                        setSelectedIncident(null);
                      }}
                      className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all shadow-lg cursor-pointer ${
                        selectedIncident.status === 'pending'
                          ? 'bg-amber-600 text-white hover:bg-amber-700 shadow-amber-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-100'
                      }`}
                    >
                      {selectedIncident.status === 'pending' ? 'ทำเครื่องหมายว่าแก้ไขแล้ว' : 'เปลี่ยนกลับเป็นรอดำเนินการ'}
                    </button>
                  )}
                  <button 
                    onClick={() => setSelectedIncident(null)}
                    className={`${user?.role === 'Admin Central' ? 'px-8' : 'flex-1'} py-3 bg-white border border-slate-200 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-50 transition-all cursor-pointer`}
                  >
                    ปิด
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
