-- School Result Management System
-- Milestone 5L: production database foundation
-- Run this only in the SCHOOL'S dedicated Supabase project.
-- Do not run it in the Verify Before You Trust project.

create extension if not exists "pgcrypto";

create table if not exists schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique,
  created_at timestamptz not null default now()
);

create table if not exists academic_sessions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete restrict,
  name text not null,
  is_active boolean not null default false,
  unique (school_id, name)
);

create table if not exists terms (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references academic_sessions(id) on delete restrict,
  name text not null,
  term_order smallint not null check (term_order between 1 and 3),
  is_open boolean not null default false,
  unique (session_id, term_order)
);

create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete restrict,
  name text not null,
  arm text,
  status text not null default 'active'
    check (status in ('active','inactive')),
  unique (school_id, name, arm)
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete restrict,
  admission_number text not null,
  first_name text not null,
  middle_name text,
  last_name text not null,
  status text not null default 'active'
    check (status in ('active','promoted','transferred','graduated','exited')),
  created_at timestamptz not null default now(),
  unique (school_id, admission_number)
);

create table if not exists student_class_assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  class_id uuid not null references classes(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  unique (student_id, session_id)
);

create table if not exists teachers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete restrict,
  staff_number text,
  full_name text not null,
  email text,
  status text not null default 'active'
    check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  unique (school_id, staff_number)
);

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete restrict,
  code text not null,
  name text not null,
  status text not null default 'active'
    check (status in ('active','inactive')),
  unique (school_id, code)
);

create table if not exists teacher_subject_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references teachers(id) on delete restrict,
  subject_id uuid not null references subjects(id) on delete restrict,
  class_id uuid not null references classes(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  term_id uuid not null references terms(id) on delete restrict,
  unique (teacher_id, subject_id, class_id, session_id, term_id)
);

create table if not exists class_teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references teachers(id) on delete restrict,
  class_id uuid not null references classes(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  term_id uuid not null references terms(id) on delete restrict,
  unique (class_id, session_id, term_id)
);

create table if not exists scores (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  subject_id uuid not null references subjects(id) on delete restrict,
  class_id uuid not null references classes(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  term_id uuid not null references terms(id) on delete restrict,
  ca1 numeric(5,2) not null default 0 check (ca1 >= 0),
  ca2 numeric(5,2) not null default 0 check (ca2 >= 0),
  exam numeric(5,2) not null default 0 check (exam >= 0),
  status text not null default 'draft'
    check (status in ('draft','submitted','under_review','approved','published','locked')),
  entered_by uuid,
  updated_at timestamptz not null default now(),
  unique (student_id, subject_id, session_id, term_id)
);

create table if not exists psychomotor_assessments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  class_id uuid not null references classes(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  term_id uuid not null references terms(id) on delete restrict,
  assessment jsonb not null default '{}'::jsonb,
  student_remark text,
  entered_by uuid,
  unique (student_id, session_id, term_id)
);

create table if not exists class_remarks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  class_id uuid not null references classes(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  term_id uuid not null references terms(id) on delete restrict,
  remark text,
  entered_by uuid,
  unique (student_id, session_id, term_id)
);

create table if not exists principal_remarks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  term_id uuid not null references terms(id) on delete restrict,
  remark text,
  approved_at timestamptz,
  approved_by uuid,
  unique (student_id, session_id, term_id)
);

create table if not exists results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  class_id uuid not null references classes(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  term_id uuid not null references terms(id) on delete restrict,
  overall_average numeric(6,2),
  position integer,
  status text not null default 'draft'
    check (status in ('draft','submitted','under_review','approved','published','locked')),
  published_at timestamptz,
  locked_at timestamptz,
  unique (student_id, session_id, term_id)
);

create table if not exists result_pins (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  session_id uuid not null references academic_sessions(id) on delete restrict,
  term_id uuid not null references terms(id) on delete restrict,
  pin_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (student_id, session_id, term_id)
);

create table if not exists user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid not null references schools(id) on delete restrict,
  role text not null check (
    role in ('super_admin','principal','class_teacher','subject_teacher')
  ),
  teacher_id uuid references teachers(id) on delete restrict,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists system_settings (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete restrict,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  unique (school_id, key)
);

create index if not exists idx_student_assignments_class
  on student_class_assignments(class_id, session_id);

create index if not exists idx_teacher_assignments_lookup
  on teacher_subject_assignments(teacher_id, subject_id, class_id, session_id, term_id);

create index if not exists idx_scores_lookup
  on scores(student_id, subject_id, session_id, term_id);

create index if not exists idx_results_lookup
  on results(student_id, session_id, term_id);

create index if not exists idx_audit_logs_school_time
  on audit_logs(school_id, created_at desc);

-- RLS is enabled here as the database security foundation.
-- Detailed policies will be added after the school's auth/account structure
-- is confirmed, so we do not accidentally grant broad access.
alter table schools enable row level security;
alter table academic_sessions enable row level security;
alter table terms enable row level security;
alter table classes enable row level security;
alter table students enable row level security;
alter table student_class_assignments enable row level security;
alter table teachers enable row level security;
alter table subjects enable row level security;
alter table teacher_subject_assignments enable row level security;
alter table class_teacher_assignments enable row level security;
alter table scores enable row level security;
alter table psychomotor_assessments enable row level security;
alter table class_remarks enable row level security;
alter table principal_remarks enable row level security;
alter table results enable row level security;
alter table result_pins enable row level security;
alter table user_profiles enable row level security;
alter table audit_logs enable row level security;
alter table system_settings enable row level security;
