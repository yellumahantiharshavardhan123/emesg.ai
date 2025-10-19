# E-MESG MVP - Setup & Deploy

## Prerequisites
- Node 18+
- Supabase project (URL and ANON key)
- Enable Auth Providers:
  - Google OAuth (set redirect to your site origin)
  - Phone (configure SMS provider)
- Create Storage bucket: `emedia` (public)
- Database tables (SQL):

```sql
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  photo_url text,
  status text,
  last_seen timestamptz
);

create table if not exists chats (
  id uuid primary key default gen_random_uuid(),
  user1_id uuid not null references auth.users(id) on delete cascade,
  user2_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references chats(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  content text,
  media_url text,
  created_at timestamptz not null default now(),
  seen boolean default false
);

create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo text,
  created_by uuid not null references auth.users(id) on delete cascade,
  participants uuid[] not null default '{}'
);

create table if not exists vibes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  content_url text not null,
  caption text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
```

- Realtime: enable for `public` schema tables above.
- Storage policy: Public read; authenticated write for bucket `emedia`.

## Local Setup

1. Copy env file
```bash
cp .env.local.example .env.local
```
2. Fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Install and run
```bash
npm install
npm run dev
```

## Deploy to Vercel
1. Push this repo to GitHub.
2. In Vercel, import the repo.
3. Set Environment Variables at Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Build command: `npm run build`, Output Dir: `dist`.
5. After deploy, set Google OAuth redirect to your Vercel domain.

## Notes
- Phone OTP requires SMS provider configured in Supabase.
- Ensure Realtime is on for messages table to get instant updates.
