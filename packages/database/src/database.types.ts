export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      fact_memory: {
        Row: {
          article_id: string;
          concurrency_version: number;
          due_at: string;
          fact_id: string;
          owner_id: string;
          scheduler_version: string;
          state: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          concurrency_version?: number;
          due_at: string;
          fact_id: string;
          owner_id: string;
          scheduler_version: string;
          state: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          article_id?: string;
          concurrency_version?: number;
          due_at?: string;
          fact_id?: string;
          owner_id?: string;
          scheduler_version?: string;
          state?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fact_memory_owner_id_article_id_fact_id_fkey';
            columns: ['owner_id', 'article_id', 'fact_id'];
            isOneToOne: false;
            referencedRelation: 'facts';
            referencedColumns: ['owner_id', 'article_id', 'id'];
          },
        ];
      };
      fact_reviews: {
        Row: {
          article_id: string;
          fact_id: string;
          id: string;
          idempotency_key: string;
          learner_local_review_date: string;
          owner_id: string;
          question_id: string | null;
          rating: number;
          reviewed_at: string;
          session_id: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          fact_id: string;
          id?: string;
          idempotency_key: string;
          learner_local_review_date: string;
          owner_id: string;
          question_id?: string | null;
          rating: number;
          reviewed_at?: string;
          session_id: string;
        };
        Update: {
          article_id?: string;
          fact_id?: string;
          id?: string;
          idempotency_key?: string;
          learner_local_review_date?: string;
          owner_id?: string;
          question_id?: string | null;
          rating?: number;
          reviewed_at?: string;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fact_reviews_owner_id_article_id_fact_id_fkey';
            columns: ['owner_id', 'article_id', 'fact_id'];
            isOneToOne: false;
            referencedRelation: 'facts';
            referencedColumns: ['owner_id', 'article_id', 'id'];
          },
          {
            foreignKeyName: 'fact_reviews_owner_id_article_id_question_id_fkey';
            columns: ['owner_id', 'article_id', 'question_id'];
            isOneToOne: false;
            referencedRelation: 'review_questions';
            referencedColumns: ['owner_id', 'article_id', 'id'];
          },
        ];
      };
      fact_sources: {
        Row: {
          article_id: string;
          created_at: string;
          fact_id: string;
          id: string;
          owner_id: string;
          paragraph_ids: string[];
          studied_partition_id: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          created_at?: string;
          fact_id: string;
          id?: string;
          owner_id: string;
          paragraph_ids: string[];
          studied_partition_id: string;
        };
        Update: {
          article_id?: string;
          created_at?: string;
          fact_id?: string;
          id?: string;
          owner_id?: string;
          paragraph_ids?: string[];
          studied_partition_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fact_sources_owner_id_article_id_fact_id_fkey';
            columns: ['owner_id', 'article_id', 'fact_id'];
            isOneToOne: false;
            referencedRelation: 'facts';
            referencedColumns: ['owner_id', 'article_id', 'id'];
          },
          {
            foreignKeyName: 'fact_sources_owner_id_article_id_studied_partition_id_fkey';
            columns: ['owner_id', 'article_id', 'studied_partition_id'];
            isOneToOne: false;
            referencedRelation: 'studied_partitions';
            referencedColumns: ['owner_id', 'article_id', 'id'];
          },
        ];
      };
      facts: {
        Row: {
          article_id: string;
          created_at: string;
          id: string;
          normalized_fingerprint: string;
          owner_id: string;
          statement: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          created_at?: string;
          id?: string;
          normalized_fingerprint: string;
          owner_id: string;
          statement: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          article_id?: string;
          created_at?: string;
          id?: string;
          normalized_fingerprint?: string;
          owner_id?: string;
          statement?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'facts_owner_id_article_id_fkey';
            columns: ['owner_id', 'article_id'];
            isOneToOne: false;
            referencedRelation: 'user_articles';
            referencedColumns: ['owner_id', 'id'];
          },
        ];
      };
      question_facts: {
        Row: {
          article_id: string;
          created_at: string;
          fact_id: string;
          owner_id: string;
          question_id: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          created_at?: string;
          fact_id: string;
          owner_id: string;
          question_id: string;
        };
        Update: {
          article_id?: string;
          created_at?: string;
          fact_id?: string;
          owner_id?: string;
          question_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'question_facts_owner_id_article_id_fact_id_fkey';
            columns: ['owner_id', 'article_id', 'fact_id'];
            isOneToOne: false;
            referencedRelation: 'facts';
            referencedColumns: ['owner_id', 'article_id', 'id'];
          },
          {
            foreignKeyName: 'question_facts_owner_id_article_id_question_id_fkey';
            columns: ['owner_id', 'article_id', 'question_id'];
            isOneToOne: false;
            referencedRelation: 'review_questions';
            referencedColumns: ['owner_id', 'article_id', 'id'];
          },
        ];
      };
      review_questions: {
        Row: {
          article_id: string;
          created_at: string;
          id: string;
          owner_id: string;
          payload: NonNullable<Json>;
          prompt_version: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          created_at?: string;
          id?: string;
          owner_id: string;
          payload: NonNullable<Json>;
          prompt_version: string;
        };
        Update: {
          article_id?: string;
          created_at?: string;
          id?: string;
          owner_id?: string;
          payload?: NonNullable<Json>;
          prompt_version?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'review_questions_owner_id_article_id_fkey';
            columns: ['owner_id', 'article_id'];
            isOneToOne: false;
            referencedRelation: 'user_articles';
            referencedColumns: ['owner_id', 'id'];
          },
        ];
      };
      studied_partitions: {
        Row: {
          article_id: string;
          completed_at: string;
          created_at: string;
          id: string;
          owner_id: string;
          paragraph_ids: string[];
          partition_fingerprint: string;
          revision_id: number;
          section_heading: string;
          section_id: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          completed_at: string;
          created_at?: string;
          id?: string;
          owner_id: string;
          paragraph_ids: string[];
          partition_fingerprint: string;
          revision_id: number;
          section_heading: string;
          section_id: string;
        };
        Update: {
          article_id?: string;
          completed_at?: string;
          created_at?: string;
          id?: string;
          owner_id?: string;
          paragraph_ids?: string[];
          partition_fingerprint?: string;
          revision_id?: number;
          section_heading?: string;
          section_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'studied_partitions_owner_id_article_id_fkey';
            columns: ['owner_id', 'article_id'];
            isOneToOne: false;
            referencedRelation: 'user_articles';
            referencedColumns: ['owner_id', 'id'];
          },
        ];
      };
      user_articles: {
        Row: {
          canonical_url: string;
          created_at: string;
          current_title: string;
          id: string;
          owner_id: string;
          updated_at: string;
          wiki_site: string;
          wikipedia_page_id: number;
        };
        ComputedFields: never;
        Insert: {
          canonical_url: string;
          created_at?: string;
          current_title: string;
          id?: string;
          owner_id: string;
          updated_at?: string;
          wiki_site: string;
          wikipedia_page_id: number;
        };
        Update: {
          canonical_url?: string;
          created_at?: string;
          current_title?: string;
          id?: string;
          owner_id?: string;
          updated_at?: string;
          wiki_site?: string;
          wikipedia_page_id?: number;
        };
        Relationships: [];
      };
      user_preferences: {
        Row: {
          daily_fact_limit: number;
          owner_id: string;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          daily_fact_limit?: number;
          owner_id: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          daily_fact_limit?: number;
          owner_id?: string;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
