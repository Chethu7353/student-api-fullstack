import { useCallback, useEffect, useState } from 'react';
import { checkHealth, getAllStudents } from './api/studentService';
import { PortfolioHeader } from './components/PortfolioHeader';
import { ContactEnrollForm } from './components/ContactEnrollForm';
import { StudentDirectory } from './components/StudentDirectory';
import { AuthModal } from './components/AuthModal';
import './App.css';

export default function App() {
  const [apiHealthy, setApiHealthy] = useState(null);
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('-enrolledAt');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [auth, setAuth] = useState(() => {
    try {
      const saved = localStorage.getItem('student_api_auth');
      return saved ? JSON.parse(saved) : { token: null, refreshToken: null, user: null };
    } catch {
      return { token: null, refreshToken: null, user: null };
    }
  });

  const loadHealth = useCallback(async () => {
    try {
      const res = await checkHealth();
      setApiHealthy(res.status === 'ok');
    } catch {
      setApiHealthy(false);
    }
  }, []);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAllStudents({ page, limit: 6, search, sort });
      setStudents(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Unable to load students from API.');
    } finally {
      setLoading(false);
    }
  }, [page, search, sort]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleAuthSuccess = (nextAuth) => {
    setAuth(nextAuth);
    localStorage.setItem('student_api_auth', JSON.stringify(nextAuth));
  };

  const handleLogout = () => {
    const empty = { token: null, refreshToken: null, user: null };
    setAuth(empty);
    localStorage.removeItem('student_api_auth');
  };

  return (
    <div className="app-shell">
      <PortfolioHeader
        apiHealthy={apiHealthy}
        user={auth.user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="app-main">
        <section className="portfolio-hero">
          <p className="portfolio-hero-kicker">ISE DEPARTMENT · ACADEMIC PORTAL 2026</p>
          <h2>Student records &amp; enrollment directory.</h2>
          <p>
            Centralized RESTful student database backed by Express MVC, Mongoose validation,
            pagination, search, marks sorting, and JWT-protected updates.
          </p>
        </section>

        <div className="workspace-grid">
          <ContactEnrollForm
            onStudentCreated={() => {
              setPage(1);
              loadStudents();
            }}
          />

          <StudentDirectory
            students={students}
            total={total}
            page={page}
            totalPages={totalPages}
            search={search}
            sort={sort}
            loading={loading}
            error={error}
            token={auth.token}
            onSearchChange={(val) => {
              setPage(1);
              setSearch(val);
            }}
            onSortChange={(val) => {
              setPage(1);
              setSort(val);
            }}
            onPageChange={setPage}
            onRefresh={loadStudents}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        </div>
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <footer className="app-footer">
        <p>Powered by VAC Technologies</p>
      </footer>
    </div>
  );
}
