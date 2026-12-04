import React, {
  useState,
  useCallback,
  Suspense,
  lazy,
} from 'react';

import {
  LayoutDashboard,
  FolderKanban,
  ClipboardList,
  Layers,
  PlayCircle,
  BarChart3,
  Users,
  LogOut,
  Sun,
  Moon,
  AlertCircle,
} from 'lucide-react';

import { useAuth, useTheme, useProject } from './context';
import { api } from './api';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Cases = lazy(() => import('./pages/Cases'));
const Workspace = lazy(() => import('./pages/Workspace'));

export default function App() {
  const { user, token, login, logout, can } = useAuth();
  const { dark, toggle } = useTheme();

  const {
    currentProject: project,
    setCurrentProject: setProject,
  } = useProject();

  const [page, setPage] = useState('Dashboard');
  const [projects, setProjects] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    if (token) {
      api('/projects')
        .then(setProjects)
        .catch(() => {});
    }
  }, [token]);

  const refresh = useCallback(
    () => api('/projects').then(setProjects),
    []
  );

  const signIn = async (e) => {
    e.preventDefault();
    setBusy(true);

    try {
      login(
        await api('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: e.target.email.value,
            password: e.target.password.value,
          }),
        })
      );

      setErr('');
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <div className="brandmark">TF</div>
          <h1>TestFlow</h1>
          <p>Quality management workspace</p>

          <form onSubmit={signIn}>
            <label>Email address</label>
            <input
              name="email"
              type="email"
              defaultValue="admin@demo.test"
              required
            />

            <label>Password</label>
            <input
              name="password"
              type="password"
              defaultValue="DemoPass123!"
              required
            />

            <button className="primary full" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {err && <p className="error">{err}</p>}

          <small>Demo accounts · DemoPass123!</small>
        </div>
      </div>
    );
  }

  const nav = [
    ['Dashboard', LayoutDashboard],
    ['Projects', FolderKanban],
    ['Test Cases', ClipboardList],
    ['Test Suites', Layers],
    ['Executions', PlayCircle],
    ['Defects', AlertCircle],
    ['Audit Trail', ClipboardList],
    ['Reports', BarChart3],
    ...(can('admin') ? [['Users', Users]] : []),
  ];

  return (
    <div className={dark ? 'app dark' : 'app'}>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand">
            <span className="brandmark">TF</span>
            <span>TestFlow</span>
          </div>

          <div className="project-select">
            <small>ACTIVE PROJECT</small>

            <select
              value={project}
              onChange={(e) => setProject(e.target.value)}
            >
              <option value="">All projects</option>

              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav className="sidebar-nav">
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              className={page === label ? 'active' : ''}
              onClick={() => setPage(label)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-chip">
            <div className="avatar">{user.name?.[0]}</div>

            <div>
              <b>{user.name}</b>
              <small>{user.role}</small>
            </div>
          </div>

          <button onClick={toggle}>
            <Sun size={17} />
            /
            <Moon size={17} />
            Theme
          </button>

          <button onClick={logout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <span className="crumb">Workspace / </span>
            <b>{page}</b>
          </div>

          <div className="header-right">
            <span className="role-pill">{user.role}</span>
            <div className="avatar">{user.name?.[0]}</div>
          </div>
        </header>

        <section className="content">
          <Suspense
            fallback={
              <div className="loading">
                Loading workspace…
              </div>
            }
          >
            {page === 'Dashboard' || page === 'Reports' ? (
              <Dashboard project={project} />
            ) : page === 'Test Cases' ? (
              <Cases project={project} user={user} />
            ) : (
              <Workspace
                page={page}
                project={project}
                user={user}
                projects={projects}
                onProjectsChanged={refresh}
              />
            )}
          </Suspense>
        </section>
      </main>
    </div>
  );
}