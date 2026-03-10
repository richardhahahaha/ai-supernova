// 策略检查器
// 从 ops_policy 表读取配置

import type { SupabaseClient } from '@supabase/supabase-js';

interface PolicyCache {
  [key: string]: {
    value: any;
    timestamp: number;
  };
}

const cache: PolicyCache = {};
const CACHE_TTL_MS = 60 * 1000; // 1 分钟缓存

/**
 * 获取策略配置
 * @param sb Supabase 客户端
 * @param key 策略键名
 * @param defaultValue 默认值（如果策略不存在或获取失败）
 */
export async function getPolicy<T = any>(
  sb: SupabaseClient,
  key: string,
  defaultValue: T
): Promise<T> {
  try {
    // 检查缓存
    const cached = cache[key];
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.value as T;
    }

    // 从数据库读取
    const { data, error } = await sb
      .from('ops_policy')
      .select('value')
      .eq('key', key)
      .single();

    if (error || !data) {
      console.log(`[PolicyChecker] Policy ${key} not found, using default:`, defaultValue);
      return defaultValue;
    }

    // 更新缓存
    cache[key] = {
      value: data.value,
      timestamp: Date.now(),
    };

    return data.value as T;
  } catch (error) {
    console.error(`[PolicyChecker] Failed to get policy ${key}:`, error);
    return defaultValue;
  }
}

/**
 * 设置策略配置
 */
export async function setPolicy<T = any>(
  sb: SupabaseClient,
  key: string,
  value: T,
  description?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await sb
      .from('ops_policy')
      .upsert({
        key,
        value,
        description: description || null,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    // 清除缓存
    delete cache[key];

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * 清除策略缓存
 */
export function clearPolicyCache(key?: string): void {
  if (key) {
    delete cache[key];
  } else {
    Object.keys(cache).forEach((k) => delete cache[k]);
  }
}

/**
 * 获取所有策略
 */
export async function getAllPolicies(sb: SupabaseClient): Promise<Record<string, any>> {
  try {
    const { data, error } = await sb
      .from('ops_policy')
      .select('key, value, description, updated_at');

    if (error || !data) {
      return {};
    }

    const policies: Record<string, any> = {};
    for (const row of data) {
      policies[row.key] = {
        value: row.value,
        description: row.description,
        updated_at: row.updated_at,
      };
    }

    return policies;
  } catch (error) {
    console.error('[PolicyChecker] Failed to get all policies:', error);
    return {};
  }
}
