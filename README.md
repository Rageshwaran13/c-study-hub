# C Study Hub

**Seven Members. One Goal. Master C Programming.**

A private C Programming Learning Management System built for 1 Admin and 6 Students using React, TypeScript, Vite, Tailwind CSS, Lucide React, React Router, and Supabase (PostgreSQL + Auth + RLS).

## Zero Synthetic Data Policy

- Database migrations create **schema, constraints, indexes, triggers, views, and RLS policies only**.
- Zero fake users, topics, problems, completions, XP transactions, or leaderboard rows exist in the repository.
- Every dashboard metric is computed directly from genuine Supabase records.
- Empty states render cleanly until real activity occurs.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, React Router
- **Backend & Auth:** Supabase (PostgreSQL, Supabase Auth, Row Level Security, PL/pgSQL RPCs, optional Edge Function)
- **Timezone:** `Asia/Kolkata` (IST) for daily missions, deadlines, weekly leaderboards, and streaks
- **Hosting:** Vercel

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Run checks and tests:
   ```bash
   npm run lint
   npm run build
   node --test tests/utils.test.ts
   ```

## Supabase Production Setup

1. Create a new Supabase project.
2. Open **SQL Editor** and run the migrations in order:
   - `supabase/migrations/20240101_001_initial_schema.sql`
   - `supabase/migrations/20240101_002_rpc.sql`
3. Configure **Authentication -> Providers -> Email**:
   - Keep **Confirm email** enabled as desired.
   - For strict private access, disable public signups in Supabase Auth (**Allow new users to sign up = OFF**) and invite members via Supabase Auth -> Users -> Invite user (or deploy the `invite-student` Edge Function below).
   - Add your Vercel production URL (and `http://localhost:5173`) under **Authentication -> URL Configuration -> Redirect URLs**.
4. **Provision the single Admin account securely:**
   - Create your Admin user in **Supabase Dashboard -> Authentication -> Users -> Add user** (or invite yourself).
   - Run this SQL once in **SQL Editor** with your real Admin email:
     ```sql
     update public.profiles
     set role = 'admin'
     where lower(email) = lower('your-admin-email@example.com');
     ```
   - Never allow client-side role promotion; RLS blocks all direct updates to `profiles.role`.
5. *(Optional)* Deploy the `invite-student` Edge Function so the Admin Dashboard can send Supabase Auth invite emails directly:
   ```bash
   supabase functions deploy invite-student
   ```
   (Supabase automatically injects `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` into Edge Functions — never expose the service role key in frontend code.)

## Vercel Deployment

1. Push this repository to GitHub.
2. Import the repository in **Vercel**.
3. Framework preset: **Vite** (`npm run build`, output directory `dist`).
4. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy. `vercel.json` handles SPA routing rewrites automatically.
