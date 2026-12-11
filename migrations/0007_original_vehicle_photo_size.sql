-- Match original-resolution direct vehicle uploads; keep all existing data.
alter table vehicle_image drop constraint if exists vehicle_image_size_chk;
alter table vehicle_image add constraint vehicle_image_size_chk check (byte_size > 0 and byte_size <= 20971520);
