-- CareOps Platform - Complete Database Schema
-- Run this in PostgreSQL to initialize the complete system

-- Drop existing tables (clean slate)
DROP TABLE IF EXISTS automation_logs CASCADE;
DROP TABLE IF EXISTS inventory_alerts CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS form_submissions CASCADE;
DROP TABLE IF EXISTS forms CASCADE;
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;
DROP TABLE IF EXISTS booking_forms CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS booking_types CASCADE;
DROP TABLE IF EXISTS contacts CASCADE;
DROP TABLE IF EXISTS staff_permissions CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS integrations CASCADE;
DROP TABLE IF EXISTS workspaces CASCADE;

-- ===== WORKSPACES TABLE =====
CREATE TABLE workspaces (
  id SERIAL PRIMARY KEY,
  business_name VARCHAR(255) NOT NULL,
  address TEXT,
  timezone VARCHAR(50) DEFAULT 'UTC',
  contact_email VARCHAR(255),
  is_active BOOLEAN DEFAULT FALSE,
  onboarding_step INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== USERS TABLE (Owner + Staff) =====
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'staff')),
  password_hash VARCHAR(255), -- For future auth
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== STAFF PERMISSIONS =====
CREATE TABLE staff_permissions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  can_view_inbox BOOLEAN DEFAULT TRUE,
  can_manage_bookings BOOLEAN DEFAULT TRUE,
  can_view_forms BOOLEAN DEFAULT TRUE,
  can_view_inventory BOOLEAN DEFAULT FALSE,
  can_change_settings BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== INTEGRATIONS TABLE =====
CREATE TABLE integrations (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('email', 'sms', 'calendar', 'storage', 'webhook')),
  provider VARCHAR(100), -- e.g., 'SendGrid', 'Twilio', 'Google Calendar'
  config JSONB, -- API keys, settings
  is_active BOOLEAN DEFAULT FALSE,
  last_sync TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== CONTACTS TABLE (Leads/Customers) =====
CREATE TABLE contacts (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  source VARCHAR(50), -- 'contact_form', 'booking_page', 'manual'
  status VARCHAR(50) DEFAULT 'new', -- 'new', 'contacted', 'qualified', 'customer'
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== CONVERSATIONS TABLE (Unified Inbox) =====
CREATE TABLE conversations (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  contact_id INTEGER REFERENCES contacts(id) ON DELETE CASCADE,
  status VARCHAR(50) DEFAULT 'open', -- 'open', 'waiting', 'closed'
  assigned_to INTEGER REFERENCES users(id),
  last_message_at TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== MESSAGES TABLE =====
CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER REFERENCES conversations(id) ON DELETE CASCADE,
  sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('contact', 'staff', 'automated')),
  sender_id INTEGER, -- references users(id) if staff
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('email', 'sms')),
  content TEXT NOT NULL,
  direction VARCHAR(10) CHECK (direction IN ('inbound', 'outbound')),
  status VARCHAR(50) DEFAULT 'sent', -- 'sent', 'delivered', 'failed'
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== BOOKING TYPES TABLE =====
CREATE TABLE booking_types (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  duration_minutes INTEGER NOT NULL,
  location TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== BOOKINGS TABLE =====
CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
  booking_type_id INTEGER REFERENCES booking_types(id),
  scheduled_at TIMESTAMP NOT NULL,
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'confirmed', 'completed', 'no_show', 'cancelled'
  confirmation_sent BOOLEAN DEFAULT FALSE,
  reminder_sent BOOLEAN DEFAULT FALSE,
  created_by INTEGER REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== FORMS TABLE =====
CREATE TABLE forms (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50), -- 'intake', 'agreement', 'feedback'
  file_path TEXT, -- Path to uploaded PDF/document
  is_required BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== BOOKING FORMS (Link forms to booking types) =====
CREATE TABLE booking_forms (
  id SERIAL PRIMARY KEY,
  booking_type_id INTEGER REFERENCES booking_types(id) ON DELETE CASCADE,
  form_id INTEGER REFERENCES forms(id) ON DELETE CASCADE,
  send_timing VARCHAR(50) DEFAULT 'after_booking', -- 'after_booking', 'before_appointment'
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== FORM SUBMISSIONS TABLE =====
CREATE TABLE form_submissions (
  id SERIAL PRIMARY KEY,
  form_id INTEGER REFERENCES forms(id) ON DELETE CASCADE,
  booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
  contact_id INTEGER REFERENCES contacts(id),
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed', 'overdue'
  submitted_at TIMESTAMP,
  due_date TIMESTAMP,
  file_path TEXT, -- Path to completed form
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== INVENTORY TABLE =====
CREATE TABLE inventory (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  item_name VARCHAR(255) NOT NULL,
  quantity INTEGER DEFAULT 0,
  low_stock_threshold INTEGER DEFAULT 5,
  unit VARCHAR(50), -- 'units', 'boxes', 'liters'
  used_per_booking INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== INVENTORY ALERTS TABLE =====
CREATE TABLE inventory_alerts (
  id SERIAL PRIMARY KEY,
  inventory_id INTEGER REFERENCES inventory(id) ON DELETE CASCADE,
  alert_type VARCHAR(50), -- 'low_stock', 'critical'
  threshold_crossed INTEGER,
  notified_at TIMESTAMP,
  is_resolved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== AUTOMATION LOGS TABLE =====
CREATE TABLE automation_logs (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL, -- 'contact_created', 'booking_created', 'form_pending', etc.
  action_type VARCHAR(100) NOT NULL, -- 'send_email', 'send_sms', 'create_task'
  target_id INTEGER, -- ID of related entity
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed', 'failed'
  error_message TEXT,
  executed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ===== INDEXES FOR PERFORMANCE =====
CREATE INDEX idx_conversations_workspace ON conversations(workspace_id);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_bookings_workspace ON bookings(workspace_id);
CREATE INDEX idx_bookings_scheduled ON bookings(scheduled_at);
CREATE INDEX idx_contacts_workspace ON contacts(workspace_id);
CREATE INDEX idx_inventory_workspace ON inventory(workspace_id);

-- ===== SAMPLE DATA FOR DEMO =====

-- Insert demo workspace
INSERT INTO workspaces (business_name, address, timezone, contact_email, is_active, onboarding_step) VALUES
  ('Demo Wellness Clinic', '123 Health St, Wellness City', 'America/New_York', 'admin@democlinic.com', TRUE, 8);

-- Insert owner user
INSERT INTO users (workspace_id, email, name, role) VALUES
  (1, 'owner@democlinic.com', 'Dr. Sarah Admin', 'owner');

-- Insert staff user
INSERT INTO users (workspace_id, email, name, role) VALUES
  (1, 'staff@democlinic.com', 'John Staff', 'staff');

-- Set staff permissions
INSERT INTO staff_permissions (user_id, can_view_inbox, can_manage_bookings, can_view_forms, can_view_inventory, can_change_settings) VALUES
  (2, TRUE, TRUE, TRUE, FALSE, FALSE);

-- Insert integrations (simulated)
INSERT INTO integrations (workspace_id, type, provider, is_active) VALUES
  (1, 'email', 'SendGrid', TRUE),
  (1, 'sms', 'Twilio', TRUE);

-- Insert booking types
INSERT INTO booking_types (workspace_id, name, duration_minutes, location, description) VALUES
  (1, 'Initial Consultation', 60, 'Office Room 1', 'First-time patient assessment'),
  (1, 'Follow-up Visit', 30, 'Office Room 2', 'Follow-up appointment'),
  (1, 'Therapy Session', 45, 'Office Room 3', 'Individual therapy session');

-- Insert sample contacts
INSERT INTO contacts (workspace_id, name, email, phone, source, status) VALUES
  (1, 'Alice Johnson', 'alice@example.com', '555-0101', 'contact_form', 'contacted'),
  (1, 'Bob Smith', 'bob@example.com', '555-0102', 'booking_page', 'customer'),
  (1, 'Carol White', 'carol@example.com', '555-0103', 'manual', 'new');

-- Insert sample bookings
INSERT INTO bookings (workspace_id, contact_id, booking_type_id, scheduled_at, status, created_by) VALUES
  (1, 1, 1, NOW() + INTERVAL '2 days', 'confirmed', 1),
  (1, 2, 2, NOW() + INTERVAL '5 days', 'pending', 1),
  (1, 3, 3, NOW() + INTERVAL '1 week', 'pending', 2);

-- Insert inventory items
INSERT INTO inventory (workspace_id, item_name, quantity, low_stock_threshold, unit, used_per_booking) VALUES
  (1, 'Medical Gloves (Box)', 15, 5, 'boxes', 1),
  (1, 'Face Masks (Box)', 8, 10, 'boxes', 2),
  (1, 'Hand Sanitizer (500ml)', 3, 5, 'bottles', 0);

-- Insert forms
INSERT INTO forms (workspace_id, name, type, file_path, is_required) VALUES
  (1, 'Patient Intake Form', 'intake', '/forms/intake.pdf', TRUE),
  (1, 'Consent Form', 'agreement', '/forms/consent.pdf', TRUE),
  (1, 'Feedback Survey', 'feedback', '/forms/feedback.pdf', FALSE);

-- Success message
SELECT 'CareOps database initialized successfully!' as status,
       (SELECT COUNT(*) FROM workspaces) as workspaces,
       (SELECT COUNT(*) FROM users) as users,
       (SELECT COUNT(*) FROM contacts) as contacts,
       (SELECT COUNT(*) FROM bookings) as bookings,
       (SELECT COUNT(*) FROM inventory) as inventory_items;
