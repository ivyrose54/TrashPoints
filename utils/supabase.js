import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = 'https://oktuzzpguqgruggtbbkk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9rdHV6enBndXFncnVnZ3RiYmtrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4MTM5ODAsImV4cCI6MjA2NjM4OTk4MH0.Rp6H7KCa2Az6OJDmqSgv7nr_8pV_W8WymM6AI3ydgEY'; // keep your anon key

// Check if running on web (Expo Snack) or native (real app)
const isWeb = Platform.OS === 'web';

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: !isWeb,   // disable session persistence on web
    autoRefreshToken: !isWeb, // disable auto refresh on web
    detectSessionInUrl: isWeb // only true on web
  },
});

console.log(isWeb ? "🔵 Running on Web (Expo Snack) → no session persistence" : "🟢 Running on Native App → session persistence enabled");
