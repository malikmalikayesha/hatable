-- Fingerprint of the page's visible content, so re-roasts of an unchanged page keep their score.
ALTER TABLE roasts ADD COLUMN content_hash TEXT;
