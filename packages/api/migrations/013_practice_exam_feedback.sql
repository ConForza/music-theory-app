-- Keep the acknowledgement of a saved practice answer through a lost response and restart.
-- Blind mock and placement responses leave this field empty.
ALTER TABLE prep_responses ADD COLUMN feedback_json TEXT;
