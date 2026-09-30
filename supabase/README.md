# Supabase database foundation

This schema is for the dedicated school result-management Supabase project.

**Do not run it in the Verify Before You Trust project.**

The next backend stage will:
1. Create the school's Supabase project.
2. Run this schema.
3. Add carefully scoped RLS policies.
4. Connect staff authentication.
5. Seed demo data.
6. Replace demo UI actions with real database operations.

RLS is enabled in the schema before application policies are added, to avoid accidentally exposing school data.
