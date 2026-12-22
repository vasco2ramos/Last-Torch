// Both values are public by design. Nothing secret belongs in this file.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://ioytbcxhfiwsaadtaahe.supabase.co';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_iTpil1-zOhJGRUHzqywOLw_lKbfn8zV';
export const FUNCTION_URL = process.env.NEXT_PUBLIC_FUNCTION_URL ?? `${SUPABASE_URL}/functions/v1/game`;
