import type {
  ClaimRequest,
  CreateLostFoundInput,
  CreateTicketInput,
  LostFoundItem,
  NotificationItem,
  Ticket,
  TicketComment,
  TicketTimelineEvent,
  UserProfile,
  UserRole,
} from '../types';
import { generateId } from '../utils/format';
import type {
  LostFoundClaimRow,
  LostFoundItemRow,
  NotificationRow,
  ProfileRow,
  TicketCommentRow,
  TicketRow,
  TicketTimelineRow,
} from './database.types';
import { supabase } from './supabase';

const TICKET_IMAGE_BUCKET = 'campusfix-ticket-attachments';
const LOST_FOUND_IMAGE_BUCKET = 'campusfix-lost-found';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface WorkspaceData {
  tickets: Ticket[];
  lostFoundItems: LostFoundItem[];
  notifications: NotificationItem[];
}

function client() {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

function assertNoError(error: { message: string } | null): void {
  if (error) {
    throw new Error(error.message);
  }
}

function initialsFor(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();
}

export function mapProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email ?? '',
    role: row.role,
    department: row.department,
    identifier: row.identifier,
    initials: row.initials || initialsFor(row.full_name),
    avatarGradient: row.avatar_gradient,
  };
}

function mapComment(row: TicketCommentRow): TicketComment {
  return {
    id: row.id,
    authorName: row.author_name,
    authorRole: row.author_role,
    message: row.message,
    createdAt: row.created_at,
    isInternal: row.is_internal,
  };
}

function mapTimelineEvent(row: TicketTimelineRow): TicketTimelineEvent {
  return {
    id: row.id,
    label: row.label,
    detail: row.detail,
    timestamp: row.created_at,
    actor: row.actor,
  };
}

function mapClaim(row: LostFoundClaimRow): ClaimRequest {
  return {
    id: row.id,
    itemId: row.item_id,
    claimantName: row.claimant_name,
    claimantEmail: row.claimant_email ?? '',
    claimantRole: row.claimant_role,
    answer: row.answer,
    note: row.note,
    status: row.status,
    createdAt: row.created_at,
    ...(row.reviewed_at ? { reviewedAt: row.reviewed_at } : {}),
  };
}

function signedTicketImage(path: string | null): Promise<string | null> {
  if (!path) {
    return Promise.resolve(null);
  }
  return client()
    .storage.from(TICKET_IMAGE_BUCKET)
    .createSignedUrl(path, 60 * 60)
    .then(({ data, error }) => {
      assertNoError(error);
      if (!data) {
        throw new Error('Supabase did not return a signed ticket image URL.');
      }
      return data.signedUrl;
    });
}

function publicLostFoundImage(path: string | null): string | null {
  if (!path) {
    return null;
  }
  return client().storage.from(LOST_FOUND_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

async function uploadImage(dataUrl: string | null, bucket: string, userId: string): Promise<string | null> {
  if (!dataUrl) {
    return null;
  }

  const response = await fetch(dataUrl);
  if (!response.ok) {
    throw new Error('The selected image could not be read.');
  }
  const blob = await response.blob();
  if (!ALLOWED_IMAGE_TYPES.has(blob.type)) {
    throw new Error('Use a JPG, PNG, or WebP image.');
  }
  if (blob.size > MAX_IMAGE_BYTES) {
    throw new Error('Images must be 5 MB or smaller.');
  }

  const extension = blob.type === 'image/jpeg' ? 'jpg' : blob.type.slice('image/'.length);
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await client().storage.from(bucket).upload(path, blob, {
    contentType: blob.type,
    upsert: false,
  });
  assertNoError(error);
  return path;
}

async function removeUploadedImage(bucket: string, path: string | null): Promise<void> {
  if (!path) {
    return;
  }
  const { error } = await client().storage.from(bucket).remove([path]);
  assertNoError(error);
}

function mapTicket(
  row: TicketRow,
  comments: TicketComment[],
  timeline: TicketTimelineEvent[],
  photoDataUrl: string | null,
  currentUser: UserProfile,
): Ticket {
  const publicComments = comments.filter((comment) => !comment.isInternal);
  const internalNotes = comments.filter((comment) => comment.isInternal);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as Ticket['category'],
    building: row.building,
    room: row.room,
    priority: row.priority,
    status: row.status,
    reporterId:
      currentUser.role === 'student' || row.reporter_email === currentUser.email
        ? currentUser.id
        : '',
    reporterName: row.reporter_name,
    reporterEmail: row.reporter_email ?? 'hidden@kietgroup.com',
    anonymous: row.is_anonymous,
    assignedToId: row.assigned_to_id,
    photoDataUrl,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    slaDueAt: row.sla_due_at,
    resolvedAt: row.resolved_at,
    comments: publicComments,
    internalNotes,
    timeline,
  };
}

function mapLostFoundItem(
  row: LostFoundItemRow,
  claims: ClaimRequest[],
): LostFoundItem {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    category: row.category as LostFoundItem['category'],
    building: row.building,
    spot: row.spot,
    dateOccurred: row.date_occurred,
    contactPreference: row.contact_preference as LostFoundItem['contactPreference'],
    contactValue: row.contact_value,
    postedById: row.posted_by_id,
    postedByName: row.posted_by_name,
    postedByRole: row.posted_by_role,
    verificationQuestion: row.verification_question,
    imageDataUrl: publicLostFoundImage(row.image_path),
    resolved: row.resolved,
    createdAt: row.created_at,
    tags: row.tags,
    claims,
  };
}

function mapNotification(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    createdAt: row.created_at,
    read: row.read,
    kind: row.kind,
    targetRoute: row.target_route,
    ...(row.target_id ? { targetId: row.target_id } : {}),
  };
}

export async function fetchProfile(userId: string): Promise<UserProfile> {
  const { data, error } = await client().from('profiles').select('*').eq('id', userId).single();
  assertNoError(error);
  if (!data) {
    throw new Error('Supabase did not return the signed-in user profile.');
  }
  return mapProfile(data);
}

export async function loadWorkspaceData(
  user: UserProfile,
): Promise<WorkspaceData> {
  const db = client();
  const [ticketResult, commentResult, timelineResult, itemResult, claimResult, notificationResult] =
    await Promise.all([
      user.role === 'guest'
        ? Promise.resolve({ data: [] as TicketRow[], error: null })
        : db.from('tickets').select('*').order('created_at', { ascending: false }).limit(500),
      user.role === 'guest'
        ? Promise.resolve({ data: [] as TicketCommentRow[], error: null })
        : db.from('ticket_comments').select('*').order('created_at').limit(2000),
      user.role === 'guest'
        ? Promise.resolve({ data: [] as TicketTimelineRow[], error: null })
        : db.from('ticket_timeline_events').select('*').order('created_at').limit(3000),
      db.from('lost_found_items').select('*').order('created_at', { ascending: false }).limit(500),
      db.from('lost_found_claims').select('*').order('created_at', { ascending: false }).limit(2000),
      db.from('notifications').select('*').order('created_at', { ascending: false }).limit(500),
    ]);

  for (const result of [
    ticketResult,
    commentResult,
    timelineResult,
    itemResult,
    claimResult,
    notificationResult,
  ]) {
    assertNoError(result.error);
  }

  const commentsByTicket = new Map<string, TicketComment[]>();
  for (const row of commentResult.data ?? []) {
    const comments = commentsByTicket.get(row.ticket_id) ?? [];
    comments.push(mapComment(row));
    commentsByTicket.set(row.ticket_id, comments);
  }

  const timelineByTicket = new Map<string, TicketTimelineEvent[]>();
  for (const row of timelineResult.data ?? []) {
    const events = timelineByTicket.get(row.ticket_id) ?? [];
    events.push(mapTimelineEvent(row));
    timelineByTicket.set(row.ticket_id, events);
  }

  const claimsByItem = new Map<string, ClaimRequest[]>();
  for (const row of claimResult.data ?? []) {
    const claims = claimsByItem.get(row.item_id) ?? [];
    claims.push(mapClaim(row));
    claimsByItem.set(row.item_id, claims);
  }

  const tickets = await Promise.all(
    (ticketResult.data ?? []).map(async (row) =>
      mapTicket(
        row,
        commentsByTicket.get(row.id) ?? [],
        timelineByTicket.get(row.id) ?? [],
        await signedTicketImage(row.photo_path),
        user,
      ),
    ),
  );
  const lostFoundItems = (itemResult.data ?? []).map((row) =>
    mapLostFoundItem(row, claimsByItem.get(row.id) ?? []),
  );

  return {
    tickets,
    lostFoundItems,
    notifications: (notificationResult.data ?? []).map(mapNotification),
  };
}

export async function createTicketInBackend(
  user: UserProfile,
  input: CreateTicketInput,
): Promise<Ticket> {
  const photoPath = await uploadImage(input.photoDataUrl, TICKET_IMAGE_BUCKET, user.id);
  const id = generateId('KT');
  const { data, error } = await client()
    .rpc('create_ticket', {
      p_id: id,
      p_title: input.title.trim(),
      p_description: input.description.trim(),
      p_category: input.category,
      p_building: input.building,
      p_room: input.room,
      p_priority: input.priority,
      p_anonymous: input.anonymous,
      p_photo_path: photoPath,
    })
    .single();

  if (error) {
    await removeUploadedImage(TICKET_IMAGE_BUCKET, photoPath);
    throw new Error(error.message);
  }
  return mapTicket(data, [], [], null, user);
}

export async function updateTicketInBackend(
  id: string,
  updates: Partial<Pick<Ticket, 'status' | 'priority' | 'assignedToId'>>,
  summary?: string,
): Promise<void> {
  const { error } = await client().rpc('update_ticket', {
    p_id: id,
    p_status: updates.status ?? null,
    p_priority: updates.priority ?? null,
    p_assigned_to_id: updates.assignedToId ?? null,
    p_set_assignee: Object.prototype.hasOwnProperty.call(updates, 'assignedToId'),
    p_summary: summary ?? null,
  });
  assertNoError(error);
}

export async function bulkUpdateTicketStatusInBackend(
  ticketIds: string[],
  status: Ticket['status'],
): Promise<void> {
  if (ticketIds.length === 0) {
    return;
  }
  const { error } = await client().rpc('bulk_update_ticket_status', {
    p_ids: ticketIds,
    p_status: status,
  });
  assertNoError(error);
}

export async function addTicketCommentInBackend(
  ticketId: string,
  message: string,
  isInternal: boolean,
): Promise<void> {
  const { error } = await client().rpc('add_ticket_comment', {
    p_id: generateId('CMT'),
    p_ticket_id: ticketId,
    p_message: message.trim(),
    p_is_internal: isInternal,
  });
  assertNoError(error);
}

export async function createLostFoundItemInBackend(
  user: UserProfile,
  input: CreateLostFoundInput,
): Promise<LostFoundItem> {
  const imagePath = await uploadImage(input.imageDataUrl, LOST_FOUND_IMAGE_BUCKET, user.id);
  const id = generateId('LF');
  const { data, error } = await client()
    .rpc('create_lost_found_item', {
      p_id: id,
      p_kind: input.kind,
      p_title: input.title.trim(),
      p_description: input.description.trim(),
      p_category: input.category,
      p_building: input.building,
      p_spot: input.spot,
      p_date_occurred: input.dateOccurred,
      p_contact_preference: input.contactPreference,
      p_contact_value: input.contactValue,
      p_verification_question: input.verificationQuestion,
      p_image_path: imagePath,
      p_tags: input.tags,
    })
    .single();

  if (error) {
    await removeUploadedImage(LOST_FOUND_IMAGE_BUCKET, imagePath);
    throw new Error(error.message);
  }
  return mapLostFoundItem(data, []);
}

export async function submitLostFoundClaimInBackend(
  itemId: string,
  answer: string,
  note: string,
): Promise<void> {
  const { error } = await client().rpc('submit_lost_found_claim', {
    p_id: generateId('CLM'),
    p_item_id: itemId,
    p_answer: answer.trim(),
    p_note: note.trim(),
  });
  assertNoError(error);
}

export async function reviewLostFoundClaimInBackend(
  claimId: string,
  decision: Exclude<LostFoundItem['claims'][number]['status'], 'Pending'>,
): Promise<void> {
  const { error } = await client().rpc('review_lost_found_claim', {
    p_claim_id: claimId,
    p_decision: decision,
  });
  assertNoError(error);
}

export async function markNotificationReadInBackend(id: string): Promise<void> {
  const { error } = await client().from('notifications').update({ read: true }).eq('id', id);
  assertNoError(error);
}

export async function markAllNotificationsReadInBackend(userId: string): Promise<void> {
  const { error } = await client()
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId);
  assertNoError(error);
}

export async function clearNotificationsInBackend(userId: string): Promise<void> {
  const { error } = await client().from('notifications').delete().eq('user_id', userId);
  assertNoError(error);
}

export function defaultProfileForGuest(userId: string, name: string): UserProfile {
  const guestName = name.trim() || 'Campus Visitor';
  return {
    id: userId,
    name: guestName,
    email: '',
    role: 'guest',
    department: 'Public Lost & Found Access',
    identifier: 'GUEST-PASS',
    initials: initialsFor(guestName),
    avatarGradient: 'from-fuchsia-500 via-purple-500 to-cyan-400',
  };
}

export type { ProfileRow, TicketRow, TicketCommentRow, TicketTimelineRow, LostFoundItemRow, LostFoundClaimRow, NotificationRow };
export type { UserRole };
