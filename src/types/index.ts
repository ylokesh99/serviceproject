export type UserRole = "customer" | "worker";

export type WorkerCategory =
  | "Electricians"
  | "Plumbers"
  | "Carpenters"
  | "Painters"
  | "Construction Workers"
  | "Masons"
  | "Welders"
  | "House Cleaners"
  | "AC Technicians"
  | "Mechanics"
  | "Gardeners"
  | "Delivery Helpers"
  | "General Labourers";

export type WageUnit = "hour" | "day";

export type JobRequestStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "completed"
  | "cancelled";

export interface AuthUser {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  mobileNumber: string; // Private - never exposed on public worker listings
  createdAt: string;
}

export interface AvailabilitySlot {
  date: string; // YYYY-MM-DD
  isAvailable: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  notes?: string;
}

export interface WorkerProfile {
  id: string;
  fullName: string;
  photoUrl: string;
  profession: WorkerCategory;
  skills: string[];
  experienceYears: number;
  serviceArea: string;
  city: string;
  latitude: number;
  longitude: number;
  /** Private: only visible to the worker owner in their dashboard/settings */
  exactAddressPrivate?: string;
  /** Private: only visible to the worker owner */
  mobilePrivate?: string;
  /** Private: only visible to the worker owner */
  emailPrivate?: string;
  wageAmount: number;
  wageUnit: WageUnit;
  languages: string[];
  bio: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  isAvailable: boolean;
  availabilitySchedule: AvailabilitySlot[];
  isDemo: boolean;
  ratingAvg: number;
  reviewCount: number;
  completedJobsCount: number;
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  preferredArea: string;
  city: string;
  latitude: number;
  longitude: number;
  addressNotes?: string;
  recentlyViewedWorkerIds: string[];
  savedWorkerIds: string[];
  createdAt: string;
}

export interface JobRequest {
  id: string;
  customerId: string;
  workerId: string;
  customerName: string;
  workerName: string;
  workerPhotoUrl: string;
  profession: WorkerCategory;
  title: string;
  description: string;
  jobLocation: string;
  jobLatitude?: number;
  jobLongitude?: number;
  preferredDate: string;
  preferredTime: string;
  estimatedBudget?: number;
  wageUnit: WageUnit;
  status: JobRequestStatus;
  workerResponseNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerReview {
  id: string;
  jobRequestId?: string;
  workerId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface PlatformEnquiry {
  id: string;
  workerId: string;
  workerName: string;
  customerId: string;
  customerName: string;
  message: string;
  reply?: string;
  createdAt: string;
}
