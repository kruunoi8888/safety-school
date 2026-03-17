import { supabase } from "../../database/supabase.ts";
import nodemailer from "nodemailer";

export const sendLineMessage = async (message: string) => {
  try {
    const { data: settingsData } = await supabase.from('settings').select('key, value');
    const settings: Record<string, string> = {};
    settingsData?.forEach(row => { settings[row.key] = row.value; });

    const token = settings['line_channel_access_token'];
    const to = settings['line_user_id'];

    if (!token) {
      console.warn('LINE notification skipped: Missing Token');
      return false;
    }

    // Determine endpoint: if 'to' exists use push, otherwise use broadcast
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

    if (!response.ok) {
      const error = await response.json();
      console.error('LINE API Error:', error);
    }

    return response.ok;
  } catch (error) {
    console.error('LINE notification failed:', error);
    return false;
  }
};

export const sendEmailMessage = async (subject: string, message: string) => {
  try {
    const { data: settingsData } = await supabase.from('settings').select('key, value');
    const settings: Record<string, string> = {};
    settingsData?.forEach(row => { settings[row.key] = row.value; });

    const user = settings['email_sender'];
    const pass = settings['email_password'];
    const recipients = settings['email_recipients'];

    if (!user || !pass || !recipients) {
      console.warn('Email notification skipped: Missing settings');
      return false;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass }
    });

    await transporter.sendMail({
      from: `"Special Care Safety" <${user}>`,
      to: recipients,
      subject: subject,
      text: message
    });

    return true;
  } catch (error) {
    console.error('Email notification failed:', error);
    return false;
  }
};

export const syncToSheets = async (data: any) => {
  try {
    const { data: settingsData } = await supabase.from('settings').select('key, value').eq('key', 'google_sheet_url').single();
    const url = settingsData?.value;

    if (!url) {
      console.warn('Google Sheets sync skipped: Missing URL');
      return false;
    }

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    return response.ok;
  } catch (error) {
    console.error('Google Sheets sync failed:', error);
    return false;
  }
};
