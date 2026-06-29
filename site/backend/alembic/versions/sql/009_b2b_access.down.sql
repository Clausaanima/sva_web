DROP TABLE IF EXISTS admin_message_templates;
DROP TABLE IF EXISTS admin_audit_log;
DROP TABLE IF EXISTS user_invites;
ALTER TABLE users DROP COLUMN IF EXISTS is_staff;
ALTER TABLE users DROP COLUMN IF EXISTS password_set_at;
