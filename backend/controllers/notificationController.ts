import { Request, Response, NextFunction } from "express";
import { supabase } from "../../database/supabase.ts";
import nodemailer from "nodemailer";
import * as notificationService from "../services/notificationService.ts";

export const sendLineNotify = async (req: Request, res: Response, next: NextFunction) => {
  const { token, to, message } = req.body;
  
  // If token is provided, we can attempt to send (either push or broadcast)
  if (token) {
    try {
      const endpoint = to 
        ? "https://api.line.me/v2/bot/message/push" 
        : "https://api.line.me/v2/bot/message/broadcast";

      const body: any = {
        messages: [{ type: "text", text: message }]
      };

      if (to) {
        body.to = to;
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      if (response.ok) {
        return res.json({ success: true });
      } else {
        const error = await response.json();
        return res.status(response.status).json({ success: false, message: error.message || "LINE API Error" });
      }
    } catch (error) {
      return next(error);
    }
  }

  // Otherwise use the service (which uses saved settings)
  const success = await notificationService.sendLineMessage(message);
  if (success) {
    res.json({ success: true });
  } else {
    res.status(500).json({ success: false, message: "ไม่สามารถส่งการแจ้งเตือน LINE ได้ กรุณาตรวจสอบการตั้งค่า" });
  }
};

export const sendEmailNotify = async (req: Request, res: Response, next: NextFunction) => {
  const { to, subject, message } = req.body;
  
  // If 'to' is provided, it's a specific send request (like a test with custom recipient)
  if (to) {
    try {
      const { data: settingsData } = await supabase.from('settings').select('key, value');
      const settings: Record<string, string> = {};
      settingsData?.forEach(row => { settings[row.key] = row.value; });

      const user = settings['email_sender'];
      const pass = settings['email_password'];

      if (!user || !pass) {
        return res.status(400).json({ success: false, message: "กรุณาตั้งค่าอีเมลผู้ส่งและรหัสผ่านแอปก่อน" });
      }

      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass }
      });

      await transporter.sendMail({
        from: `"Special Care Safety" <${user}>`,
        to,
        subject: subject || "แจ้งเตือนจากระบบ Special Care Safety",
        text: message || "ทดสอบการแจ้งเตือน"
      });

      return res.json({ success: true });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Otherwise use the service
  const success = await notificationService.sendEmailMessage(subject, message);
  if (success) {
    res.json({ success: true });
  } else {
    res.status(500).json({ success: false, message: "ไม่สามารถส่งอีเมลได้ กรุณาตรวจสอบการตั้งค่า" });
  }
};

export const syncToGoogleSheets = async (req: Request, res: Response, next: NextFunction) => {
  const { url, data } = req.body;
  
  // If url is provided, use it (for testing)
  if (url) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        return res.json({ success: true });
      } else {
        const error = await response.text();
        return res.status(response.status).json({ success: false, message: error });
      }
    } catch (error) {
      return next(error);
    }
  }

  // Otherwise use the service
  const success = await notificationService.syncToSheets(data);
  if (success) {
    res.json({ success: true });
  } else {
    res.status(500).json({ success: false, message: "ไม่สามารถซิงค์ข้อมูลไปยัง Google Sheets ได้" });
  }
};
