import { Request, Response, NextFunction } from "express";
import { supabase, supabaseAdmin } from "../../database/supabase.ts";

import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';

export const getSettings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, error } = await supabaseAdmin.from('settings').select('key, value');
    if (error) throw error;
    
    // Check if user is admin to decide whether to show sensitive keys
    let isAdmin = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        if (decoded && decoded.role === 'Admin Central') {
          isAdmin = true;
        }
      } catch (err) {
        // Token invalid, treat as guest
      }
    }

    const sensitiveKeys = [
      'line_channel_access_token', 
      'line_user_id', 
      'email_password', 
      'email_sender',
      'lineNotifyToken',
      'emailPassword'
    ];

    const settings: Record<string, string> = {};
    data.forEach(row => {
      if (isAdmin || !sensitiveKeys.includes(row.key)) {
        settings[row.key] = row.value;
      }
    });
    res.json(settings);
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = req.body;
    const upsertData = Object.entries(settings).map(([key, value]) => ({
      key,
      value: String(value)
    }));
    
    const { error } = await supabaseAdmin
      .from('settings')
      .upsert(upsertData);
      
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
