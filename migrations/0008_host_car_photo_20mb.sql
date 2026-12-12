-- Raise stored owner-photo metadata limit to match original-quality direct Blob uploads.
-- Existing submissions and image records are preserved.
ALTER TABLE enquiry_photo DROP CONSTRAINT IF EXISTS enquiry_photo_size_chk;
ALTER TABLE enquiry_photo ADD CONSTRAINT enquiry_photo_size_chk CHECK (byte_size > 0 AND byte_size <= 20971520);
