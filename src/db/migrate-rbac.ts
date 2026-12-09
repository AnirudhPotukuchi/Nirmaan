import { createPool } from './index.ts';

async function migrateRbac() {
  const pool = createPool();
  const statements = [
    `ALTER TABLE users ALTER COLUMN role SET DEFAULT 'BENEFICIARY'`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'Active'`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS role_assigned_by text`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS role_assigned_at timestamp`,
    `UPDATE users SET role = 'REGISTRY' WHERE role = 'coordinator'`,
    `ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS registration_status text NOT NULL DEFAULT 'Approved'`,
    `ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS firebase_uid text`,
    `ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS email text`,
    `ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS govt_id_type text`,
    `ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS govt_id_number text`,
    `ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS govt_id_proof_name text`,
    `ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS govt_id_proof_mime text`,
    `ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS govt_id_proof_data text`,
    `DO $$ BEGIN
       IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beneficiaries_firebase_uid_unique') THEN
         ALTER TABLE beneficiaries ADD CONSTRAINT beneficiaries_firebase_uid_unique UNIQUE (firebase_uid);
       END IF;
     END $$`,
    `DO $$ BEGIN
       IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beneficiaries_email_unique') THEN
         ALTER TABLE beneficiaries ADD CONSTRAINT beneficiaries_email_unique UNIQUE (email);
       END IF;
     END $$`,
    `CREATE TABLE IF NOT EXISTS audit_logs (
       id serial PRIMARY KEY NOT NULL,
       actor_uid text NOT NULL,
       actor_email text NOT NULL,
       actor_role text NOT NULL,
       action text NOT NULL,
       target_type text NOT NULL,
       target_id text NOT NULL,
       details text,
       created_at timestamp DEFAULT now()
     )`,
    `CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs USING btree (created_at, id)`,
    `CREATE TABLE IF NOT EXISTS registry (
       id serial PRIMARY KEY NOT NULL,
       registry_code text NOT NULL,
       full_name text NOT NULL,
       email text NOT NULL,
       phone text,
       district text NOT NULL,
       state text NOT NULL,
       center_name text NOT NULL,
       designation text,
       status text DEFAULT 'Active' NOT NULL,
       firebase_uid text,
       created_by_uid text,
       created_at timestamp DEFAULT now(),
       updated_at timestamp DEFAULT now(),
       CONSTRAINT registry_registry_code_unique UNIQUE (registry_code),
       CONSTRAINT registry_email_unique UNIQUE (email),
       CONSTRAINT registry_firebase_uid_unique UNIQUE (firebase_uid)
     )`,
    `CREATE INDEX IF NOT EXISTS idx_registry_district ON registry USING btree (district)`,
  ];

  for (const sql of statements) {
    await pool.query(sql);
  }

  console.log('Non-destructive RBAC migration applied cleanly.');
}

migrateRbac()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('RBAC migration failed:', err);
    process.exit(1);
  });
