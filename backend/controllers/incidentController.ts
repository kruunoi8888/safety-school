import { Request, Response, NextFunction } from 'express';
import { supabase, supabaseAdmin } from '../../database/supabase.ts';
import { z } from 'zod';
import { normalizeUrl } from '../utils/urlUtils.ts';
import * as notificationService from '../services/notificationService.ts';

// ... (schema remains same)

const incidentSchema = z.object({
  school_id: z.number(),
  category: z.string().min(1, 'กรุณาเลือกหมวดหมู่'),
  subcategory: z.string().optional(),
  involved_person: z.string().optional(),
  description: z.string().min(1, 'กรุณากรอกรายละเอียด'),
  incident_date: z.string(),
  image_url: z.string().optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
  reporter_name: z.string().optional(),
  reporter_phone: z.string().optional(),
});

export const getIncidents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, error } = await supabase
      .from('incidents')
      .select(`
        *,
        schools (
          school_name,
          province
        )
      `)
      .order('incident_date', { ascending: false })
      .order('id', { ascending: false });
    
    if (error) {
      // If it fails because of missing column, try selecting without problematic columns
      if (error.message.includes('column') || error.message.includes('involved_person') || error.message.includes('reporter')) {
        console.warn('Missing some columns in incidents table. Retrying select with basic fields.');
        const retryResult = await supabase
          .from('incidents')
          .select(`
            id, school_id, category, subcategory, description, incident_date, status, image_url, created_at,
            involved_person,
            schools (
              school_name,
              province
            )
          `)
          .order('incident_date', { ascending: false })
          .order('id', { ascending: false });
        
        if (retryResult.error) throw retryResult.error;
        
        const flattened = retryResult.data.map((item: any) => ({
          ...item,
          school_name: item.schools?.school_name,
          province: item.schools?.province,
          image_url: normalizeUrl(item.image_url, req),
          involved_person: item.involved_person || 'ไม่ระบุ'
        }));
        
        return res.json(flattened);
      }
      throw error;
    }
    
    const flattened = data.map((item: any) => ({
      ...item,
      school_name: item.schools?.school_name,
      province: item.schools?.province,
      image_url: normalizeUrl(item.image_url, req)
    }));
    
    res.json(flattened);
  } catch (error) {
    next(error);
  }
};

export const createIncident = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = incidentSchema.parse(req.body);
    
    // Try to insert with all fields
    let insertResult = await supabaseAdmin
      .from('incidents')
      .insert([{ ...validatedData, status: 'pending' }])
      .select();
    
    // If it fails because of missing columns, try removing them one by one
    if (insertResult.error && (insertResult.error.message.includes('column') || insertResult.error.message.includes('does not exist'))) {
      console.warn('Missing columns in incidents table. Attempting graceful fallback...');
      
      // Basic fields that we are sure exist in the schema
      const basicData: any = {
        school_id: validatedData.school_id,
        category: validatedData.category,
        subcategory: validatedData.subcategory,
        description: validatedData.description,
        incident_date: validatedData.incident_date,
        image_url: validatedData.image_url,
        involved_person: validatedData.involved_person,
        status: 'pending'
      };

      // Try adding optional fields if they don't cause error
      // If this still fails, we'll try an even more basic set
      insertResult = await supabaseAdmin
        .from('incidents')
        .insert([basicData])
        .select();

      if (insertResult.error && (insertResult.error.message.includes('column') || insertResult.error.message.includes('does not exist'))) {
        // Try without image_url
        const noImageData = { ...basicData };
        delete noImageData.image_url;
        
        insertResult = await supabaseAdmin
          .from('incidents')
          .insert([noImageData])
          .select();
          
        if (insertResult.error && (insertResult.error.message.includes('column') || insertResult.error.message.includes('does not exist'))) {
          // Try minimal data (only required columns)
          const minimalData = {
            school_id: validatedData.school_id,
            category: validatedData.category,
            description: validatedData.description,
            incident_date: validatedData.incident_date,
            status: 'pending'
          };
          insertResult = await supabaseAdmin
            .from('incidents')
            .insert([minimalData])
            .select();
        }
      }
        
      // If still error, it's a real problem
      if (insertResult.error) throw insertResult.error;
    }
    
    const { data, error } = insertResult;
    if (error) throw error;
    
    const incidentId = data[0].id;

    // Trigger notifications in background
    (async () => {
      try {
        const { data: school } = await supabase.from('schools').select('school_name, province').eq('id', validatedData.school_id).single();

        const message = `🚨 แจ้งเหตุใหม่!\nโรงเรียน: ${school?.school_name || 'ไม่ระบุ'}\nจังหวัด: ${school?.province || 'ไม่ระบุ'}\nประเภท: ${validatedData.category}\nเกิดขึ้นกับ: ${validatedData.involved_person || 'ไม่ระบุ'}\nรายละเอียด: ${validatedData.description}\nวันที่: ${validatedData.incident_date}`;

        // LINE Notification
        await notificationService.sendLineMessage(message);

        // Email Notification
        await notificationService.sendEmailMessage(`🚨 แจ้งเหตุใหม่: ${validatedData.category}`, message);

        // Google Sheets Sync
        await notificationService.syncToSheets({
          action: 'add_incident',
          id: incidentId,
          school_name: school?.school_name,
          province: school?.province,
          category: validatedData.category,
          subcategory: validatedData.subcategory,
          involved_person: validatedData.involved_person,
          description: validatedData.description,
          incident_date: validatedData.incident_date,
          image_url: validatedData.image_url,
          status: 'pending'
        });
      } catch (err) {
        console.error('Notification background error:', err);
      }
    })();

    res.status(201).json({ success: true, id: incidentId });
  } catch (error) {
    next(error);
  }
};

export const updateIncidentStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const user = (req as any).user;

    // Check if user is School Staff and if they own this incident
    if (user.role === 'School Staff') {
      const { data: incident } = await supabaseAdmin.from('incidents').select('school_id').eq('id', id).single();
      if (!incident || incident.school_id !== user.school_id) {
        return res.status(403).json({ message: 'ไม่มีสิทธิ์แก้ไขสถานะเหตุการณ์นี้' });
      }
    }
    
    const { error } = await supabaseAdmin
      .from('incidents')
      .update({ status })
      .eq('id', id);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const updateIncident = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const validatedData = incidentSchema.parse(req.body);
    const user = (req as any).user;

    // Check if user is School Staff and if they own this incident
    if (user.role === 'School Staff') {
      const { data: incident } = await supabaseAdmin.from('incidents').select('school_id').eq('id', id).single();
      if (!incident || incident.school_id !== user.school_id) {
        return res.status(403).json({ message: 'ไม่มีสิทธิ์แก้ไขเหตุการณ์นี้' });
      }
    }

    // Try to update with all fields
    let updateResult = await supabaseAdmin
      .from('incidents')
      .update(validatedData)
      .eq('id', id);

    // If it fails because of missing columns, try removing them one by one
    if (updateResult.error && (updateResult.error.message.includes('column') || updateResult.error.message.includes('does not exist'))) {
      console.warn('Missing columns in incidents table during update. Attempting graceful fallback...');
      
      const dataToUpdate: any = { ...validatedData };
      
      // Remove fields that are likely to be missing if the schema is old
      delete dataToUpdate.severity;
      delete dataToUpdate.reporter_name;
      delete dataToUpdate.reporter_phone;

      updateResult = await supabaseAdmin
        .from('incidents')
        .update(dataToUpdate)
        .eq('id', id);
        
      if (updateResult.error && (updateResult.error.message.includes('column') || updateResult.error.message.includes('does not exist'))) {
        // Try even more basic update
        const minimalUpdate = {
          category: validatedData.category,
          subcategory: validatedData.subcategory,
          involved_person: validatedData.involved_person,
          description: validatedData.description,
          incident_date: validatedData.incident_date,
          image_url: validatedData.image_url
        };
        
        updateResult = await supabaseAdmin
          .from('incidents')
          .update(minimalUpdate)
          .eq('id', id);
      }
    }

    const { error } = updateResult;
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const deleteIncident = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;

    // Check if user is School Staff and if they own this incident
    if (user.role === 'School Staff') {
      const { data: incident } = await supabaseAdmin.from('incidents').select('school_id').eq('id', id).single();
      if (!incident || incident.school_id !== user.school_id) {
        return res.status(403).json({ message: 'ไม่มีสิทธิ์ลบเหตุการณ์นี้' });
      }
    }

    const { error } = await supabaseAdmin.from('incidents').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
