import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string(),
    requestedRole: z.enum(['student', 'faculty', 'campus_staff']),
    institutionalId: z.string().trim().min(2, 'Enter your college ID or employee code.').max(64),
    enrollmentNumber: z.string().trim().max(64).optional(),
    departmentId: z.string().uuid().optional().or(z.literal('')),
    academicYearOrDesignation: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(20).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const complaintSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Title must be at least 5 characters.')
    .max(160, 'Title cannot exceed 160 characters.'),
  description: z
    .string()
    .trim()
    .min(15, 'Please provide at least 15 characters describing the issue.')
    .max(4000, 'Description cannot exceed 4000 characters.'),
  categoryId: z.string().uuid('Select a valid complaint category.'),
  locationId: z.string().uuid().optional().or(z.literal('')),
  customLocationNote: z.string().trim().max(240).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  isAnonymous: z.boolean(),
  anonymityNoticeAccepted: z.boolean().optional(),
  linkToAccountTracking: z.boolean().optional(),
});

export const lostFoundItemSchema = z.object({
  itemType: z.enum(['lost', 'found']),
  title: z.string().trim().min(3, 'Enter a short item name.').max(140),
  description: z.string().trim().min(10, 'Describe identifying details without sharing private secrets.').max(2000),
  category: z.string().trim().min(2, 'Select a category.').max(60),
  locationId: z.string().uuid().optional().or(z.literal('')),
  locationNote: z.string().trim().max(240).optional(),
  eventDate: z.string().min(1, 'Select the date.'),
  handoverDesk: z.string().trim().max(140).optional(),
});

export const claimRequestSchema = z.object({
  ownershipProof: z
    .string()
    .trim()
    .min(10, 'Provide specific ownership details (serial number, marks, contents) for verification.')
    .max(2000),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(5, 'Notice title must be at least 5 characters.').max(200),
  body: z.string().trim().min(10, 'Notice body must be at least 10 characters.').max(8000),
  category: z.enum([
    'general',
    'academic',
    'examination',
    'department',
    'event',
    'transport',
    'maintenance',
    'safety',
  ]),
  priority: z.enum(['normal', 'important', 'urgent']),
  departmentId: z.string().uuid().optional().or(z.literal('')),
  expiresAt: z.string().optional(),
  targetRoles: z.array(z.enum(['student', 'faculty', 'campus_staff', 'department_admin', 'super_admin'])),
});

export function validateUploadFile(
  file: File,
  allowedMimeTypes: string[] = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  maxSizeMb = 5,
): string | null {
  if (!allowedMimeTypes.includes(file.type)) {
    return `Unsupported file type (${file.type || 'unknown'}). Allowed: ${allowedMimeTypes.join(', ')}.`;
  }
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return `File "${file.name}" exceeds the ${maxSizeMb} MB size limit.`;
  }
  return null;
}
