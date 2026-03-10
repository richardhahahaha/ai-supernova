// Supabase 数据库类型定义

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      ops_mission_proposals: {
        Row: {
          id: string
          agent_id: string
          title: string
          description: string | null
          status: string
          proposed_steps: Json
          source: string
          rejection_reason: string | null
          created_at: string
          reviewed_at: string | null
          created_by: string | null
        }
        Insert: {
          id?: string
          agent_id: string
          title: string
          description?: string | null
          status?: string
          proposed_steps?: Json
          source?: string
          rejection_reason?: string | null
          created_at?: string
          reviewed_at?: string | null
          created_by?: string | null
        }
        Update: {
          id?: string
          agent_id?: string
          title?: string
          description?: string | null
          status?: string
          proposed_steps?: Json
          source?: string
          rejection_reason?: string | null
          created_at?: string
          reviewed_at?: string | null
          created_by?: string | null
        }
      }
      ops_missions: {
        Row: {
          id: string
          title: string
          description: string | null
          status: string
          proposal_id: string | null
          created_by: string
          created_at: string
          started_at: string | null
          completed_at: string | null
          result: string | null
          error_message: string | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          status?: string
          proposal_id?: string | null
          created_by: string
          created_at?: string
          started_at?: string | null
          completed_at?: string | null
          result?: string | null
          error_message?: string | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          status?: string
          proposal_id?: string | null
          created_by?: string
          created_at?: string
          started_at?: string | null
          completed_at?: string | null
          result?: string | null
          error_message?: string | null
        }
      }
      ops_policy: {
        Row: {
          key: string
          value: Json
          description: string | null
          updated_at: string
        }
        Insert: {
          key: string
          value?: Json
          description?: string | null
          updated_at?: string
        }
        Update: {
          key?: string
          value?: Json
          description?: string | null
          updated_at?: string
        }
      }
      // 其他表的类型定义...
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
