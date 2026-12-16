-- ============================================================================
-- KaamNear Prototype Demonstration Seed Data (Hyderabad, Telangana, India)
-- Note: In Supabase Auth, users must first exist in auth.users before
-- inserting matching UUIDs into public.users and public.worker_profiles.
-- The app also ships with built-in Local Prototype Mode so all 14 Hyderabad
-- demo profiles work immediately without manual DB seeding.
-- ============================================================================

-- Example SQL for seeding demo worker_profiles once auth.users records exist:
-- Each demo row has is_demo = true so the UI clearly marks them as Demo Data.
/*
insert into public.worker_profiles (
  id, full_name, profession, skills, experience_years, service_area, city,
  latitude, longitude, wage_amount, wage_unit, languages, bio,
  working_hours_start, working_hours_end, is_available, is_demo,
  rating_avg, review_count, completed_jobs_count
) values
  ('00000000-0000-0000-0000-000000000101', 'Ramesh Goud', 'Electricians', array['House Wiring','MCB & DB Box','Inverter Setup'], 8, 'Madhapur', 'Hyderabad', 17.4498, 78.3915, 850, 'day', array['Telugu','Hindi','English'], 'Certified domestic electrician serving Madhapur & Hitech City.', '08:00', '20:00', true, true, 4.9, 42, 118),
  ('00000000-0000-0000-0000-000000000102', 'Srinivas Rao', 'Plumbers', array['Leak Repair','Tap & Mixer Fitting','Sump Motor Repair'], 10, 'Kukatpally', 'Hyderabad', 17.4941, 78.3982, 350, 'hour', array['Telugu','Hindi'], 'Experienced plumber for emergency pipe leaks and fittings.', '07:30', '19:30', true, true, 4.8, 36, 95),
  ('00000000-0000-0000-0000-000000000103', 'Mohammed Ismail', 'Carpenters', array['Door Hinges & Locks','Wardrobe Repair','Modular Kitchen'], 12, 'Gachibowli', 'Hyderabad', 17.4412, 78.3504, 1000, 'day', array['Hindi','Urdu','Telugu','English'], 'Master carpenter for furniture repairs and modular fittings.', '09:00', '19:00', true, true, 4.9, 54, 142);
*/
