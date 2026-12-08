DROP POLICY IF EXISTS "Wein-Fotos lesen (Eigentümer oder geteilt)" ON storage.objects;

CREATE POLICY "Wein-Fotos lesen (Eigentümer)"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'wine-photos'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);