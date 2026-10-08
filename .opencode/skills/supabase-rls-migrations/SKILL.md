---
name: supabase-rls-migrations
description: How to design tables, migrations and Row Level Security policies for this Supabase project. Use for any database, storage or auth change.
---
## Rules
- One migration per change in `supabase/migrations/` with a timestamped, descriptive name.
- Enable RLS on every table. Default deny; add explicit policies per operation.
- Listings: public read when `status = 'active'`; insert/update/delete only by the owner (`auth.uid() = user_id`).
- Private data (phone, email, reports) never in public-readable tables or views.
- Prices as integer cents; timestamps as `timestamptz`; soft delete via `status`.
- Add indexes for filters used in search (category, area, price, created_at).
- Storage: per-user folder paths and policies; limit file size and MIME types.
- Never run destructive SQL against a remote project without explicit user approval.
