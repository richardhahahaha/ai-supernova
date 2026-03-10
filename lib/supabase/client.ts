// Supabase 客户端配置 - 新版 API 密钥格式

import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL');
}

if (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// 客户端 Supabase（浏览器端，使用 publishable key）
export const supabaseClient = createClient<Database>(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// 服务端 Supabase（使用 secret key，完全权限）
export function getSupabaseServer() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  
  if (!secretKey) {
    throw new Error('Missing SUPABASE_SECRET_KEY');
  }

  return createClient<Database>(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// Admin Supabase（用于管理操作）
export function getSupabaseAdmin() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  
  if (!secretKey) {
    throw new Error('Missing SUPABASE_SECRET_KEY');
  }

  return createClient<Database>(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
