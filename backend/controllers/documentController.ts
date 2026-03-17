import { Request, Response, NextFunction } from 'express';
import { supabase, supabaseAdmin } from '../../database/supabase.ts';
import { normalizeUrl } from '../utils/urlUtils.ts';

export const getDocuments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Check if image_url column exists by doing a simple select
    const { data, error } = await supabase.from('documents').select('*').order('date', { ascending: false }).order('id', { ascending: false });
    
    if (error) {
      // If column image_url is missing, try to add it (this might fail if not admin, but we try)
      if ((error as any).code === '42703' || error.message?.includes('image_url') || error.message?.includes('column')) {
        console.error('****************************************************************');
        console.error('MIGRATION REQUIRED: The "documents" table is missing the "image_url" column.');
        console.error('Please run the following SQL in your Supabase SQL Editor:');
        console.error('ALTER TABLE documents ADD COLUMN image_url TEXT;');
        console.error('****************************************************************');
      }
      throw error;
    }
    
    // Normalize URLs
    const normalizedData = data.map((item: any) => ({
      ...item,
      file_url: normalizeUrl(item.file_url, req),
      image_url: normalizeUrl(item.image_url, req)
    }));
    
    res.json(normalizedData);
  } catch (error) {
    next(error);
  }
};

export const createDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, file_url, image_url, date } = req.body;
    
    if (!title || !file_url) {
      return res.status(400).json({ success: false, message: 'กรุณากรอกชื่อเอกสารและ URL ไฟล์' });
    }

    console.log('Creating document:', { title, file_url, image_url, date });

    let insertResult = await supabaseAdmin
      .from('documents')
      .insert([{ 
        title, 
        file_url, 
        image_url: image_url || null, 
        date: date || new Date().toISOString().split('T')[0] 
      }])
      .select();

    // If error is "column image_url does not exist", retry without it
    const isMissingColumnError = insertResult.error && (
      (insertResult.error as any).code === '42703' || 
      (insertResult.error as any).message?.includes('image_url') ||
      (insertResult.error as any).message?.includes('column')
    );

    if (isMissingColumnError) {
      console.error('****************************************************************');
      console.error('MIGRATION REQUIRED: The "documents" table is missing the "image_url" column.');
      console.error('Please run the following SQL in your Supabase SQL Editor:');
      console.error('ALTER TABLE documents ADD COLUMN image_url TEXT;');
      console.error('****************************************************************');
      
      insertResult = await supabaseAdmin
        .from('documents')
        .insert([{ 
          title, 
          file_url, 
          date: date || new Date().toISOString().split('T')[0] 
        }])
        .select();
    }

    const { data, error } = insertResult;
    if (error) {
      console.error('Supabase insert error:', JSON.stringify(error, null, 2));
      throw error;
    }

    if (!data || data.length === 0) {
      throw new Error('ไม่สามารถบันทึกข้อมูลได้: ไม่มีการตอบกลับจากฐานข้อมูล');
    }

    res.status(201).json({ success: true, id: data[0].id });
  } catch (error) {
    console.error('createDocument controller error:', error);
    next(error);
  }
};

export const updateDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { title, file_url, image_url, date } = req.body;

    console.log('Updating document:', id, { title, file_url, image_url, date });

    let updateResult = await supabaseAdmin
      .from('documents')
      .update({ 
        title, 
        file_url, 
        image_url: image_url || null, 
        date: date || new Date().toISOString().split('T')[0] 
      })
      .eq('id', id);

    // If error is "column image_url does not exist", retry without it
    const isMissingColumnError = updateResult.error && (
      (updateResult.error as any).code === '42703' || 
      (updateResult.error as any).message?.includes('image_url') ||
      (updateResult.error as any).message?.includes('column')
    );

    if (isMissingColumnError) {
      console.error('****************************************************************');
      console.error('MIGRATION REQUIRED: The "documents" table is missing the "image_url" column.');
      console.error('Please run the following SQL in your Supabase SQL Editor:');
      console.error('ALTER TABLE documents ADD COLUMN image_url TEXT;');
      console.error('****************************************************************');
      
      updateResult = await supabaseAdmin
        .from('documents')
        .update({ 
          title, 
          file_url, 
          date: date || new Date().toISOString().split('T')[0] 
        })
        .eq('id', id);
    }

    const { error } = updateResult;
    if (error) {
      console.error('Supabase update error:', JSON.stringify(error, null, 2));
      throw error;
    }

    res.json({ success: true });
  } catch (error) {
    console.error('updateDocument controller error:', error);
    next(error);
  }
};

export const deleteDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin.from('documents').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
