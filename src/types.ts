export interface School {
  id: number;
  school_name: string;
  province: string;
  type: string;
  latitude: number;
  longitude: number;
  phone: string;
  email: string;
  logo_url?: string;
}

export interface Incident {
  id: number;
  school_id: number;
  school_name?: string;
  province?: string;
  category: string;
  subcategory: string;
  involved_person?: string;
  description: string;
  incident_date: string;
  status: 'pending' | 'resolved' | 'investigating';
  image_url?: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

export interface News {
  id: number;
  title: string;
  image: string;
  content: string;
  date: string;
  gallery?: string[];
  views?: number;
}

export interface Document {
  id: number;
  title: string;
  file_url: string;
  image_url?: string;
  date: string;
}

export interface User {
  id: number;
  username: string;
  name: string;
  role: string;
  school_id?: number;
  created_at?: string;
  avatar_url?: string;
}

export type Role = 'Admin Central' | 'Regional Office' | 'School Staff';
