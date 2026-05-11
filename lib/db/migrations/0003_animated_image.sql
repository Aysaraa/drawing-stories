-- Add animated_image_path column to drawings table
-- Stores the storage-relative path of the AI-generated storybook illustration (nullable)
ALTER TABLE drawings ADD COLUMN animated_image_path TEXT;