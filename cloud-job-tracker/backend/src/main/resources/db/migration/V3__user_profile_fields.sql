ALTER TABLE app_users
  ADD COLUMN target_role VARCHAR(120) DEFAULT 'Full-Stack Java Developer',
  ADD COLUMN preferred_location VARCHAR(120) DEFAULT 'Bengaluru / Dubai';
