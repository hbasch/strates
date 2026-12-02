import { createClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL;
const CLE = import.meta.env.VITE_SUPABASE_ANON_KEY;
let client = null;

export const supabaseDispo = () => !!(URL && CLE);
export function getClient() {
  if (!supabaseDispo()) return null;
  client ??= createClient(URL, CLE, { realtime: { params: { eventsPerSecond: 10 } } });
  return client;
}
