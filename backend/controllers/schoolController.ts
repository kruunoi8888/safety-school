import { Request, Response, NextFunction } from 'express';
import { supabase, supabaseAdmin } from '../../database/supabase.ts';
import { z } from 'zod';
import { AuthRequest } from '../middleware/authMiddleware.ts';

const schoolSchema = z.object({
  school_name: z.string().min(1, 'กรุณากรอกชื่อโรงเรียน'),
  type: z.string().min(1, 'กรุณาเลือกประเภทโรงเรียน'),
  province: z.string().min(1, 'กรุณากรอกจังหวัด'),
  phone: z.string().optional().or(z.literal('')),
  email: z.string().email('รูปแบบอีเมลไม่ถูกต้อง').optional().or(z.literal('')),
  latitude: z.number(),
  longitude: z.number(),
});

export const getSchools = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, error } = await supabase.from('schools').select('*').order('id', { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const createSchool = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = schoolSchema.parse(req.body);
    const { data, error } = await supabaseAdmin
      .from('schools')
      .insert([validatedData])
      .select();
    
    if (error) throw error;
    res.status(201).json({ success: true, id: data[0].id });
  } catch (error) {
    next(error);
  }
};

export const updateSchool = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const user = req.user;

    if (user?.role === 'School Staff' && user.school_id !== parseInt(id)) {
      return res.status(403).json({ 
        success: false, 
        message: 'คุณไม่มีสิทธิ์แก้ไขข้อมูลโรงเรียนอื่น' 
      });
    }

    const validatedData = schoolSchema.parse(req.body);
    const { error } = await supabaseAdmin
      .from('schools')
      .update(validatedData)
      .eq('id', id);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const deleteSchool = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    // Delete associated incidents first
    await supabaseAdmin.from('incidents').delete().eq('school_id', id);
    const { error } = await supabaseAdmin.from('schools').delete().eq('id', id);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
