import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ufoqregfngqpwqifahon.supabase.co';
const supabaseKey = 'sb_publishable_1fRexdLmr4662TrZ5OWtaw_GejetdfI';

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { error } = await supabase
    .from('users')
    .update({ password_hash: '$2b$10$1zfIrln7Oyq96eUM7OUIGOiwy37AYb9vxEVliMDGiIsXxbJ8hmZCW' })
    .eq('username', 'admin');
    
  if (error) {
    console.error('Error updating:', error);
  } else {
    console.log('Successfully updated admin password to admin123');
  }
}

test();
