-- Profile pictures — the storage bucket and its rules.
--
-- The app writes to this bucket through the browser client (anon key), so the
-- bucket is PUBLIC for reads and policy-gated for writes: a learner may only
-- write inside a folder named after their own auth uid. The URL is then
-- re-validated by POST /api/profile/avatar, which also insists the path
-- contains that uid — two gates, because a public write policy on a shared
-- bucket is exactly the thing that gets abused.
--
-- Run in the Supabase SQL editor (rule 7: production migrations in file order).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do nothing;

-- Reads are public: a picture on a profile is meant to be seen.
drop policy if exists "avatar reads are public" on storage.objects;
create policy "avatar reads are public"
  on storage.objects for select
  using (bucket_id = 'avatars');

-- Writes: your folder only. auth.uid() is the Supabase auth user id, which is
  -- what the client sends as the first path segment.
drop policy if exists "avatar writes are own-folder" on storage.objects;
create policy "avatar writes are own-folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ...and you may replace your own picture.
drop policy if exists "avatar updates are own-folder" on storage.objects;
create policy "avatar updates are own-folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
