-- Add optional manufacturer and model columns to vehicle.
-- Backward-compatible: existing rows remain valid with NULL values.

alter table vehicle
  add column if not exists manufacturer text,
  add column if not exists model text;

alter table vehicle
  drop constraint if exists vehicle_manufacturer_chk,
  add constraint vehicle_manufacturer_chk check (manufacturer is null or char_length(manufacturer) between 1 and 80);

alter table vehicle
  drop constraint if exists vehicle_model_chk,
  add constraint vehicle_model_chk check (model is null or char_length(model) between 1 and 80);
