import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || 'https://ufoqregfngqpwqifahon.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'sb_publishable_1fRexdLmr4662TrZ5OWtaw_GejetdfI';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Check if the keys are placeholders from .env.example
const isAnonPlaceholder = supabaseAnonKey === 'sb_publishable_1fRexdLmr4662TrZ5OWtaw_GejetdfI';
const isServicePlaceholder = !supabaseServiceKey || supabaseServiceKey === 'your-service-role-key-here';

// Create a client with the provided keys
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Create an admin client if service key is available and not a placeholder
if (!isServicePlaceholder) {
  console.log('Supabase Service Role Key detected. Using admin client for storage operations.');
} else {
  console.warn('Supabase Service Role Key NOT detected or is placeholder. Storage operations will be subject to RLS policies.');
}

export const supabaseAdmin = !isServicePlaceholder 
  ? createClient(supabaseUrl, supabaseServiceKey as string)
  : supabase;

if (isAnonPlaceholder || !process.env.SUPABASE_URL) {
  console.warn('WARNING: Supabase URL or Anon Key is missing or using placeholder. Please check your environment variables.');
}
