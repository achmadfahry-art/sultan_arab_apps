-- Migrasi 011: Mencegah duplikasi periode payroll (cut-off start_date & end_date unik)
DO $$
BEGIN
  ALTER TABLE payroll_periods
    ADD CONSTRAINT uq_payroll_periods_date_range UNIQUE (start_date, end_date);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
