import type { AppRoute, ClaimStatus, LostFoundKind, TicketPriority, TicketStatus, UserRole } from '../types';

type Table<Row extends Record<string, unknown>> = {
  Row: Row;
  Insert: Partial<Row> & Record<string, unknown>;
  Update: Partial<Row> & Record<string, unknown>;
  Relationships: [];
};

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string | null;
  role: UserRole;
  department: string;
  identifier: string;
  initials: string;
  avatar_gradient: string;
  created_at: string;
  updated_at: string;
};

export type TicketRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  building: string;
  room: string;
  priority: TicketPriority;
  status: TicketStatus;
  reporter_name: string;
  reporter_email: string | null;
  is_anonymous: boolean;
  assigned_to_id: string | null;
  photo_path: string | null;
  created_at: string;
  updated_at: string;
  sla_due_at: string;
  resolved_at: string | null;
};

export type TicketCommentRow = {
  id: string;
  ticket_id: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  message: string;
  is_internal: boolean;
  created_at: string;
};

export type TicketTimelineRow = {
  id: string;
  ticket_id: string;
  label: string;
  detail: string;
  actor: string;
  created_at: string;
};

export type LostFoundItemRow = {
  id: string;
  kind: LostFoundKind;
  title: string;
  description: string;
  category: string;
  building: string;
  spot: string;
  date_occurred: string;
  contact_preference: string;
  contact_value: string;
  posted_by_id: string;
  posted_by_name: string;
  posted_by_role: UserRole;
  verification_question: string;
  image_path: string | null;
  resolved: boolean;
  created_at: string;
  tags: string[];
};

export type LostFoundClaimRow = {
  id: string;
  item_id: string;
  claimant_id: string;
  claimant_name: string;
  claimant_email: string | null;
  claimant_role: UserRole;
  answer: string;
  note: string;
  status: ClaimStatus;
  created_at: string;
  reviewed_at: string | null;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  title: string;
  message: string;
  created_at: string;
  read: boolean;
  kind: 'ticket' | 'sla' | 'lost-found' | 'system';
  target_route: AppRoute;
  target_id: string | null;
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      tickets: Table<TicketRow>;
      ticket_owners: Table<{ ticket_id: string; user_id: string }>;
      ticket_comments: Table<TicketCommentRow>;
      ticket_timeline_events: Table<TicketTimelineRow>;
      lost_found_items: Table<LostFoundItemRow>;
      lost_found_claims: Table<LostFoundClaimRow>;
      notifications: Table<NotificationRow>;
    };
    Views: { [_ in never]: never };
    Functions: {
      current_app_role: { Args: Record<string, never>; Returns: UserRole };
      create_ticket: {
        Args: {
          p_id: string;
          p_title: string;
          p_description: string;
          p_category: string;
          p_building: string;
          p_room: string;
          p_priority: TicketPriority;
          p_anonymous: boolean;
          p_photo_path: string | null;
        };
        Returns: TicketRow[];
      };
      update_ticket: {
        Args: {
          p_id: string;
          p_status?: TicketStatus | null;
          p_priority?: TicketPriority | null;
          p_assigned_to_id?: string | null;
          p_set_assignee?: boolean;
          p_summary?: string | null;
        };
        Returns: TicketRow;
      };
      bulk_update_ticket_status: {
        Args: { p_ids: string[]; p_status: TicketStatus };
        Returns: number;
      };
      add_ticket_comment: {
        Args: {
          p_id: string;
          p_ticket_id: string;
          p_message: string;
          p_is_internal?: boolean;
        };
        Returns: TicketCommentRow;
      };
      create_lost_found_item: {
        Args: {
          p_id: string;
          p_kind: LostFoundKind;
          p_title: string;
          p_description: string;
          p_category: string;
          p_building: string;
          p_spot: string;
          p_date_occurred: string;
          p_contact_preference: string;
          p_contact_value: string;
          p_verification_question: string;
          p_image_path: string | null;
          p_tags: string[];
        };
        Returns: LostFoundItemRow[];
      };
      submit_lost_found_claim: {
        Args: { p_id: string; p_item_id: string; p_answer: string; p_note: string };
        Returns: LostFoundClaimRow;
      };
      review_lost_found_claim: {
        Args: { p_claim_id: string; p_decision: Exclude<ClaimStatus, 'Pending'> };
        Returns: undefined;
      };
      is_faculty: { Args: Record<string, never>; Returns: boolean };
      is_ticket_owner: { Args: { target_ticket_id: string }; Returns: boolean };
      is_lost_found_owner: { Args: { target_item_id: string }; Returns: boolean };
    };
    Enums: {
      app_role: UserRole;
      ticket_priority: TicketPriority;
      ticket_status: TicketStatus;
      lost_found_kind: LostFoundKind;
      claim_status: ClaimStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
}
