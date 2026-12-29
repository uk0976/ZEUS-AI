-- ZEUS AI — Supabase Private Storage Bucket & RLS Setup
-- Run in Supabase SQL Editor after running Alembic migrations.

INSERT INTO storage.buckets (id, name, public)
VALUES ('zeus-private-uploads', 'zeus-private-uploads', false)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to manage only their own folder: users/<auth.uid()>/...
CREATE POLICY "Users read own private uploads"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'zeus-private-uploads'
  AND (storage.foldername(name))[1] = 'users'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

CREATE POLICY "Users upload to own private folder"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'zeus-private-uploads'
  AND (storage.foldername(name))[1] = 'users'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

CREATE POLICY "Users delete own private uploads"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'zeus-private-uploads'
  AND (storage.foldername(name))[1] = 'users'
  AND (storage.foldername(name))[2] = auth.uid()::text
);
