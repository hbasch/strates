// Config de test uniquement : remplace Supabase par un faux (voir test/faux-supabase.js)
import { fileURLToPath } from 'url';
export default {
  resolve: { alias: { '@supabase/supabase-js': fileURLToPath(new URL('./test/faux-supabase.js', import.meta.url)) } },
  define: { 'import.meta.env.VITE_SUPABASE_URL': '"http://faux"', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '"faux"', 'import.meta.env.VITE_DUREE_MANCHE': '"8000"' }
};
