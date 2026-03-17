import { Request, Response, NextFunction } from 'express';
import { supabase, supabaseAdmin } from '../../database/supabase.ts';
import { normalizeUrl, normalizeUrls } from '../utils/urlUtils.ts';

export const getNews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, error } = await supabase.from('news').select('*').order('date', { ascending: false }).order('id', { ascending: false });
    if (error) {
      throw error;
    }
    
    // Normalize URLs and ensure views exists
    const normalizedData = data.map((item: any) => ({
      ...item,
      views: item.views || 0,
      image: normalizeUrl(item.image, req),
      gallery: normalizeUrls(item.gallery, req)
    }));
    
    res.json(normalizedData);
  } catch (error) {
    next(error);
  }
};

export const getNewsById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase.from('news').select('*').eq('id', id).single();
    if (error) {
      throw error;
    }
    
    // Normalize URLs
    if (data) {
      data.views = data.views || 0;
      data.image = normalizeUrl(data.image, req);
      data.gallery = normalizeUrls(data.gallery, req);
    }
    
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const incrementNewsViews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    
    // Get current views
    const { data: news, error: fetchError } = await supabase
      .from('news')
      .select('views')
      .eq('id', id)
      .single();
      
    if (fetchError) {
      console.error('Error fetching news for view increment:', fetchError.message);
      return res.json({ success: false, message: fetchError.message });
    }
    
    const currentViews = news?.views || 0;
    
    // Increment views
    const { error: updateError } = await supabaseAdmin
      .from('news')
      .update({ views: currentViews + 1 })
      .eq('id', id);
      
    if (updateError) {
      console.warn('Failed to increment views:', updateError.message);
      return res.json({ success: false, message: updateError.message });
    }
    
    res.json({ success: true, views: currentViews + 1 });
  } catch (error: any) {
    console.error('Error incrementing news views:', error?.message || error);
    res.json({ success: false, error: error?.message || 'Unknown error' });
  }
};

export const createNews = async (req: Request, res: Response, next: NextFunction) => {
  console.log('POST /api/news hit');
  try {
    const { title, image, content, date, gallery = [] } = req.body;
    
    // Use current time if date is not provided
    const finalDate = date || new Date().toISOString(); 

    console.log('Creating news with data:', { title, image, content, date: finalDate, gallery });
    
    // Ensure gallery is an array of strings
    const galleryArray = Array.isArray(gallery) ? gallery : [];
    
    let { data, error } = await supabaseAdmin
      .from('news')
      .insert([{ title, image, content, date: finalDate, gallery: galleryArray, views: 0 }])
      .select();
      
    // Handle missing column or type mismatch
    if (error) {
      const errorMsg = error.message.toLowerCase();
      const isMissingColumn = errorMsg.includes('column "gallery" of relation "news" does not exist') ||
                             errorMsg.includes("could not find the 'gallery' column") ||
                             errorMsg.includes("column \"gallery\" does not exist");
      
      if (isMissingColumn) {
        console.warn('Gallery column missing in Supabase "news" table. Falling back to basic creation.');
        const result = await supabaseAdmin
          .from('news')
          .insert([{ title, image, content, date }])
          .select();
        data = result.data;
        error = result.error;
      } else {
        // Try stringifying gallery if it was an array and failed (might be a text column)
        console.log('Attempting to save gallery as stringified JSON...');
        const stringifiedGallery = JSON.stringify(galleryArray);
        const result = await supabaseAdmin
          .from('news')
          .insert([{ title, image, content, date, gallery: stringifiedGallery }])
          .select();
        
        if (!result.error) {
          data = result.data;
          error = null;
        } else {
          // If still error, try one last time without gallery to at least save the news
          console.warn('Still failing to save with gallery, saving without it.');
          const finalResult = await supabaseAdmin
            .from('news')
            .insert([{ title, image, content, date }])
            .select();
          data = finalResult.data;
          error = finalResult.error;
        }
      }
    }

    if (error) {
      console.error('Supabase error creating news:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      throw new Error('ไม่สามารถสร้างข่าวประชาสัมพันธ์ได้: ไม่ได้รับข้อมูลตอบกลับจากฐานข้อมูล');
    }

    res.status(201).json({ success: true, id: data[0].id });
  } catch (error) {
    next(error);
  }
};

export const updateNews = async (req: Request, res: Response, next: NextFunction) => {
  console.log(`PUT /api/news/${req.params.id} hit`);
  try {
    const { id } = req.params;
    const { title, image, content, date, gallery = [] } = req.body;
    console.log(`Updating news ${id} with data:`, { title, image, content, date, gallery });
    
    // Ensure gallery is an array of strings
    const galleryArray = Array.isArray(gallery) ? gallery : [];
    
    let { error } = await supabaseAdmin
      .from('news')
      .update({ title, image, content, date, gallery: galleryArray })
      .eq('id', id);
      
    if (error) {
      const errorMsg = error.message.toLowerCase();
      const isMissingColumn = errorMsg.includes('column "gallery" of relation "news" does not exist') ||
                             errorMsg.includes("could not find the 'gallery' column") ||
                             errorMsg.includes("column \"gallery\" does not exist");
      
      if (isMissingColumn) {
        console.warn('Gallery column missing in Supabase "news" table. Falling back to basic update.');
        const result = await supabaseAdmin
          .from('news')
          .update({ title, image, content, date })
          .eq('id', id);
        error = result.error;
      } else {
        // Try stringifying gallery if it was an array and failed
        console.log('Attempting to update gallery as stringified JSON...');
        const stringifiedGallery = JSON.stringify(galleryArray);
        const result = await supabaseAdmin
          .from('news')
          .update({ title, image, content, date, gallery: stringifiedGallery })
          .eq('id', id);
        
        if (!result.error) {
          error = null;
        } else {
          // Final fallback
          console.warn('Still failing to update with gallery, updating without it.');
          const finalResult = await supabaseAdmin
            .from('news')
            .update({ title, image, content, date })
            .eq('id', id);
          error = finalResult.error;
        }
      }
    }

    if (error) {
      console.error(`Supabase error updating news ${id}:`, error);
      throw error;
    }
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const deleteNews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin.from('news').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
