import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://krlfjvxkrllkppszvnyn.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtybGZqdnhrcmxsa3Bwc3p2bnluIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMzMTA2NTAsImV4cCI6MjA3ODg4NjY1MH0.c_M3Bn6kyBLrdOg6HUcHqLyRbopFmq24eBhRV1llV2c'

// The user already provided their credentials, so the placeholder checks are unnecessary and can cause issues.
// They are removed to clean up the code.

export const supabase = createClient(supabaseUrl, supabaseAnonKey)