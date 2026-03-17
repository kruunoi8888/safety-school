import { Request, Response, NextFunction } from 'express';
import { supabase, supabaseAdmin } from '../../database/supabase.ts';
import bcrypt from 'bcryptjs';

export const getUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, error } = await supabase.from('users').select('id, username, name, role, school_id, created_at, avatar_url').order('id', { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password, name, role, school_id, avatar_url } = req.body;
    const password_hash = bcrypt.hashSync(password, 10);
    const { data, error } = await supabaseAdmin
      .from('users')
      .insert([{ username, password_hash, name, role, school_id, avatar_url }])
      .select();
    
    if (error) {
      if (error.code === '23505') {
        return res.status(400).json({ success: false, message: 'ชื่อผู้ใช้งานนี้มีอยู่ในระบบแล้ว' });
      }
      throw error;
    }
    res.status(201).json({ success: true, id: data[0].id });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { username, password, name, role, school_id, avatar_url } = req.body;
    
    const updateData: any = { username, name, role, school_id, avatar_url };
    if (password) {
      updateData.password_hash = bcrypt.hashSync(password, 10);
    }
    
    const { error } = await supabaseAdmin
      .from('users')
      .update(updateData)
      .eq('id', id);
      
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin.from('users').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
