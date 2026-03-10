// Supabase 客户端配置 - 简化版本
// 移除类型约束以避免构建错误

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY!

// 客户端 Supabase（浏览器端）
export const supabaseClient = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

// 服务端 Supabase（完全权限）
export function getSupabaseServer() {
  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error('Missing Supabase credentials')
  }

  return createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Admin Supabase（管理操作）
export function getSupabaseAdmin() {
  return getSupabaseServer()
}
