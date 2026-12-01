import { createClient } from '@supabase/supabase-js'

// put these in your .env file (Vite: VITE_..., CRA: REACT_APP_...)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
