import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatThaiDate(date: string | Date | undefined, includeTime: boolean = false) {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  
  const formattedDate = new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Bangkok'
  }).format(d);

  if (includeTime) {
    const timePart = new Intl.DateTimeFormat('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Bangkok'
    }).format(d);
    return `${formattedDate} ${timePart} น.`;
  }
  return formattedDate;
}

export function formatThaiDateTime(date: string | Date | undefined) {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  
  // Use Intl to ensure Thailand timezone and Buddhist calendar
  const datePart = new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Bangkok'
  }).format(d);

  const timePart = new Intl.DateTimeFormat('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Bangkok'
  }).format(d);
  
  return `${datePart} ${timePart} น.`;
}

export function formatThaiFullDate(date: string | Date | undefined) {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Bangkok'
  }).format(d);
}

export function getCurrentThaiTime() {
  const now = new Date();
  return {
    date: new Intl.DateTimeFormat('th-TH', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Bangkok'
    }).format(now),
    time: new Intl.DateTimeFormat('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Asia/Bangkok'
    }).format(now)
  };
}

export const PROVINCES = [
  'กรุงเทพมหานคร', 'กระบี่', 'กาญจนบุรี', 'กาฬสินธุ์', 'กำแพงเพชร', 'ขอนแก่น', 'จันทบุรี', 'ฉะเชิงเทรา', 'ชลบุรี', 'ชัยนาท', 'ชัยภูมิ', 'ชุมพร', 'เชียงราย', 'เชียงใหม่', 'ตรัง', 'ตราด', 'ตาก', 'นครนายก', 'นครปฐม', 'นครพนม', 'นครราชสีมา', 'นครศรีธรรมราช', 'นครสวรรค์', 'นนทบุรี', 'นราธิวาส', 'น่าน', 'บึงกาฬ', 'บุรีรัมย์', 'ปทุมธานี', 'ประจวบคีรีขันธ์', 'ปราจีนบุรี', 'ปัตตานี', 'พระนครศรีอยุธยา', 'พะเยา', 'พังงา', 'พัทลุง', 'พิจิตร', 'พิษณุโลก', 'เพชรบุรี', 'เพชรบูรณ์', 'แพร่', 'ภูเก็ต', 'มหาสารคาม', 'มุกดาหาร', 'แม่ฮ่องสอน', 'ยโสธร', 'ยะลา', 'ร้อยเอ็ด', 'ระนอง', 'ระยอง', 'ราชบุรี', 'ลพบุรี', 'ลำปาง', 'ลำพูน', 'เลย', 'ศรีสะเกษ', 'สกลนคร', 'สงขลา', 'สตูล', 'สมุทรปราการ', 'สมุทรสงคราม', 'สมุทรสาคร', 'สระแก้ว', 'สระบุรี', 'สิงห์บุรี', 'สุโขทัย', 'สุพรรณบุรี', 'สุราษฎร์ธานี', 'สุรินทร์', 'หนองคาย', 'หนองบัวลำภู', 'อ่างทอง', 'อำนาจเจริญ', 'อุดรธานี', 'อุตรดิตถ์', 'อุทัยธานี', 'อุบลราชธานี'
];

export const INCIDENT_STRUCTURE = [
  {
    category: 'ภัยที่เกิดจากการใช้ความรุนแรงของมนุษย์ (Violence)',
    subcategories: [
      'การล่วงละเมิดทางเพศ',
      'การทะเลาะวิวาท',
      'การกลั่นแกล้งรังแก',
      'การชุมนุมประท้วงและการจลาจล',
      'การก่อวินาศกรรม',
      'การระเบิด',
      'สารเคมีและวัตถุอันตรายทำให้เกิดมลภาวะเป็นพิษ',
      'การล่อลวง ลักพาตัว'
    ]
  },
  {
    category: 'ภัยที่เกิดจากอุบัติเหตุ (Accident)',
    subcategories: [
      'ภัยธรรมชาติ (แผ่นดินไหว น้ำท่วม แผ่นดินถล่ม ฯลฯ)',
      'ภัยจากอาคารเรียน สิ่งก่อสร้าง',
      'ภัยจากยานพาหนะ',
      'ภัยจากการจัดกิจกรรม',
      'ภัยจากเครื่องมือ อุปกรณ์'
    ]
  },
  {
    category: 'ภัยที่เกิดจากการถูกละเมิดสิทธิ์ (Right)',
    subcategories: [
      'การถูกปล่อยปละ ละเลย ทอดทิ้ง',
      'การคุกคามทางเพศ',
      'การไม่ได้รับความเป็นธรรมจากสังคม'
    ]
  },
  {
    category: 'ภัยที่เกิดจากผลกระทบทางสุขภาวะทางกายและจิตใจ (Unhealthiness)',
    subcategories: [
      'โรคทางจิตเวช',
      'การติดเกม',
      'สารเสพติด',
      'โรคอุบัติใหม่',
      'ภัยไซเบอร์',
      'การพนัน',
      'มลภาวะเป็นพิษ',
      'โรคระบาดในสัตว์',
      'ภาวะทุพโภชนาการ'
    ]
  }
];

export const INCIDENT_CATEGORIES = INCIDENT_STRUCTURE.map(i => i.category);

export const SCHOOL_TYPES = [
  'โรงเรียนเฉพาะความพิการ', 'ศูนย์การศึกษาพิเศษ', 'โรงเรียนการศึกษาสงเคราะห์'
];

export const INVOLVED_PERSONS = ['นักเรียน', 'ครูและบุคลากร', 'สถานศึกษา'];

export function analyzeIncidentKeywords(description: string) {
  const text = description.toLowerCase();
  
  // Violence
  if (text.includes('ตบ') || text.includes('ตี') || text.includes('ชก') || text.includes('ต่อย') || text.includes('ทะเลาะ') || text.includes('รุม') || text.includes('ทำร้าย')) {
    return { category: 'ภัยที่เกิดจากการใช้ความรุนแรงของมนุษย์ (Violence)', subcategory: 'การทะเลาะวิวาท' };
  }
  if (text.includes('ล่วงละเมิด') || text.includes('ข่มขืน') || text.includes('อนาจาร') || text.includes('ทางเพศ') || text.includes('ลวนลาม')) {
    return { category: 'ภัยที่เกิดจากการใช้ความรุนแรงของมนุษย์ (Violence)', subcategory: 'การล่วงละเมิดทางเพศ' };
  }
  if (text.includes('แกล้ง') || text.includes('บูลลี่') || text.includes('bully') || text.includes('ล้อ') || text.includes('เหยียด')) {
    return { category: 'ภัยที่เกิดจากการใช้ความรุนแรงของมนุษย์ (Violence)', subcategory: 'การกลั่นแกล้งรังแก' };
  }
  if (text.includes('ลักพาตัว') || text.includes('ล่อลวง') || text.includes('หายตัว')) {
    return { category: 'ภัยที่เกิดจากการใช้ความรุนแรงของมนุษย์ (Violence)', subcategory: 'การล่อลวง ลักพาตัว' };
  }
  
  // Accident
  if (text.includes('รถ') || text.includes('ชน') || text.includes('ถนน') || text.includes('มอเตอร์ไซค์') || text.includes('จักรยาน')) {
    return { category: 'ภัยที่เกิดจากอุบัติเหตุ (Accident)', subcategory: 'ภัยจากยานพาหนะ' };
  }
  if (text.includes('ล้ม') || text.includes('ตก') || text.includes('อาคาร') || text.includes('ตึก') || text.includes('ฝ้า') || text.includes('เพดาน')) {
    return { category: 'ภัยที่เกิดจากอุบัติเหตุ (Accident)', subcategory: 'ภัยจากอาคารเรียน สิ่งก่อสร้าง' };
  }
  if (text.includes('ไฟไหม้') || text.includes('เพลิง') || text.includes('ระเบิด')) {
    return { category: 'ภัยที่เกิดจากอุบัติเหตุ (Accident)', subcategory: 'ภัยจากเครื่องมือ อุปกรณ์' };
  }
  
  // Unhealthiness
  if (text.includes('ยาเสพติด') || text.includes('บุหรี่') || text.includes('เหล้า') || text.includes('กัญชา') || text.includes('ยาบ้า')) {
    return { category: 'ภัยที่เกิดจากผลกระทบทางสุขภาวะทางกายและจิตใจ (Unhealthiness)', subcategory: 'สารเสพติด' };
  }
  if (text.includes('เกม') || text.includes('ติดเกม') || text.includes('rov') || text.includes('free fire')) {
    return { category: 'ภัยที่เกิดจากผลกระทบทางสุขภาวะทางกายและจิตใจ (Unhealthiness)', subcategory: 'การติดเกม' };
  }
  if (text.includes('ซึมเศร้า') || text.includes('เครียด') || text.includes('ฆ่าตัวตาย') || text.includes('ทำร้ายตัวเอง')) {
    return { category: 'ภัยที่เกิดจากผลกระทบทางสุขภาวะทางกายและจิตใจ (Unhealthiness)', subcategory: 'โรคทางจิตเวช' };
  }
  if (text.includes('พนัน') || text.includes('สล็อต') || text.includes('แทง')) {
    return { category: 'ภัยที่เกิดจากผลกระทบทางสุขภาวะทางกายและจิตใจ (Unhealthiness)', subcategory: 'การพนัน' };
  }

  return null;
}

export const STATUS_CONFIG = {
  pending: {
    label: 'รอดำเนินการ',
    color: 'amber',
    bg: 'bg-amber-100',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500'
  },
  processing: {
    label: 'กำลังดำเนินการ',
    color: 'blue',
    bg: 'bg-blue-100',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-500'
  },
  resolved: {
    label: 'แก้ไขแล้ว',
    color: 'emerald',
    bg: 'bg-emerald-100',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500'
  },
  rejected: {
    label: 'ปฏิเสธ',
    color: 'red',
    bg: 'bg-red-100',
    text: 'text-red-700',
    border: 'border-red-200',
    dot: 'bg-red-500'
  }
};
