import { z } from 'zod';

export const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional().default(''),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const jobSchema = z.object({
  title: z.string().min(3, 'Job title must be at least 3 characters'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  category: z.string().min(1, 'Please select a category'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  department: z.string().optional(),
  assignedTo: z.string().min(1, 'Please assign a user'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Valid start date required (YYYY-MM-DD)'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Valid start time required (HH:MM)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Valid end date required (YYYY-MM-DD)'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Valid end time required (HH:MM)'),
  location: z.string().min(1, 'Location is required'),
  estimatedHours: z.number().min(0.1, 'Estimated hours must be greater than 0'),
  reminderEnabled: z.boolean().default(true),
  reminderDaysBefore: z.number().min(1).max(30).default(1),
  tags: z.array(z.string()).default([]),
}).refine((data) => {
  const start = new Date(`${data.startDate}T${data.startTime}:00`);
  const end = new Date(`${data.endDate}T${data.endTime}:00`);
  return end >= start;
}, {
  message: 'End date and time must be after or equal to Start date and time',
  path: ['endTime'],
});

export const completeJobSchema = z.object({
  actualHours: z.number().min(0.1, 'Actual hours must be greater than 0'),
  completionNote: z.string().min(3, 'Please provide a completion note or report summary'),
});

export const commentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty').max(1000, 'Comment is too long (max 1000 chars)'),
});

export const departmentSchema = z.object({
  name: z.string().min(2, 'Department name is required'),
  code: z.string().min(2, 'Department code is required').max(10, 'Code max 10 characters'),
  isActive: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().min(2, 'Category name is required'),
  description: z.string().optional(),
  color: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional().default(''),
  phone: z.string().optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  timezone: z.string().default('Asia/Bangkok'),
});
