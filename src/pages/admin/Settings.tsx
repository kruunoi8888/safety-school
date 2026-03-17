import React, { useEffect, useState } from 'react';
import { 
  Save, 
  Bell, 
  Mail, 
  MessageSquare, 
  Shield, 
  RefreshCw,
  Send,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useSettings } from '../../contexts/SettingsContext';

export default function Settings() {
  const { token } = useSettings();
  const [settings, setSettings] = useState({
    line_channel_access_token: '',
    line_user_id: '',
    email_sender: '',
    email_password: '',
    email_recipients: '',
    google_sheet_url: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showLineToken, setShowLineToken] = useState(false);
  const [showEmailPass, setShowEmailPass] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (data) setSettings(data);
        }
      }
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });

      if (res.ok) {
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: 'การตั้งค่าระบบถูกอัปเดตแล้ว',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      }
    } catch (error) {
      Swal.fire('ผิดพลาด!', 'ไม่สามารถบันทึกการตั้งค่าได้', 'error');
    } finally {
      setSaving(false);
    }
  };

  const testLineNotify = async () => {
    if (!settings.line_channel_access_token || !settings.line_user_id) {
      Swal.fire('คำแนะนำ', 'กรุณากรอก Channel Access Token และ User/Group ID ก่อนทดสอบ', 'info');
      return;
    }

    try {
      const res = await fetch('/api/notifications/line', { 
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          token: settings.line_channel_access_token,
          to: settings.line_user_id,
          message: 'ทดสอบการแจ้งเตือนจากระบบ Special Care Safety (Messaging API)'
        })
      });
      
      const contentType = res.headers.get('content-type');
      let data = null;
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      }

      if (res.ok) {
        Swal.fire({
          title: 'สำเร็จ!',
          text: 'ส่งข้อความทดสอบไปยัง LINE แล้ว',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        Swal.fire('ผิดพลาด!', data?.message || 'ไม่สามารถส่งข้อความได้', 'error');
      }
    } catch (error) {
      Swal.fire('ผิดพลาด!', 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
    }
  };

  const testEmail = async () => {
    try {
      const res = await fetch('/api/notifications/test-email', { 
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const contentType = res.headers.get('content-type');
      let data = null;
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      }

      if (res.ok) {
        Swal.fire({
          title: 'สำเร็จ!',
          text: 'ส่งอีเมลทดสอบแล้ว',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        Swal.fire('ผิดพลาด!', data?.message || 'ไม่สามารถส่งอีเมลได้', 'error');
      }
    } catch (error) {
      Swal.fire('ผิดพลาด!', 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
    }
  };

  const testGoogleSheets = async () => {
    if (!settings.google_sheet_url) {
      Swal.fire('คำแนะนำ', 'กรุณากรอก Web App URL ก่อนทดสอบ', 'info');
      return;
    }

    try {
      const res = await fetch('/api/notifications/google-sheets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          url: settings.google_sheet_url,
          data: {
            action: 'test',
            message: 'ทดสอบการเชื่อมต่อจากระบบ Special Care Safety',
            timestamp: new Date().toISOString()
          }
        })
      });

      if (res.ok) {
        Swal.fire({
          title: 'สำเร็จ!',
          text: 'เชื่อมต่อกับ Google Sheets สำเร็จ',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        Swal.fire('ผิดพลาด!', 'ไม่สามารถเชื่อมต่อกับ URL ที่ระบุได้', 'error');
      }
    } catch (error) {
      Swal.fire('ผิดพลาด!', 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
    }
  };

  const showCodeExample = () => {
    const code = `// 1. ตั้งค่า LINE Messaging API (ถ้าต้องการแจ้งเตือนผ่าน LINE จาก Apps Script โดยตรง)
var LINE_ACCESS_TOKEN = "ใส่ Channel Access Token ของคุณที่นี่";
var LINE_USER_ID = "ใส่ User ID หรือ Group ID ของคุณที่นี่";

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheets()[0];
    
    // --- จัดการการทดสอบการเชื่อมต่อ (Test Connection) ---
    if (data.action === 'test') {
      return ContentService.createTextOutput(JSON.stringify({ success: true, message: "Connected!" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // --- จัดการการบันทึกข้อมูลเหตุการณ์ (Add Incident) ---
    if (data.action === 'add_incident') {
      // สร้างหัวตารางถ้ายังไม่มีข้อมูล
      if (sheet.getLastRow() == 0) {
        sheet.appendRow(["ID", "วันที่", "โรงเรียน", "จังหวัด", "ประเภท", "รายละเอียด", "รูปภาพ", "สถานะ"]);
      }
      
      // จัดการรูปภาพ (ใช้ฟังก์ชัน =IMAGE เพื่อแสดงรูปแรกในเซลล์)
      var imageUrls = data.image_url ? data.image_url.split(',') : [];
      var imageFormula = imageUrls.length > 0 ? '=IMAGE("' + imageUrls[0] + '")' : "";
      
      // เพิ่มข้อมูลลงในแถวใหม่
      sheet.appendRow([
        data.id,
        data.incident_date,
        data.school_name,
        data.province,
        data.category,
        data.description,
        imageFormula,
        data.status
      ]);

      // --- ส่งแจ้งเตือน LINE จาก Apps Script (Optional) ---
      var message = "🚨 แจ้งเหตุใหม่ (Sheets Sync)\\n" +
                    "โรงเรียน: " + data.school_name + "\\n" +
                    "ประเภท: " + data.category + "\\n" +
                    "รายละเอียด: " + data.description;
      
      // ปลดคอมเมนต์บรรทัดล่างเพื่อใช้งาน
      // sendLineMessage(LINE_ACCESS_TOKEN, LINE_USER_ID, message);
      
      return ContentService.createTextOutput(JSON.stringify({ success: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function sendLineMessage(token, to, message) {
  var url = "https://api.line.me/v2/bot/message/push";
  var payload = {
    "to": to,
    "messages": [{ "type": "text", "text": message }]
  };
  var options = {
    "method": "post",
    "contentType": "application/json",
    "headers": { "Authorization": "Bearer " + token },
    "payload": JSON.stringify(payload),
    "muteHttpExceptions": true
  };
  UrlFetchApp.fetch(url, options);
}`;

    Swal.fire({
      title: 'Google Apps Script Code',
      html: `<div class="text-left"><p class="text-xs text-slate-500 mb-2">คัดลอกโค้ดด้านล่างไปวางใน Apps Script ของคุณ:</p><pre class="bg-slate-900 text-emerald-400 p-4 rounded-xl text-[10px] overflow-x-auto font-mono leading-relaxed">${code}</pre></div>`,
      width: '600px',
      confirmButtonText: 'ปิด',
      confirmButtonColor: '#059669'
    });
  };

  if (loading) return <div className="p-8 text-center text-slate-500">กำลังโหลดการตั้งค่า...</div>;

  return (
    <div className="max-w-4xl space-y-8 pb-12">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">ตั้งค่าระบบ</h2>
        <p className="text-slate-500">จัดการการแจ้งเตือนและการเชื่อมต่อข้อมูลภายนอก</p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* LINE Messaging API Settings */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center space-x-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">LINE Messaging API</h3>
              <p className="text-xs text-slate-500">ตั้งค่าการแจ้งเตือนผ่าน LINE Official Account (แทน LINE Notify ที่ปิดตัวลง)</p>
            </div>
          </div>
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">Channel Access Token</label>
                <div className="relative">
                  <input 
                    type={showLineToken ? "text" : "password"}
                    className="w-full pl-4 pr-12 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="ใส่ Channel Access Token..."
                    value={settings.line_channel_access_token}
                    onChange={(e) => setSettings({ ...settings, line_channel_access_token: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLineToken(!showLineToken)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors"
                  >
                    {showLineToken ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">User ID / Group ID (ไม่บังคับ)</label>
                <input 
                  type="text"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="ใส่ ID ผู้รับ (หากว่างไว้จะส่งหาทุกคนที่ติดตาม)"
                  value={settings.line_user_id}
                  onChange={(e) => setSettings({ ...settings, line_user_id: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button 
                type="button"
                onClick={testLineNotify}
                className="px-6 py-3 border border-emerald-200 text-emerald-600 rounded-xl font-bold hover:bg-emerald-50 transition-all flex items-center cursor-pointer"
              >
                <Send className="h-4 w-4 mr-2" />
                ทดสอบส่งข้อความ
              </button>
            </div>
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
              <p className="text-xs text-amber-700 leading-relaxed">
                <strong>มืออาชีพ:</strong> หากคุณไม่ระบุ User ID ระบบจะใช้โหมด <strong>Broadcast</strong> เพื่อส่งแจ้งเตือนหาทุกคนที่ติดตาม Bot ตัวนี้ทันที (สะดวกมากสำหรับทีมงานหลายคน) <br/>
                สร้าง Token ได้ที่ <a href="https://developers.line.biz/" target="_blank" className="underline font-bold">LINE Developers Console</a>
              </p>
            </div>
          </div>
        </div>

        {/* Email Settings */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Email Notification</h3>
              <p className="text-xs text-slate-500">ตั้งค่าการส่งอีเมลแจ้งเตือน (SMTP)</p>
            </div>
          </div>
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">อีเมลผู้ส่ง (Gmail)</label>
                <input 
                  type="email"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="example@gmail.com"
                  value={settings.email_sender}
                  onChange={(e) => setSettings({ ...settings, email_sender: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">App Password</label>
                <div className="relative">
                  <input 
                    type={showEmailPass ? "text" : "password"}
                    className="w-full pl-4 pr-12 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="รหัสผ่านแอป 16 หลัก"
                    value={settings.email_password}
                    onChange={(e) => setSettings({ ...settings, email_password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowEmailPass(!showEmailPass)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors"
                  >
                    {showEmailPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-bold text-slate-700">อีเมลผู้รับ (คั่นด้วยเครื่องหมายคอมม่า ,)</label>
                <textarea 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 min-h-[100px]"
                  placeholder="admin1@example.com, admin2@example.com"
                  value={settings.email_recipients}
                  onChange={(e) => setSettings({ ...settings, email_recipients: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button 
                type="button"
                onClick={testEmail}
                className="px-6 py-3 border border-blue-200 text-blue-600 rounded-xl font-bold hover:bg-blue-50 transition-all flex items-center cursor-pointer"
              >
                <Send className="h-4 w-4 mr-2" />
                ทดสอบส่งอีเมล
              </button>
            </div>
          </div>
        </div>

        {/* Google Sheets Sync */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-emerald-50/30 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-100">
                <RefreshCw className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Google Sheets Sync</h3>
                <p className="text-xs text-slate-500">สำรองและเชื่อมต่อข้อมูลเหตุการณ์ไปยัง Google Sheets</p>
              </div>
            </div>
            <div className="hidden md:block">
              <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-wider">Automated Backup</span>
            </div>
          </div>
          
          <div className="p-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-bold text-slate-700 flex items-center">
                      Web App URL (Google Apps Script)
                      <AlertCircle className="h-3.5 w-3.5 ml-1.5 text-slate-400" />
                    </label>
                  </div>
                  <div className="relative group">
                    <input 
                      type="url"
                      className="w-full pl-4 pr-12 py-4 rounded-2xl border border-slate-200 outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all bg-slate-50/50 focus:bg-white text-slate-600 font-medium"
                      placeholder="https://script.google.com/macros/s/.../exec"
                      value={settings.google_sheet_url}
                      onChange={(e) => setSettings({ ...settings, google_sheet_url: e.target.value })}
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-emerald-500 transition-colors">
                      <Send className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    * ระบบจะส่งข้อมูลเหตุการณ์ใหม่ไปยัง URL นี้โดยอัตโนมัติในรูปแบบ JSON POST Request
                  </p>
                </div>

                <div className="flex items-center space-x-3">
                  <button 
                    type="button"
                    onClick={testGoogleSheets}
                    className="px-6 py-3 border border-emerald-200 text-emerald-600 rounded-xl font-bold hover:bg-emerald-50 transition-all flex items-center cursor-pointer text-sm"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    ทดสอบการเชื่อมต่อ Sheets
                  </button>
                  <button 
                    type="button"
                    onClick={showCodeExample}
                    className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all flex items-center cursor-pointer text-sm"
                  >
                    <AlertCircle className="h-4 w-4 mr-2" />
                    ดูตัวอย่าง Code (Apps Script)
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center">
                  <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-500" />
                  Quick Setup Guide
                </h4>
                <ul className="space-y-3">
                  {[
                    "สร้าง Google Sheet และไปที่ Apps Script",
                    "วาง Code สำหรับรับข้อมูล (doPost)",
                    "กด Deploy เป็น Web App (เลือก Anyone)",
                    "คัดลอก URL มาวางในช่องด้านซ้าย"
                  ].map((step, i) => (
                    <li key={i} className="flex items-start text-[11px] text-slate-500">
                      <span className="w-4 h-4 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[9px] font-bold mr-2 mt-0.5 shrink-0">{i+1}</span>
                      {step}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <button 
            type="submit"
            disabled={saving}
            className="flex items-center space-x-2 px-10 py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 disabled:opacity-50 cursor-pointer"
          >
            {saving ? <RefreshCw className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าทั้งหมด'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
