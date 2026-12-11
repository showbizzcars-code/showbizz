-- Add enquiry category discrimination, structured metadata, and owner photo attachments.
-- Append-only and backward-compatible: existing booking enquiries default to category 'booking'.

alter table enquiry
  add column if not exists category text not null default 'booking',
  add column if not exists metadata jsonb not null default '{}'::jsonb;

alter table enquiry
  drop constraint if exists enquiry_category_chk,
  add constraint enquiry_category_chk check (
    category in (
      'booking',
      'host_car',
      'car_business_partnership',
      'creative_collaboration'
    )
  );

create index if not exists enquiry_category_queue_idx
  on enquiry (category, status, created_at desc);

create table if not exists enquiry_photo (
  id text primary key,
  enquiry_id text not null references enquiry (id) on delete cascade,
  storage_key text not null,
  file_name text not null default '',
  content_type text not null,
  byte_size integer not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint enquiry_photo_key_chk check (char_length(storage_key) between 1 and 300),
  constraint enquiry_photo_file_name_chk check (char_length(file_name) <= 180),
  constraint enquiry_photo_type_chk check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
  constraint enquiry_photo_size_chk check (byte_size > 0 and byte_size <= 5000000)
);

create index if not exists enquiry_photo_order_idx
  on enquiry_photo (enquiry_id, sort_order, created_at);
