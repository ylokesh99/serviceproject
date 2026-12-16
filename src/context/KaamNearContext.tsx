"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  AuthUser,
  AvailabilitySlot,
  CustomerProfile,
  JobRequest,
  JobRequestStatus,
  PlatformEnquiry,
  WageUnit,
  WorkerCategory,
  WorkerProfile,
  WorkerReview,
} from "@/types";
import {
  DEMO_CUSTOMER_PROFILES,
  DEMO_ENQUIRIES,
  DEMO_JOB_REQUESTS,
  DEMO_PASSWORDS,
  DEMO_REVIEWS,
  DEMO_USERS,
  DEMO_WORKERS,
} from "@/data/demo-workers";
import { findAreaCoordinates } from "@/data/locations";
import { createWorkerAvatarDataUri } from "@/lib/avatar";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

const STORAGE_KEY = "kaamnear_prototype_state_v3";

interface PersistedState {
  users: AuthUser[];
  passwords: Record<string, string>;
  workers: WorkerProfile[];
  customers: Record<string, CustomerProfile>;
  jobRequests: JobRequest[];
  reviews: WorkerReview[];
  enquiries: PlatformEnquiry[];
  currentUserId: string | null;
  guestLocation: string;
  guestCoords: { latitude: number; longitude: number };
  locationSource: "preset" | "gps" | "search";
}

function getInitialState(): PersistedState {
  return {
    users: DEMO_USERS,
    passwords: { ...DEMO_PASSWORDS },
    workers: DEMO_WORKERS,
    customers: { ...DEMO_CUSTOMER_PROFILES },
    jobRequests: DEMO_JOB_REQUESTS,
    reviews: DEMO_REVIEWS,
    enquiries: DEMO_ENQUIRIES,
    currentUserId: null,
    guestLocation: "Kakinada",
    guestCoords: { latitude: 16.9891, longitude: 82.2475 },
    locationSource: "preset",
  };
}

export interface RegisterCustomerInput {
  fullName: string;
  mobileNumber: string;
  email: string;
  password: string;
  preferredArea: string;
  latitude?: number;
  longitude?: number;
}

export interface RegisterWorkerInput {
  fullName: string;
  mobileNumber: string;
  email: string;
  password: string;
  photoUrl?: string;
  profession: WorkerCategory;
  skills: string[];
  experienceYears: number;
  serviceArea: string;
  latitude?: number;
  longitude?: number;
  wageAmount: number;
  wageUnit: WageUnit;
  languages: string[];
  bio?: string;
  workingHoursStart?: string;
  workingHoursEnd?: string;
}

export interface SubmitJobRequestInput {
  workerId: string;
  title: string;
  description: string;
  jobLocation: string;
  preferredDate: string;
  preferredTime: string;
  estimatedBudget?: number;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface KaamNearContextValue {
  hydrated: boolean;
  supabaseEnabled: boolean;
  currentUser: AuthUser | null;
  currentCustomer: CustomerProfile | null;
  currentWorker: WorkerProfile | null;
  activeLocation: string;
  activeCoords: {
    latitude: number;
    longitude: number;
    label: string;
    source: "preset" | "gps" | "search";
  };
  workers: WorkerProfile[];
  availableWorkers: WorkerProfile[];
  jobRequests: JobRequest[];
  reviews: WorkerReview[];
  enquiries: PlatformEnquiry[];
  setCustomerLocation: (
    area: string,
    coords?: {
      latitude: number;
      longitude: number;
      source?: "preset" | "gps" | "search";
    }
  ) => void;
  relocateDemoWorkersNearMe: (
    latitude: number,
    longitude: number,
    areaLabel: string
  ) => void;
  registerCustomer: (input: RegisterCustomerInput) => Promise<ActionResult>;
  loginCustomer: (email: string, password: string) => Promise<ActionResult>;
  loginDemoCustomer: (customerId?: string) => Promise<ActionResult>;
  registerWorker: (input: RegisterWorkerInput) => Promise<ActionResult>;
  loginWorker: (email: string, password: string) => Promise<ActionResult>;
  loginDemoWorker: (workerId?: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
  toggleWorkerAvailability: (workerId: string, isAvailable: boolean) => Promise<void>;
  updateWorkerAvailabilitySlot: (
    workerId: string,
    slot: AvailabilitySlot
  ) => Promise<void>;
  updateWorkerProfile: (
    workerId: string,
    updates: Partial<WorkerProfile>
  ) => Promise<void>;
  updateCustomerProfile: (updates: Partial<CustomerProfile>) => Promise<void>;
  submitJobRequest: (
    input: SubmitJobRequestInput
  ) => Promise<{ ok: boolean; error?: string; request?: JobRequest }>;
  respondToJobRequest: (
    requestId: string,
    status: JobRequestStatus,
    note?: string
  ) => Promise<void>;
  submitReview: (input: {
    workerId: string;
    jobRequestId?: string;
    rating: number;
    comment: string;
  }) => Promise<ActionResult>;
  toggleSaveWorker: (workerId: string) => void;
  recordRecentlyViewedWorker: (workerId: string) => void;
  sendEnquiry: (workerId: string, message: string) => Promise<ActionResult>;
  replyEnquiry: (enquiryId: string, reply: string) => Promise<void>;
  resetDemoData: () => void;
}

const KaamNearContext = createContext<KaamNearContextValue | null>(null);

export function KaamNearProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(getInitialState);
  const [hydrated, setHydrated] = useState(false);
  const supabaseEnabled = isSupabaseConfigured();

  // Load persisted local state on mount and sync across browser tabs
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PersistedState;
          if (parsed && Array.isArray(parsed.workers)) {
            setState(parsed);
          }
        }
      } catch {
        // Fallback to initial seeded state
      } finally {
        setHydrated(true);
      }
    }, 0);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as PersistedState;
          setState(parsed);
        } catch {
          // Ignore malformed storage events
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const persistState = useCallback(
    (updater: (prev: PersistedState) => PersistedState) => {
      setState((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    []
  );

  const currentUser = useMemo(() => {
    if (!state.currentUserId) return null;
    return state.users.find((u) => u.id === state.currentUserId) ?? null;
  }, [state.users, state.currentUserId]);

  const currentCustomer = useMemo(() => {
    if (!currentUser || currentUser.role !== "customer") return null;
    return state.customers[currentUser.id] ?? null;
  }, [currentUser, state.customers]);

  const currentWorker = useMemo(() => {
    if (!currentUser || currentUser.role !== "worker") return null;
    return state.workers.find((w) => w.id === currentUser.id) ?? null;
  }, [currentUser, state.workers]);

  const activeLocation = useMemo(() => {
    if (currentCustomer?.preferredArea) return currentCustomer.preferredArea;
    return state.guestLocation || "Kakinada";
  }, [currentCustomer, state.guestLocation]);

  const activeCoords = useMemo(() => {
    if (
      currentCustomer &&
      typeof currentCustomer.latitude === "number" &&
      typeof currentCustomer.longitude === "number"
    ) {
      return {
        latitude: currentCustomer.latitude,
        longitude: currentCustomer.longitude,
        label: currentCustomer.preferredArea || "Kakinada",
        source: state.locationSource || "preset",
      };
    }
    const fallback = findAreaCoordinates(state.guestLocation || "Kakinada");
    return {
      latitude: state.guestCoords?.latitude ?? fallback.latitude,
      longitude: state.guestCoords?.longitude ?? fallback.longitude,
      label: state.guestLocation || "Kakinada",
      source: state.locationSource || "preset",
    };
  }, [
    currentCustomer,
    state.guestCoords,
    state.guestLocation,
    state.locationSource,
  ]);

  // Strip private fields when exposing public worker list
  const workers = useMemo(() => {
    return state.workers.map((w) => {
      if (currentUser?.role === "worker" && currentUser.id === w.id) {
        return w;
      }
      return {
        ...w,
        exactAddressPrivate: undefined,
        mobilePrivate: undefined,
        emailPrivate: undefined,
      };
    });
  }, [state.workers, currentUser]);

  const availableWorkers = useMemo(
    () => workers.filter((w) => w.isAvailable),
    [workers]
  );

  const setCustomerLocation = useCallback(
    (
      area: string,
      customCoords?: {
        latitude: number;
        longitude: number;
        source?: "preset" | "gps" | "search";
      }
    ) => {
      const coords =
        customCoords ?? { ...findAreaCoordinates(area), source: "preset" as const };
      persistState((prev) => {
        const nextCustomers = { ...prev.customers };
        if (prev.currentUserId && nextCustomers[prev.currentUserId]) {
          nextCustomers[prev.currentUserId] = {
            ...nextCustomers[prev.currentUserId],
            preferredArea: area,
            latitude: coords.latitude,
            longitude: coords.longitude,
          };
        }
        return {
          ...prev,
          guestLocation: area,
          guestCoords: { latitude: coords.latitude, longitude: coords.longitude },
          locationSource: coords.source ?? "preset",
          customers: nextCustomers,
        };
      });
    },
    [persistState]
  );

  const relocateDemoWorkersNearMe = useCallback(
    (latitude: number, longitude: number, areaLabel: string) => {
      const offsets: Array<[number, number, string]> = [
        [0.004, 0.005, "0.6 km North-East"],
        [-0.007, 0.006, "0.9 km South-East"],
        [0.011, -0.008, "1.4 km North-West"],
        [-0.014, -0.009, "1.8 km South-West"],
        [0.018, 0.012, "2.3 km East"],
        [-0.021, 0.015, "2.8 km South-East"],
        [0.024, -0.016, "3.1 km North-West"],
        [-0.006, -0.018, "2.0 km West"],
        [0.008, 0.022, "2.5 km East"],
        [-0.027, -0.011, "3.3 km South-West"],
        [0.032, 0.019, "4.1 km North-East"],
        [-0.035, 0.025, "4.7 km South-East"],
        [0.041, -0.028, "5.4 km North-West"],
        [-0.019, 0.033, "4.0 km East"],
      ];

      const cleanArea = areaLabel.split(",")[0].trim() || "Your Area";

      persistState((prev) => ({
        ...prev,
        workers: prev.workers.map((w, idx) => {
          if (!w.isDemo) return w;
          const [dLat, dLng, zone] = offsets[idx % offsets.length];
          return {
            ...w,
            latitude: Number((latitude + dLat).toFixed(5)),
            longitude: Number((longitude + dLng).toFixed(5)),
            serviceArea: `${cleanArea} (${zone})`,
            city: areaLabel.includes(",")
              ? areaLabel.split(",").slice(1).join(",").trim()
              : "Nearby",
          };
        }),
      }));
    },
    [persistState]
  );

  const registerCustomer = useCallback(
    async (input: RegisterCustomerInput): Promise<ActionResult> => {
      const email = input.email.trim().toLowerCase();
      if (!email || !input.password || !input.fullName.trim() || !input.mobileNumber.trim()) {
        return { ok: false, error: "Please fill in all required fields." };
      }

      if (supabaseEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signUp({
            email,
            password: input.password,
            options: {
              data: { role: "customer", full_name: input.fullName.trim() },
            },
          });
          if (error) return { ok: false, error: error.message };
          if (data.user) {
            const coords = findAreaCoordinates(input.preferredArea);
            await supabase.from("users").upsert({
              id: data.user.id,
              role: "customer",
              full_name: input.fullName.trim(),
              email,
              mobile_number: input.mobileNumber.trim(),
            });
            await supabase.from("customer_profiles").upsert({
              id: data.user.id,
              full_name: input.fullName.trim(),
              preferred_area: input.preferredArea,
              latitude: coords.latitude,
              longitude: coords.longitude,
            });
          }
        }
      }

      const existing = state.users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        return {
          ok: false,
          error: "An account with this email already exists. Please log in instead.",
        };
      }

      const id = `cust-${Date.now()}`;
      const fallback = findAreaCoordinates(input.preferredArea);
      const coords =
        typeof input.latitude === "number" && typeof input.longitude === "number"
          ? { latitude: input.latitude, longitude: input.longitude }
          : fallback;
      const now = new Date().toISOString();

      const newUser: AuthUser = {
        id,
        role: "customer",
        fullName: input.fullName.trim(),
        email,
        mobileNumber: input.mobileNumber.trim(),
        createdAt: now,
      };

      const newCustomer: CustomerProfile = {
        id,
        fullName: input.fullName.trim(),
        email,
        mobileNumber: input.mobileNumber.trim(),
        preferredArea: input.preferredArea || "Kakinada",
        city:
          fallback.city ||
          (input.preferredArea.toLowerCase().includes("hyderabad")
            ? "Hyderabad"
            : "Kakinada"),
        latitude: coords.latitude,
        longitude: coords.longitude,
        recentlyViewedWorkerIds: [],
        savedWorkerIds: [],
        createdAt: now,
      };

      persistState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        passwords: { ...prev.passwords, [email]: input.password },
        customers: { ...prev.customers, [id]: newCustomer },
        currentUserId: id,
        guestLocation: input.preferredArea || prev.guestLocation,
      }));

      return { ok: true };
    },
    [persistState, state.users, supabaseEnabled]
  );

  const loginCustomer = useCallback(
    async (emailInput: string, password: string): Promise<ActionResult> => {
      const email = emailInput.trim().toLowerCase();

      if (supabaseEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) return { ok: false, error: error.message };
        }
      }

      const user = state.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        return { ok: false, error: "No customer account found with this email." };
      }
      if (user.role !== "customer") {
        return {
          ok: false,
          error:
            "This email is registered as a Worker account. Please use the Worker Login portal.",
        };
      }
      if (state.passwords[email] !== password) {
        return { ok: false, error: "Incorrect password. Please try again." };
      }

      persistState((prev) => ({
        ...prev,
        currentUserId: user.id,
      }));
      return { ok: true };
    },
    [persistState, state.passwords, state.users, supabaseEnabled]
  );

  const loginDemoCustomer = useCallback(
    async (customerId = "demo-customer-kakinada-1"): Promise<ActionResult> => {
      persistState((prev) => ({
        ...prev,
        currentUserId: customerId,
      }));
      return { ok: true };
    },
    [persistState]
  );

  const registerWorker = useCallback(
    async (input: RegisterWorkerInput): Promise<ActionResult> => {
      const email = input.email.trim().toLowerCase();
      if (!email || !input.password || !input.fullName.trim() || !input.mobileNumber.trim()) {
        return { ok: false, error: "Please complete all required registration fields." };
      }

      if (supabaseEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signUp({
            email,
            password: input.password,
            options: {
              data: { role: "worker", full_name: input.fullName.trim() },
            },
          });
          if (error) return { ok: false, error: error.message };
          if (data.user) {
            const coords = findAreaCoordinates(input.serviceArea);
            await supabase.from("users").upsert({
              id: data.user.id,
              role: "worker",
              full_name: input.fullName.trim(),
              email,
              mobile_number: input.mobileNumber.trim(),
            });
            await supabase.from("worker_profiles").upsert({
              id: data.user.id,
              full_name: input.fullName.trim(),
              photo_url: input.photoUrl || null,
              profession: input.profession,
              skills: input.skills,
              experience_years: input.experienceYears,
              service_area: input.serviceArea,
              latitude: coords.latitude,
              longitude: coords.longitude,
              wage_amount: input.wageAmount,
              wage_unit: input.wageUnit,
              languages: input.languages,
              bio: input.bio || "",
              working_hours_start: input.workingHoursStart || "08:00",
              working_hours_end: input.workingHoursEnd || "19:00",
              is_available: true,
              is_demo: false,
            });
          }
        }
      }

      const existing = state.users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        return {
          ok: false,
          error: "An account with this email already exists. Please use Worker Login.",
        };
      }

      const id = `worker-${Date.now()}`;
      const fallback = findAreaCoordinates(input.serviceArea);
      const coords =
        typeof input.latitude === "number" && typeof input.longitude === "number"
          ? { latitude: input.latitude, longitude: input.longitude }
          : fallback;
      const now = new Date().toISOString();
      const today = now.split("T")[0];

      const newUser: AuthUser = {
        id,
        role: "worker",
        fullName: input.fullName.trim(),
        email,
        mobileNumber: input.mobileNumber.trim(),
        createdAt: now,
      };

      const photoUrl =
        input.photoUrl?.trim() ||
        createWorkerAvatarDataUri(input.fullName.trim(), "#1e40af", "#2563eb", "#172554");

      const newWorker: WorkerProfile = {
        id,
        fullName: input.fullName.trim(),
        photoUrl,
        profession: input.profession,
        skills: input.skills.length > 0 ? input.skills : [input.profession],
        experienceYears: Number(input.experienceYears) || 1,
        serviceArea: input.serviceArea || "Kakinada",
        city:
          fallback.city ||
          (input.serviceArea.toLowerCase().includes("hyderabad")
            ? "Hyderabad"
            : "Kakinada"),
        latitude: coords.latitude,
        longitude: coords.longitude,
        mobilePrivate: input.mobileNumber.trim(),
        emailPrivate: email,
        wageAmount: Number(input.wageAmount) || 700,
        wageUnit: input.wageUnit,
        languages: input.languages.length > 0 ? input.languages : ["Telugu", "Hindi"],
        bio:
          input.bio?.trim() ||
          `Skilled ${input.profession.toLowerCase().replace(/s$/, "")} serving ${input.serviceArea}, Hyderabad.`,
        workingHoursStart: input.workingHoursStart || "08:00",
        workingHoursEnd: input.workingHoursEnd || "19:00",
        isAvailable: true,
        availabilitySchedule: [
          {
            date: today,
            isAvailable: true,
            startTime: input.workingHoursStart || "08:00",
            endTime: input.workingHoursEnd || "19:00",
          },
        ],
        isDemo: false,
        ratingAvg: 5.0,
        reviewCount: 0,
        completedJobsCount: 0,
        createdAt: now,
      };

      persistState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        passwords: { ...prev.passwords, [email]: input.password },
        workers: [newWorker, ...prev.workers],
        currentUserId: id,
      }));

      return { ok: true };
    },
    [persistState, state.users, supabaseEnabled]
  );

  const loginWorker = useCallback(
    async (emailInput: string, password: string): Promise<ActionResult> => {
      const email = emailInput.trim().toLowerCase();

      if (supabaseEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) return { ok: false, error: error.message };
        }
      }

      const user = state.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        return { ok: false, error: "No worker account found with this email." };
      }
      if (user.role !== "worker") {
        return {
          ok: false,
          error:
            "This email belongs to a Customer account. Please use the Customer Login portal.",
        };
      }
      if (state.passwords[email] !== password) {
        return { ok: false, error: "Incorrect password. Please try again." };
      }

      persistState((prev) => ({
        ...prev,
        currentUserId: user.id,
      }));
      return { ok: true };
    },
    [persistState, state.passwords, state.users, supabaseEnabled]
  );

  const loginDemoWorker = useCallback(
    async (workerId = "demo-worker-kakinada-1"): Promise<ActionResult> => {
      persistState((prev) => ({
        ...prev,
        currentUserId: workerId,
      }));
      return { ok: true };
    },
    [persistState]
  );

  const logout = useCallback(async () => {
    if (supabaseEnabled) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    persistState((prev) => ({
      ...prev,
      currentUserId: null,
    }));
  }, [persistState, supabaseEnabled]);

  const toggleWorkerAvailability = useCallback(
    async (workerId: string, isAvailable: boolean) => {
      if (supabaseEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from("worker_profiles")
            .update({ is_available: isAvailable, updated_at: new Date().toISOString() })
            .eq("id", workerId);
        }
      }

      const today = new Date().toISOString().split("T")[0];
      persistState((prev) => ({
        ...prev,
        workers: prev.workers.map((w) => {
          if (w.id !== workerId) return w;
          const hasToday = w.availabilitySchedule.some((s) => s.date === today);
          const updatedSchedule = hasToday
            ? w.availabilitySchedule.map((s) =>
                s.date === today ? { ...s, isAvailable } : s
              )
            : [
                {
                  date: today,
                  isAvailable,
                  startTime: w.workingHoursStart,
                  endTime: w.workingHoursEnd,
                },
                ...w.availabilitySchedule,
              ];
          return {
            ...w,
            isAvailable,
            availabilitySchedule: updatedSchedule,
          };
        }),
      }));
    },
    [persistState, supabaseEnabled]
  );

  const updateWorkerAvailabilitySlot = useCallback(
    async (workerId: string, slot: AvailabilitySlot) => {
      if (supabaseEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase.from("worker_availability").upsert({
            worker_id: workerId,
            available_date: slot.date,
            is_available: slot.isAvailable,
            start_time: slot.startTime,
            end_time: slot.endTime,
            notes: slot.notes ?? null,
          });
        }
      }

      const today = new Date().toISOString().split("T")[0];
      persistState((prev) => ({
        ...prev,
        workers: prev.workers.map((w) => {
          if (w.id !== workerId) return w;
          const exists = w.availabilitySchedule.some((s) => s.date === slot.date);
          const nextSchedule = exists
            ? w.availabilitySchedule.map((s) => (s.date === slot.date ? slot : s))
            : [...w.availabilitySchedule, slot].sort((a, b) =>
                a.date.localeCompare(b.date)
              );
          return {
            ...w,
            isAvailable: slot.date === today ? slot.isAvailable : w.isAvailable,
            availabilitySchedule: nextSchedule,
          };
        }),
      }));
    },
    [persistState, supabaseEnabled]
  );

  const updateWorkerProfile = useCallback(
    async (workerId: string, updates: Partial<WorkerProfile>) => {
      const hasExplicitCoords =
        typeof updates.latitude === "number" &&
        typeof updates.longitude === "number";
      const coords =
        !hasExplicitCoords && updates.serviceArea
          ? findAreaCoordinates(updates.serviceArea)
          : null;

      persistState((prev) => ({
        ...prev,
        workers: prev.workers.map((w) =>
          w.id === workerId
            ? {
                ...w,
                ...updates,
                ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
              }
            : w
        ),
        users: updates.fullName
          ? prev.users.map((u) =>
              u.id === workerId ? { ...u, fullName: updates.fullName! } : u
            )
          : prev.users,
      }));
    },
    [persistState]
  );

  const updateCustomerProfile = useCallback(
    async (updates: Partial<CustomerProfile>) => {
      if (!currentUser || currentUser.role !== "customer") return;
      const hasExplicitCoords =
        typeof updates.latitude === "number" &&
        typeof updates.longitude === "number";
      const coords =
        !hasExplicitCoords && updates.preferredArea
          ? findAreaCoordinates(updates.preferredArea)
          : null;

      persistState((prev) => {
        const existing = prev.customers[currentUser.id];
        if (!existing) return prev;
        const nextLat = hasExplicitCoords
          ? updates.latitude!
          : coords?.latitude ?? existing.latitude;
        const nextLng = hasExplicitCoords
          ? updates.longitude!
          : coords?.longitude ?? existing.longitude;
        return {
          ...prev,
          guestLocation: updates.preferredArea ?? prev.guestLocation,
          guestCoords: { latitude: nextLat, longitude: nextLng },
          customers: {
            ...prev.customers,
            [currentUser.id]: {
              ...existing,
              ...updates,
              latitude: nextLat,
              longitude: nextLng,
            },
          },
          users: prev.users.map((u) =>
            u.id === currentUser.id
              ? {
                  ...u,
                  fullName: updates.fullName ?? u.fullName,
                  mobileNumber: updates.mobileNumber ?? u.mobileNumber,
                }
              : u
          ),
        };
      });
    },
    [currentUser, persistState]
  );

  const submitJobRequest = useCallback(
    async (
      input: SubmitJobRequestInput
    ): Promise<{ ok: boolean; error?: string; request?: JobRequest }> => {
      if (!currentUser || currentUser.role !== "customer") {
        return {
          ok: false,
          error: "Please sign in with a Customer account to send a job request.",
        };
      }

      const worker = state.workers.find((w) => w.id === input.workerId);
      if (!worker) {
        return { ok: false, error: "Selected worker could not be found." };
      }

      const coords = findAreaCoordinates(input.jobLocation);
      const now = new Date().toISOString();
      const request: JobRequest = {
        id: `job-${Date.now()}`,
        customerId: currentUser.id,
        workerId: worker.id,
        customerName: currentUser.fullName,
        workerName: worker.fullName,
        workerPhotoUrl: worker.photoUrl,
        profession: worker.profession,
        title: input.title.trim(),
        description: input.description.trim(),
        jobLocation: input.jobLocation.trim(),
        jobLatitude: coords.latitude,
        jobLongitude: coords.longitude,
        preferredDate: input.preferredDate,
        preferredTime: input.preferredTime,
        estimatedBudget: input.estimatedBudget ?? worker.wageAmount,
        wageUnit: worker.wageUnit,
        status: "pending",
        createdAt: now,
        updatedAt: now,
      };

      if (supabaseEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase.from("job_requests").insert({
            customer_id: currentUser.id,
            worker_id: worker.id,
            customer_name: currentUser.fullName,
            worker_name: worker.fullName,
            profession: worker.profession,
            title: request.title,
            description: request.description,
            job_location: request.jobLocation,
            job_latitude: coords.latitude,
            job_longitude: coords.longitude,
            preferred_date: request.preferredDate,
            preferred_time: request.preferredTime,
            estimated_budget: request.estimatedBudget,
            status: "pending",
          });
        }
      }

      persistState((prev) => ({
        ...prev,
        jobRequests: [request, ...prev.jobRequests],
      }));

      return { ok: true, request };
    },
    [currentUser, persistState, state.workers, supabaseEnabled]
  );

  const respondToJobRequest = useCallback(
    async (requestId: string, status: JobRequestStatus, note?: string) => {
      const now = new Date().toISOString();

      if (supabaseEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from("job_requests")
            .update({
              status,
              worker_response_note: note ?? null,
              updated_at: now,
            })
            .eq("id", requestId);
        }
      }

      persistState((prev) => {
        const target = prev.jobRequests.find((r) => r.id === requestId);
        const wasNotCompleted = target && target.status !== "completed" && status === "completed";

        return {
          ...prev,
          jobRequests: prev.jobRequests.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  status,
                  workerResponseNote: note ?? r.workerResponseNote,
                  updatedAt: now,
                }
              : r
          ),
          workers: wasNotCompleted && target
            ? prev.workers.map((w) =>
                w.id === target.workerId
                  ? { ...w, completedJobsCount: w.completedJobsCount + 1 }
                  : w
              )
            : prev.workers,
        };
      });
    },
    [persistState, supabaseEnabled]
  );

  const submitReview = useCallback(
    async (input: {
      workerId: string;
      jobRequestId?: string;
      rating: number;
      comment: string;
    }): Promise<ActionResult> => {
      if (!currentUser || currentUser.role !== "customer") {
        return { ok: false, error: "Only logged-in customers can post a review." };
      }

      const newReview: WorkerReview = {
        id: `rev-${Date.now()}`,
        jobRequestId: input.jobRequestId,
        workerId: input.workerId,
        customerId: currentUser.id,
        customerName: currentUser.fullName,
        rating: input.rating,
        comment: input.comment.trim(),
        createdAt: new Date().toISOString(),
      };

      persistState((prev) => {
        const nextReviews = [newReview, ...prev.reviews];
        const workerReviews = nextReviews.filter((r) => r.workerId === input.workerId);
        const avg =
          workerReviews.reduce((acc, r) => acc + r.rating, 0) /
          Math.max(1, workerReviews.length);

        return {
          ...prev,
          reviews: nextReviews,
          workers: prev.workers.map((w) =>
            w.id === input.workerId
              ? {
                  ...w,
                  ratingAvg: Math.round(avg * 10) / 10,
                  reviewCount: workerReviews.length,
                }
              : w
          ),
        };
      });

      return { ok: true };
    },
    [currentUser, persistState]
  );

  const toggleSaveWorker = useCallback(
    (workerId: string) => {
      if (!currentUser || currentUser.role !== "customer") return;
      persistState((prev) => {
        const cust = prev.customers[currentUser.id];
        if (!cust) return prev;
        const exists = cust.savedWorkerIds.includes(workerId);
        const savedWorkerIds = exists
          ? cust.savedWorkerIds.filter((id) => id !== workerId)
          : [workerId, ...cust.savedWorkerIds];
        return {
          ...prev,
          customers: {
            ...prev.customers,
            [currentUser.id]: { ...cust, savedWorkerIds },
          },
        };
      });
    },
    [currentUser, persistState]
  );

  const recordRecentlyViewedWorker = useCallback(
    (workerId: string) => {
      if (!currentUser || currentUser.role !== "customer") return;
      persistState((prev) => {
        const cust = prev.customers[currentUser.id];
        if (!cust) return prev;
        if (cust.recentlyViewedWorkerIds[0] === workerId) return prev;
        const recentlyViewedWorkerIds = [
          workerId,
          ...cust.recentlyViewedWorkerIds.filter((id) => id !== workerId),
        ].slice(0, 6);
        return {
          ...prev,
          customers: {
            ...prev.customers,
            [currentUser.id]: { ...cust, recentlyViewedWorkerIds },
          },
        };
      });
    },
    [currentUser, persistState]
  );

  const sendEnquiry = useCallback(
    async (workerId: string, message: string): Promise<ActionResult> => {
      if (!currentUser || currentUser.role !== "customer") {
        return {
          ok: false,
          error: "Please sign in as a Customer to message workers safely through KaamNear.",
        };
      }
      const worker = state.workers.find((w) => w.id === workerId);
      if (!worker) return { ok: false, error: "Worker not found." };

      const enquiry: PlatformEnquiry = {
        id: `enq-${Date.now()}`,
        workerId,
        workerName: worker.fullName,
        customerId: currentUser.id,
        customerName: currentUser.fullName,
        message: message.trim(),
        createdAt: new Date().toISOString(),
      };

      persistState((prev) => ({
        ...prev,
        enquiries: [enquiry, ...prev.enquiries],
      }));

      return { ok: true };
    },
    [currentUser, persistState, state.workers]
  );

  const replyEnquiry = useCallback(
    async (enquiryId: string, reply: string) => {
      persistState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) =>
          e.id === enquiryId ? { ...e, reply: reply.trim() } : e
        ),
      }));
    },
    [persistState]
  );

  const resetDemoData = useCallback(() => {
    const fresh = getInitialState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
    setState(fresh);
  }, []);

  const value: KaamNearContextValue = {
    hydrated,
    supabaseEnabled,
    currentUser,
    currentCustomer,
    currentWorker,
    activeLocation,
    activeCoords,
    workers,
    availableWorkers,
    jobRequests: state.jobRequests,
    reviews: state.reviews,
    enquiries: state.enquiries,
    setCustomerLocation,
    relocateDemoWorkersNearMe,
    registerCustomer,
    loginCustomer,
    loginDemoCustomer,
    registerWorker,
    loginWorker,
    loginDemoWorker,
    logout,
    toggleWorkerAvailability,
    updateWorkerAvailabilitySlot,
    updateWorkerProfile,
    updateCustomerProfile,
    submitJobRequest,
    respondToJobRequest,
    submitReview,
    toggleSaveWorker,
    recordRecentlyViewedWorker,
    sendEnquiry,
    replyEnquiry,
    resetDemoData,
  };

  return (
    <KaamNearContext.Provider value={value}>{children}</KaamNearContext.Provider>
  );
}

export function useKaamNear() {
  const ctx = useContext(KaamNearContext);
  if (!ctx) {
    throw new Error("useKaamNear must be used inside KaamNearProvider");
  }
  return ctx;
}
