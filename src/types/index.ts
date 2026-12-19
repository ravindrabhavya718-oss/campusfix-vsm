export type UserRole = 'student' | 'faculty' | 'guest';

export type ThemeMode = 'dark' | 'light';

export type AppRoute =
  | 'landing'
  | 'student-dashboard'
  | 'submit-ticket'
  | 'my-tickets'
  | 'faculty-dashboard'
  | 'ticket-triage'
  | 'lost-found'
  | 'settings';

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TicketCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'HVAC'
  | 'Wi-Fi / IT'
  | 'Furniture'
  | 'Safety'
  | 'Cleanliness'
  | 'Lab Equipment';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  identifier: string;
  initials: string;
  avatarGradient: string;
}

export interface StaffMember {
  id: string;
  name: string;
  specialty: string;
  avatarInitials: string;
  activeTickets: number;
}

export interface TicketComment {
  id: string;
  authorName: string;
  authorRole: UserRole | 'staff';
  message: string;
  createdAt: string;
  isInternal?: boolean;
}

export interface TicketTimelineEvent {
  id: string;
  label: string;
  detail: string;
  timestamp: string;
  actor: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  building: string;
  room: string;
  priority: TicketPriority;
  status: TicketStatus;
  reporterId: string;
  reporterName: string;
  reporterEmail: string;
  anonymous: boolean;
  assignedToId: string | null;
  photoDataUrl: string | null;
  createdAt: string;
  updatedAt: string;
  slaDueAt: string;
  resolvedAt: string | null;
  comments: TicketComment[];
  internalNotes: TicketComment[];
  timeline: TicketTimelineEvent[];
}

export type LostFoundKind = 'lost' | 'found';

export type LostFoundCategory =
  | 'Electronics'
  | 'ID & Keys'
  | 'Bags & Accessories'
  | 'Books & Notes'
  | 'Bottles & Gear'
  | 'Jewelry & Watches'
  | 'Other';

export type ClaimStatus = 'Pending' | 'Approved' | 'Rejected';

export type ContactPreference = 'Campus Email' | 'Phone / WhatsApp' | 'Campus Security Desk';

export interface ClaimRequest {
  id: string;
  itemId: string;
  claimantName: string;
  claimantEmail: string;
  claimantRole: UserRole;
  answer: string;
  note: string;
  status: ClaimStatus;
  createdAt: string;
  reviewedAt?: string;
}

export interface LostFoundItem {
  id: string;
  kind: LostFoundKind;
  title: string;
  description: string;
  category: LostFoundCategory;
  building: string;
  spot: string;
  dateOccurred: string;
  contactPreference: ContactPreference;
  contactValue: string;
  postedById: string;
  postedByName: string;
  postedByRole: UserRole;
  verificationQuestion: string;
  imageDataUrl: string | null;
  resolved: boolean;
  createdAt: string;
  tags: string[];
  claims: ClaimRequest[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  kind: 'ticket' | 'sla' | 'lost-found' | 'system';
  targetRoute: AppRoute;
  targetId?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface BuildingInfo {
  name: string;
  shortName: string;
  rooms: string[];
}

export interface CreateTicketInput {
  title: string;
  description: string;
  category: TicketCategory;
  building: string;
  room: string;
  priority: TicketPriority;
  anonymous: boolean;
  photoDataUrl: string | null;
}

export interface CreateLostFoundInput {
  kind: LostFoundKind;
  title: string;
  description: string;
  category: LostFoundCategory;
  building: string;
  spot: string;
  dateOccurred: string;
  contactPreference: ContactPreference;
  contactValue: string;
  verificationQuestion: string;
  imageDataUrl: string | null;
  tags: string[];
}

export interface MatchSuggestion {
  item: LostFoundItem;
  score: number;
  reasons: string[];
}
