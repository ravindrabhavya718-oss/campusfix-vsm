export type AppRole =
  | 'student'
  | 'faculty'
  | 'campus_staff'
  | 'department_admin'
  | 'super_admin';

export type AccountStatus =
  | 'pending_verification'
  | 'active'
  | 'suspended'
  | 'rejected';

export type ComplaintStatus =
  | 'submitted'
  | 'reviewed'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'closed'
  | 'rejected'
  | 'reopened'
  | 'escalated';

export type ComplaintPriority = 'low' | 'medium' | 'high' | 'urgent';

export type LostFoundStatus =
  | 'open'
  | 'claim_pending'
  | 'verified'
  | 'handed_over'
  | 'archived'
  | 'rejected';

export type ClaimStatus = 'pending' | 'verified' | 'rejected' | 'handed_over' | 'cancelled';

export type NoticePriority = 'normal' | 'important' | 'urgent';
export type NoticeStatus = 'draft' | 'pending_approval' | 'published' | 'archived';

export type NoticeCategory =
  | 'general'
  | 'academic'
  | 'examination'
  | 'department'
  | 'event'
  | 'transport'
  | 'maintenance'
  | 'safety';

export type LocationType =
  | 'building'
  | 'block'
  | 'classroom'
  | 'laboratory'
  | 'facility'
  | 'hostel'
  | 'canteen'
  | 'transport_bay'
  | 'sports'
  | 'office'
  | 'other';

export interface InstitutionSettings {
  id: string;
  institution_name: string;
  institution_location: string;
  official_website: string | null;
  support_email: string | null;
  disclaimer_text: string;
  reopen_window_days: number;
  max_attachment_mb: number;
  allowed_mime_types: string[];
  allow_anonymous_reporting: boolean;
  require_admin_approval_for_notices: boolean;
  require_admin_approval_for_registrations: boolean;
  otp_provider_configured: boolean;
  email_provider_configured: boolean;
  push_provider_configured: boolean;
  sms_provider_configured: boolean;
  gps_provider_configured: boolean;
  gps_provider_name: string | null;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string | null;
  contact_email: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserRoleAssignment {
  id: string;
  user_id: string;
  role: AppRole;
  department_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface UserProfile {
  id: string;
  institutional_id: string | null;
  enrollment_number: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  department_id: string | null;
  academic_year_or_designation: string | null;
  avatar_url: string | null;
  account_status: AccountStatus;
  onboarding_notes: string | null;
  suspended_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface StaffProfile {
  id: string;
  user_id: string;
  department_id: string | null;
  employee_code: string | null;
  designation: string;
  specialization: string | null;
  availability: 'available' | 'busy' | 'on_leave' | 'offline';
  max_active_tasks: number;
  profile?: Pick<UserProfile, 'full_name' | 'email' | 'account_status'>;
}

export interface CampusLocation {
  id: string;
  name: string;
  building: string | null;
  block: string | null;
  floor: string | null;
  room_number: string | null;
  location_type: LocationType;
  department_id: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
}

export interface ComplaintCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  default_department_id: string | null;
  sla_hours: number;
  is_active: boolean;
  sort_order: number;
}

export interface Complaint {
  id: string;
  reference_code: string;
  reporter_id: string | null;
  is_anonymous: boolean;
  category_id: string;
  location_id: string | null;
  custom_location_note: string | null;
  department_id: string | null;
  assigned_staff_id: string | null;
  title: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  resolution_summary: string | null;
  rejection_reason: string | null;
  escalation_reason: string | null;
  sla_due_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  reopened_count: number;
  created_at: string;
  updated_at: string;
  category?: Pick<ComplaintCategory, 'id' | 'name' | 'sla_hours'>;
  location?: Pick<CampusLocation, 'id' | 'name' | 'building' | 'block'>;
  department?: Pick<Department, 'id' | 'name' | 'code'>;
}

export interface ComplaintComment {
  id: string;
  complaint_id: string;
  author_id: string | null;
  author_display_role: string;
  body: string;
  is_internal: boolean;
  created_at: string;
}

export interface ComplaintAttachment {
  id: string;
  complaint_id: string;
  storage_bucket: 'complaint-attachments' | 'staff-evidence';
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  is_resolution_evidence: boolean;
  created_at: string;
}

export interface ComplaintStatusHistory {
  id: string;
  complaint_id: string;
  from_status: ComplaintStatus | null;
  to_status: ComplaintStatus;
  changed_by: string | null;
  change_reason: string | null;
  created_at: string;
}

export interface LostItem {
  id: string;
  reporter_id: string;
  title: string;
  description: string;
  category: string;
  location_id: string | null;
  location_note: string | null;
  lost_date: string;
  image_path: string | null;
  status: LostFoundStatus;
  moderation_note: string | null;
  created_at: string;
}

export interface FoundItem {
  id: string;
  finder_id: string;
  title: string;
  description: string;
  category: string;
  location_id: string | null;
  location_note: string | null;
  found_date: string;
  handover_desk: string;
  image_path: string | null;
  status: LostFoundStatus;
  moderation_note: string | null;
  created_at: string;
}

export interface ClaimRequest {
  id: string;
  found_item_id: string | null;
  lost_item_id: string | null;
  claimant_id: string;
  ownership_proof: string;
  status: ClaimStatus;
  review_notes: string | null;
  handover_code: string | null;
  handed_over_at: string | null;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  priority: NoticePriority;
  status: NoticeStatus;
  department_id: string | null;
  author_id: string;
  published_at: string | null;
  expires_at: string | null;
  attachment_path: string | null;
  attachment_name: string | null;
  is_official_verified: boolean;
  created_at: string;
}

export interface TransportStop {
  id: string;
  route_id: string;
  stop_name: string;
  stop_order: number;
  scheduled_pickup_time: string | null;
  scheduled_drop_time: string | null;
  landmark: string | null;
}

export interface TransportRoute {
  id: string;
  route_code: string;
  route_name: string;
  vehicle_registration: string | null;
  driver_name: string | null;
  driver_staff_user_id: string | null;
  capacity: number | null;
  schedule_notes: string | null;
  is_active: boolean;
  stops?: TransportStop[];
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  category: string;
  reference_type: string | null;
  reference_id: string | null;
  channel: 'in_app' | 'email' | 'push' | 'sms';
  external_delivery_status:
    | 'in_app_only'
    | 'queued'
    | 'delivered'
    | 'skipped_unconfigured'
    | 'failed';
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
