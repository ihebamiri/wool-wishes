import { localStore } from './local';
import { createSupabaseStore } from './supabase';
import type { Store } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
// either name works; an empty line in .env counts as "not set"
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

/** Supabase when keys are set in .env, otherwise the in-browser demo. */
export const store: Store = url && key ? createSupabaseStore(url, key) : localStore;

export { StoreError } from './types';
export type { Store, AdminUser } from './types';
