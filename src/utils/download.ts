import Swal from 'sweetalert2';

export const downloadFile = async (url: string, filename: string) => {
  const loadingAlert = Swal.fire({
    title: 'กำลังเตรียมดาวน์โหลด...',
    text: 'กรุณารอสักครู่',
    allowOutsideClick: false,
    didOpen: () => {
      Swal.showLoading();
    }
  });

  try {
    // Try direct fetch first (works for same-origin or CORS-enabled)
    const response = await fetch(url);
    if (!response.ok) throw new Error('Network response was not ok');
    
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    window.URL.revokeObjectURL(blobUrl);
    Swal.close();
  } catch (error) {
    console.warn('Direct download failed, trying proxy:', error);
    
    // Fallback to proxy route for cross-origin files
    try {
      const proxyUrl = `/api/proxy-download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`;
      const link = document.createElement('a');
      link.href = proxyUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      Swal.close();
    } catch (proxyError) {
      console.error('Proxy download failed:', proxyError);
      // Last resort: open in new tab
      window.open(url, '_blank');
      Swal.close();
      
      Swal.fire({
        title: 'แจ้งเตือน',
        text: 'ไม่สามารถดาวน์โหลดอัตโนมัติได้ ระบบได้เปิดไฟล์ในหน้าต่างใหม่ให้ท่านแล้ว',
        icon: 'info',
        confirmButtonText: 'ตกลง'
      });
    }
  }
};
