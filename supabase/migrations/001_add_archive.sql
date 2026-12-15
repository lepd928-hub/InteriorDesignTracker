-- =====================================================================
-- Migration 001: Archive instead of delete
--
-- Run this ONCE in Supabase > SQL Editor if you already created the
-- database with an older schema.sql. (A fresh schema.sql already has it.)
-- Safe to run twice: "if not exists" skips columns that are already there.
-- =====================================================================

alter table room            add column if not exists "ArchivedDate" timestamp;
alter table roomfurnishings add column if not exists "ArchivedDate" timestamp;
alter table financialledger add column if not exists "ArchivedDate" timestamp;
