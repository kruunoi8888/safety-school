import { createClient } from '@supabase/supabase-js';

const supabase = createClient('https://placeholder.supabase.co', 'placeholder');

async function test() {
  const { data, error } = await supabase.from('users').select('*').eq('username', 'admin').single();
  console.log('Error:', error);
}

test();
