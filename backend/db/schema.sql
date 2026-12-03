CREATE TABLE IF NOT EXISTS users (
 id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
 role TEXT NOT NULL DEFAULT 'tester' CHECK(role IN ('admin','test-lead','tester','read-only')), active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS projects (
 id SERIAL PRIMARY KEY, name TEXT NOT NULL, description TEXT DEFAULT '', version TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active','Archived','On Hold')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS project_members (project_id INT REFERENCES projects(id) ON DELETE CASCADE, user_id INT REFERENCES users(id) ON DELETE CASCADE, project_role TEXT DEFAULT 'member', assigned_at TIMESTAMPTZ DEFAULT now(), PRIMARY KEY(project_id,user_id));
CREATE TABLE IF NOT EXISTS test_cases (
 id SERIAL PRIMARY KEY, project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, title TEXT NOT NULL, description TEXT DEFAULT '',
 priority TEXT NOT NULL DEFAULT 'Medium' CHECK(priority IN ('Low','Medium','High','Critical')),
 type TEXT NOT NULL DEFAULT 'Functional' CHECK(type IN ('Functional','Integration','Regression','Smoke','UI','API')),
 preconditions TEXT DEFAULT '', postconditions TEXT DEFAULT '', tags TEXT[] NOT NULL DEFAULT '{}', assigned_to INT REFERENCES users(id) ON DELETE SET NULL,
 created_by INT REFERENCES users(id) ON DELETE SET NULL, version INT NOT NULL DEFAULT 1, created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS test_steps (id SERIAL PRIMARY KEY, test_case_id INT NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE, step_no INT NOT NULL, action TEXT NOT NULL, expected TEXT DEFAULT '', UNIQUE(test_case_id,step_no));
CREATE TABLE IF NOT EXISTS test_suites (id SERIAL PRIMARY KEY, project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, name TEXT NOT NULL, description TEXT DEFAULT '', created_by INT REFERENCES users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ DEFAULT now(), UNIQUE(project_id,name));
CREATE TABLE IF NOT EXISTS suite_cases (suite_id INT REFERENCES test_suites(id) ON DELETE CASCADE, test_case_id INT REFERENCES test_cases(id) ON DELETE CASCADE, PRIMARY KEY(suite_id,test_case_id));
CREATE TABLE IF NOT EXISTS executions (
 id SERIAL PRIMARY KEY, test_case_id INT NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE, project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 suite_id INT REFERENCES test_suites(id) ON DELETE SET NULL, executed_by INT REFERENCES users(id) ON DELETE SET NULL,
 status TEXT NOT NULL CHECK(status IN ('Pass','Fail','Blocked','Skipped')), comment TEXT DEFAULT '', defect TEXT DEFAULT '', duration_seconds INT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS execution_attachments (id SERIAL PRIMARY KEY, execution_id INT NOT NULL REFERENCES executions(id) ON DELETE CASCADE, file_name TEXT NOT NULL, file_url TEXT NOT NULL, mime_type TEXT, uploaded_by INT REFERENCES users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS defects (id SERIAL PRIMARY KEY, execution_id INT REFERENCES executions(id) ON DELETE SET NULL, project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, title TEXT NOT NULL, description TEXT DEFAULT '', severity TEXT DEFAULT 'Medium', status TEXT DEFAULT 'Open', external_url TEXT, created_by INT REFERENCES users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS audit_logs (id BIGSERIAL PRIMARY KEY, actor_id INT REFERENCES users(id) ON DELETE SET NULL, project_id INT REFERENCES projects(id) ON DELETE CASCADE, entity_type TEXT NOT NULL, entity_id INT, action TEXT NOT NULL, details JSONB DEFAULT '{}', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS test_case_versions (id SERIAL PRIMARY KEY, test_case_id INT NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE, version INT NOT NULL, snapshot JSONB NOT NULL, changed_by INT REFERENCES users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ DEFAULT now(), UNIQUE(test_case_id,version));
CREATE INDEX IF NOT EXISTS idx_cases_project_updated ON test_cases(project_id,updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_cases_priority ON test_cases(priority);
CREATE INDEX IF NOT EXISTS idx_cases_assignee ON test_cases(assigned_to);
CREATE INDEX IF NOT EXISTS idx_cases_tags ON test_cases USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_execution_project_date ON executions(project_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_execution_status ON executions(status);
CREATE INDEX IF NOT EXISTS idx_audit_project_date ON audit_logs(project_id,created_at DESC);
