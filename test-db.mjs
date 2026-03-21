import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://uoylqilgbwoufdmwmsar.supabase.co',
  'process.env.SUPABASE_SERVICE_KEY'
);

console.log('Testing Supabase connection...');

const { data, error } = await supabase
  .from('tasks')
  .select('id, title, status')
  .eq('status', 'assigned')
  .limit(3);

if (error) {
  console.error('❌ Error:', error);
} else {
  console.log(`✅ Found ${data.length} assigned tasks:`);
  data.forEach(t => console.log(`  - ${t.title}`));
}
