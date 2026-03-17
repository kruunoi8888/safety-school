import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ufoqregfngqpwqifahon.supabase.co';
const supabaseKey = 'sb_publishable_1fRexdLmr4662TrZ5OWtaw_GejetdfI';

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data: users, error } = await supabase.from('users').select('*');
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Users:', users);
  }
}

test();
