
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activities": {
                  Row: {
                    "created_at": string,"id": string,"ref_id": string | null,"section": string | null,"summary": string | null,"timestamp": string,"type": string,"user_id": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"ref_id"?: string | null,"section"?: string | null,"summary"?: string | null,"timestamp"?: string,"type": string,"user_id": string,"visibility"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"ref_id"?: string | null,"section"?: string | null,"summary"?: string | null,"timestamp"?: string,"type"?: string,"user_id"?: string,"visibility"?: string
                  }
                  Relationships: [
                    
                  ]
                },"books": {
                  Row: {
                    "author": string | null,"client_id": string | null,"cover_id": string | null,"created_at": string,"creator": string | null,"external_id": string | null,"id": string,"import_batch_id": string | null,"match_state": string | null,"notes": string | null,"pinned": boolean,"progress_pct": number,"source": string | null,"status": string,"title": string | null,"updated_at": string,"user_id": string,"year": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author"?: string | null,"client_id"?: string | null,"cover_id"?: string | null,"created_at"?: string,"creator"?: string | null,"external_id"?: string | null,"id"?: string,"import_batch_id"?: string | null,"match_state"?: string | null,"notes"?: string | null,"pinned"?: boolean,"progress_pct"?: number,"source"?: string | null,"status"?: string,"title"?: string | null,"updated_at"?: string,"user_id": string,"year"?: number | null
                  }
                  Update: {
                    "author"?: string | null,"client_id"?: string | null,"cover_id"?: string | null,"created_at"?: string,"creator"?: string | null,"external_id"?: string | null,"id"?: string,"import_batch_id"?: string | null,"match_state"?: string | null,"notes"?: string | null,"pinned"?: boolean,"progress_pct"?: number,"source"?: string | null,"status"?: string,"title"?: string | null,"updated_at"?: string,"user_id"?: string,"year"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"entries": {
                  Row: {
                    "body": string | null,"created_at": string,"id": string,"title": string | null,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"title"?: string | null,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"title"?: string | null,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"episode_progress": {
                  Row: {
                    "episode_number": number,"id": string,"season_number": number,"title_id": string,"user_id": string,"watched": boolean,"watched_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "episode_number": number,"id"?: string,"season_number": number,"title_id": string,"user_id": string,"watched"?: boolean,"watched_at"?: string
                  }
                  Update: {
                    "episode_number"?: number,"id"?: string,"season_number"?: number,"title_id"?: string,"user_id"?: string,"watched"?: boolean,"watched_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "episode_progress_title_id_fkey"
      columns: ["title_id"]
isOneToOne: false
      referencedRelation: "titles"
      referencedColumns: ["id"]
    }
                  ]
                },"focus_sessions": {
                  Row: {
                    "actual_duration_seconds": number,"book_id": string | null,"completed": boolean,"created_at": string,"duration_seconds": number,"id": string,"notes": string | null,"title_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actual_duration_seconds"?: number,"book_id"?: string | null,"completed"?: boolean,"created_at"?: string,"duration_seconds": number,"id"?: string,"notes"?: string | null,"title_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "actual_duration_seconds"?: number,"book_id"?: string | null,"completed"?: boolean,"created_at"?: string,"duration_seconds"?: number,"id"?: string,"notes"?: string | null,"title_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "focus_sessions_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "focus_sessions_title_id_fkey"
      columns: ["title_id"]
isOneToOne: false
      referencedRelation: "titles"
      referencedColumns: ["id"]
    }
                  ]
                },"habit_logs": {
                  Row: {
                    "completed": boolean,"created_at": string,"date": string,"habit_id": string,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed"?: boolean,"created_at"?: string,"date": string,"habit_id": string,"id"?: string,"user_id": string
                  }
                  Update: {
                    "completed"?: boolean,"created_at"?: string,"date"?: string,"habit_id"?: string,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "habit_logs_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id"]
    }
                  ]
                },"habits": {
                  Row: {
                    "color": string | null,"created_at": string,"frequency_days": Json | null,"id": string,"name": string,"quit_started_at": string | null,"target_value": number | null,"type": string | null,"unit": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string | null,"created_at"?: string,"frequency_days"?: Json | null,"id"?: string,"name": string,"quit_started_at"?: string | null,"target_value"?: number | null,"type"?: string | null,"unit"?: string | null,"user_id": string
                  }
                  Update: {
                    "color"?: string | null,"created_at"?: string,"frequency_days"?: Json | null,"id"?: string,"name"?: string,"quit_started_at"?: string | null,"target_value"?: number | null,"type"?: string | null,"unit"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "age_confirmed_at": string | null,"avatar_url": string | null,"created_at": string,"display_name": string | null,"id": string,"policy_version": string | null,"timezone": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_confirmed_at"?: string | null,"avatar_url"?: string | null,"created_at"?: string,"display_name"?: string | null,"id"?: string,"policy_version"?: string | null,"timezone"?: string | null,"user_id": string
                  }
                  Update: {
                    "age_confirmed_at"?: string | null,"avatar_url"?: string | null,"created_at"?: string,"display_name"?: string | null,"id"?: string,"policy_version"?: string | null,"timezone"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"titles": {
                  Row: {
                    "client_id": string | null,"cover_id": string | null,"created_at": string,"creator": string | null,"episode": number,"external_id": string | null,"genre": string | null,"id": string,"import_batch_id": string | null,"match_state": string | null,"media_type": string | null,"notes": string | null,"runtime_min": number | null,"season": number,"source": string | null,"status": string,"title": string | null,"updated_at": string,"user_id": string,"year": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id"?: string | null,"cover_id"?: string | null,"created_at"?: string,"creator"?: string | null,"episode"?: number,"external_id"?: string | null,"genre"?: string | null,"id"?: string,"import_batch_id"?: string | null,"match_state"?: string | null,"media_type"?: string | null,"notes"?: string | null,"runtime_min"?: number | null,"season"?: number,"source"?: string | null,"status"?: string,"title"?: string | null,"updated_at"?: string,"user_id": string,"year"?: number | null
                  }
                  Update: {
                    "client_id"?: string | null,"cover_id"?: string | null,"created_at"?: string,"creator"?: string | null,"episode"?: number,"external_id"?: string | null,"genre"?: string | null,"id"?: string,"import_batch_id"?: string | null,"match_state"?: string | null,"media_type"?: string | null,"notes"?: string | null,"runtime_min"?: number | null,"season"?: number,"source"?: string | null,"status"?: string,"title"?: string | null,"updated_at"?: string,"user_id"?: string,"year"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"user_settings": {
                  Row: {
                    "created_at": string,"id": string,"label_style": string,"last_seen_version": string | null,"onboarding_complete": boolean,"theme": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"label_style"?: string,"last_seen_version"?: string | null,"onboarding_complete"?: boolean,"theme"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"label_style"?: string,"last_seen_version"?: string | null,"onboarding_complete"?: boolean,"theme"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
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
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
