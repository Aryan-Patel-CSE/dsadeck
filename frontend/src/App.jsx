import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Sun, Moon, Mail, Globe, CheckCircle2, LogIn, LogOut, User, Link2, Search } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);
import { INITIAL_SHEETS, VELOCITY_DATA, generateHeatmapData } from './data/sheetsData.js';
import {
  analyticsApi,
  authApi,
  clearTokens,
  getAccessToken,
  getCachedUser,
  getRefreshToken,
  integrationsApi,
  progressApi,
  saveCachedUser,
  sheetsApi,
} from './utils/api.js';
import { DSADeckEmblem } from './components/ui/Icons.jsx';
import { Preloader } from './components/Preloader.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { SheetDetailPage } from './pages/SheetDetailPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { NotFoundPage } from './components/NotFoundPage.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { LeetCodeSyncModal } from './components/LeetCodeSyncModal.jsx';
import { CommandPalette } from './components/CommandPalette.jsx';

const STORAGE_KEY = 'algoflow-sheets-v2';
const LAST_SHEET_KEY = 'algoflow-last-sheet-v1';

function inferPlatformLabel(url = '') {
  if (url.toLowerCase().includes('geeksforgeeks') || url.toLowerCase().includes('gfg')) {
    return 'GFG';
  }
  return 'LeetCode';
}

function normalizeTopicsToProblems(topics = []) {
  const flat = [];
  topics.forEach((topicBucket) => {
    (topicBucket.questions || []).forEach((q) => {
      flat.push({
        id: q.id,
        topic: q.topic || topicBucket.topic,
        title: q.title,
        difficulty: q.difficulty || 'MEDIUM',
        platformUrl: q.platformUrl || 'https://leetcode.com',
        platformLabel: inferPlatformLabel(q.platformUrl),
        companyTags: Array.isArray(q.companyTags) ? q.companyTags : [],
        status: q.status || 'UNSOLVED',
        solved: q.status === 'SOLVED',
        note: q.notes || '',
      });
    });
  });
  return flat;
}

function loadInitialSheets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === INITIAL_SHEETS.length) return parsed;
    }
  } catch {
    // Fall back cleanly to seeded defaults
  }
  return INITIAL_SHEETS;
}

export function App() {
  const [showPreloader, setShowPreloader] = useState(true);
  const [isHydrating, setIsHydrating] = useState(false);
  const [theme, setTheme] = useState(() => {
    const current = document.documentElement.getAttribute('data-theme');
    return current === 'light' ? 'light' : 'dark';
  });

  const [user, setUser] = useState(() => {
    return getAccessToken() || getRefreshToken() ? getCachedUser() : null;
  });
  const [isLive, setIsLive] = useState(false);
  const [pendingSheetSlug, setPendingSheetSlug] = useState(null);
  const [lcModalOpen, setLcModalOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [focusedProblemId, setFocusedProblemId] = useState(null);
  const [lastSheetSlug, setLastSheetSlug] = useState(() => {
    try {
      return localStorage.getItem(LAST_SHEET_KEY) || null;
    } catch {
      return null;
    }
  });

  const [sheets, setSheets] = useState(loadInitialSheets);
  const [heatmapDays, setHeatmapDays] = useState(() => generateHeatmapData());
  const [streakDays, setStreakDays] = useState(24);
  const [showSafeguard, setShowSafeguard] = useState(true);
  const [toast, setToast] = useState(null);
  const [pathname, setPathname] = useState(window.location.pathname || '/');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('algoflow-theme', theme);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', theme === 'dark' ? '#0B0F0E' : '#F6F7F5');
      }
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    if (isLive) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sheets));
    } catch {
      // Ignore quota errors
    }
  }, [sheets, isLive]);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const navigate = useCallback((to) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setPathname(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshAnalytics = useCallback(async () => {
    try {
      const [heatmap, summary] = await Promise.all([
        analyticsApi.getHeatmap(),
        analyticsApi.getSummary(),
      ]);
      if (Array.isArray(heatmap) && heatmap.length > 0) {
        setHeatmapDays(heatmap.slice(-364));
      }
      if (summary && typeof summary.currentStreak === 'number') {
        setStreakDays(summary.currentStreak);
      }
    } catch {
      // Keep existing analytics values on transient failure
    }
  }, []);

  const loadLiveSheetDetail = useCallback(async (slug) => {
    const detail = await sheetsApi.getBySlug(slug);
    const problems = normalizeTopicsToProblems(detail.topics);
    setSheets((prev) =>
      prev.map((s) =>
        s.slug === slug
          ? {
              ...s,
              reportedSolved: detail.sheet.solvedCount,
              reportedTotal: detail.sheet.totalQuestions,
              problems,
            }
          : s
      )
    );
  }, []);

  const loadLiveWorkspace = useCallback(async () => {
    setIsHydrating(true);
    try {
      const [remoteSheets, heatmap, summary] = await Promise.all([
        sheetsApi.list(),
        analyticsApi.getHeatmap(),
        analyticsApi.getSummary(),
      ]);

      if (remoteSheets.length > 0) {
        const mapped = remoteSheets.map((s) => ({
          id: s.id,
          slug: s.slug,
          title: s.title,
          shortTitle: s.title.replace(/ DSA Sheet| Bootcamp/gi, '').trim(),
          author: 'DSADeck Curated',
          description: s.description,
          reportedSolved: s.solvedCount,
          reportedTotal: s.totalQuestions,
          problems: [],
        }));
        setSheets(mapped);
      }

      if (Array.isArray(heatmap) && heatmap.length > 0) {
        setHeatmapDays(heatmap.slice(-364));
      }
      if (summary && typeof summary.currentStreak === 'number') {
        setStreakDays(summary.currentStreak);
      }

      setIsLive(true);
      showToast('Account synced successfully.');
    } catch (err) {
      setIsLive(false);
      showToast(err?.message || 'Unable to sync right now — continuing in preview mode.');
    } finally {
      setIsHydrating(false);
    }
  }, [showToast]);

  const handleLeetCodeSynced = useCallback(
    async (syncResult) => {
      if (!syncResult || syncResult.newlyMarkedSolved <= 0) return;
      await loadLiveWorkspace();
      const match = pathname.match(/^\/sheets\/([^/]+)$/);
      if (match) {
        await loadLiveSheetDetail(decodeURIComponent(match[1])).catch(() => {});
      }
    },
    [loadLiveWorkspace, loadLiveSheetDetail, pathname]
  );

  // Restore session if access or refresh token exists
  useEffect(() => {
    const token = getAccessToken();
    const refreshToken = getRefreshToken();
    if (!token && !refreshToken) return;

    let cancelled = false;
    (async () => {
      try {
        const [currentUser] = await Promise.all([
          authApi.me(),
          loadLiveWorkspace(),
        ]);
        if (!cancelled) {
          setUser(currentUser);
          saveCachedUser(currentUser);
          if (currentUser?.leetcodeUsername) {
            const last = currentUser.leetcodeLastSyncedAt
              ? new Date(currentUser.leetcodeLastSyncedAt).getTime()
              : 0;
            if (Date.now() - last > 15 * 60 * 1000) {
              integrationsApi
                .syncLeetCode()
                .then(async (res) => {
                  if (!cancelled) {
                    setUser(res.data.user);
                    saveCachedUser(res.data.user);
                    if (res.data.sync?.newlyMarkedSolved > 0) {
                      await loadLiveWorkspace();
                      showToast(res.message);
                    }
                  }
                })
                .catch(() => {});
            }
          }
        }
      } catch (err) {
        // Only log out if the server explicitly rejected the credentials (401/403).
        // Never wipe tokens on transient network errors, 5xx, or backend restarts.
        if (err?.status === 401 || err?.status === 403) {
          clearTokens();
          if (!cancelled) {
            setUser(null);
            setIsLive(false);
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadLiveWorkspace, showToast]);

  // Load full sheet questions whenever navigating to /sheets/:slug while signed in
  useEffect(() => {
    const match = pathname.match(/^\/sheets\/([^/]+)$/);
    if (!match || !isLive) return;
    const slug = decodeURIComponent(match[1]);
    const sheet = sheets.find((s) => s.slug === slug);
    if (!sheet || sheet.problems.length > 0) return;

    setIsHydrating(true);
    loadLiveSheetDetail(slug)
      .catch((err) => showToast(err?.message || 'Unable to load sheet questions.'))
      .finally(() => setIsHydrating(false));
  }, [pathname, isLive, sheets, loadLiveSheetDetail, showToast]);

  const handleAuthenticated = async (loggedInUser) => {
    setUser(loggedInUser);
    const targetRoute = pendingSheetSlug
      ? `/sheets/${pendingSheetSlug}`
      : '/';
    setPendingSheetSlug(null);
    // Navigate immediately instead of blocking sign-in button on workspace fetch
    navigate(targetRoute);

    // Sync workspace and (if stale) LeetCode in parallel in the background
    loadLiveWorkspace();
    if (loggedInUser?.leetcodeUsername) {
      const last = loggedInUser.leetcodeLastSyncedAt
        ? new Date(loggedInUser.leetcodeLastSyncedAt).getTime()
        : 0;
      if (Date.now() - last > 15 * 60 * 1000) {
        integrationsApi
          .syncLeetCode()
          .then(async (res) => {
            setUser(res.data.user);
            if (res.data.sync?.newlyMarkedSolved > 0) {
              await loadLiveWorkspace();
              showToast(res.message);
            }
          })
          .catch(() => {
            // Silent background sync failure
          });
      }
    }
  };

  const handleLogout = async () => {
    await authApi.logout();
    setUser(null);
    setIsLive(false);
    setPendingSheetSlug(null);
    setSheets(loadInitialSheets());
    setHeatmapDays(generateHeatmapData());
    setStreakDays(24);
    showToast('Signed out.');
    navigate('/');
  };

  const handleOpenSheet = (slug) => {
    try {
      localStorage.setItem(LAST_SHEET_KEY, slug);
    } catch {
      // Ignore storage errors
    }
    setLastSheetSlug(slug);
    if (!user) {
      setPendingSheetSlug(slug);
      navigate('/auth');
      return;
    }
    navigate(`/sheets/${slug}`);
  };

  const handleJumpToProblem = (slug, problem) => {
    setFocusedProblemId(problem.id);
    handleOpenSheet(slug);
  };

  const totalSolved = useMemo(
    () => sheets.reduce((sum, s) => sum + s.reportedSolved, 0),
    [sheets]
  );
  const totalProblems = useMemo(
    () => sheets.reduce((sum, s) => sum + s.reportedTotal, 0),
    [sheets]
  );

  const handleToggleSolved = async (sheetId, problemId, completedTopic) => {
    const targetSheet = sheets.find((s) => s.id === sheetId);
    const targetProblem = targetSheet?.problems.find((p) => p.id === problemId);
    if (!targetProblem) return;

    const nextSolved = !targetProblem.solved;
    const delta = nextSolved ? 1 : -1;

    setSheets((prev) =>
      prev.map((sheet) => {
        if (sheet.id !== sheetId) return sheet;
        return {
          ...sheet,
          reportedSolved: Math.max(0, sheet.reportedSolved + delta),
          problems: sheet.problems.map((p) =>
            p.id === problemId
              ? { ...p, solved: nextSolved, status: nextSolved ? 'SOLVED' : 'UNSOLVED' }
              : p
          ),
        };
      })
    );

    if (completedTopic) {
      showToast('Topic mastered — 100% completed.');
    }

    if (isLive) {
      try {
        await progressApi.update(problemId, {
          status: nextSolved ? 'SOLVED' : 'UNSOLVED',
        });
        await refreshAnalytics();
      } catch (err) {
        setSheets((prev) =>
          prev.map((sheet) => {
            if (sheet.id !== sheetId) return sheet;
            return {
              ...sheet,
              reportedSolved: Math.max(0, sheet.reportedSolved - delta),
              problems: sheet.problems.map((p) =>
                p.id === problemId ? { ...p, solved: !nextSolved } : p
              ),
            };
          })
        );
        showToast(err?.message || 'Could not save progress. Change reverted.');
      }
    }
  };

  const handleSetStatus = async (sheetId, problemId, nextStatus) => {
    const targetSheet = sheets.find((s) => s.id === sheetId);
    const targetProblem = targetSheet?.problems.find((p) => p.id === problemId);
    if (!targetProblem) return;

    const prevStatus = targetProblem.status || (targetProblem.solved ? 'SOLVED' : 'UNSOLVED');
    const prevSolved = Boolean(targetProblem.solved);
    const nextSolved = nextStatus === 'SOLVED';
    const delta = (nextSolved ? 1 : 0) - (prevSolved ? 1 : 0);

    setSheets((prev) =>
      prev.map((sheet) => {
        if (sheet.id !== sheetId) return sheet;
        return {
          ...sheet,
          reportedSolved: Math.max(0, sheet.reportedSolved + delta),
          problems: sheet.problems.map((p) =>
            p.id === problemId ? { ...p, solved: nextSolved, status: nextStatus } : p
          ),
        };
      })
    );

    if (nextStatus === 'REVISIT') {
      showToast('Added to Revisit Queue.');
    }

    if (isLive) {
      try {
        await progressApi.update(problemId, { status: nextStatus });
        await refreshAnalytics();
      } catch (err) {
        setSheets((prev) =>
          prev.map((sheet) => {
            if (sheet.id !== sheetId) return sheet;
            return {
              ...sheet,
              reportedSolved: Math.max(0, sheet.reportedSolved - delta),
              problems: sheet.problems.map((p) =>
                p.id === problemId ? { ...p, solved: prevSolved, status: prevStatus } : p
              ),
            };
          })
        );
        showToast(err?.message || 'Could not update status. Change reverted.');
      }
    }
  };

  const handleSaveNote = async (sheetId, problemId, note) => {
    const targetSheet = sheets.find((s) => s.id === sheetId);
    const prevNote = targetSheet?.problems.find((p) => p.id === problemId)?.note || '';

    setSheets((prev) =>
      prev.map((sheet) => {
        if (sheet.id !== sheetId) return sheet;
        return {
          ...sheet,
          problems: sheet.problems.map((p) =>
            p.id === problemId ? { ...p, note } : p
          ),
        };
      })
    );

    if (isLive) {
      try {
        await progressApi.update(problemId, { notes: note });
        showToast('Solution note saved.');
      } catch (err) {
        setSheets((prev) =>
          prev.map((sheet) => {
            if (sheet.id !== sheetId) return sheet;
            return {
              ...sheet,
              problems: sheet.problems.map((p) =>
                p.id === problemId ? { ...p, note: prevNote } : p
              ),
            };
          })
        );
        showToast(err?.message || 'Could not save note. Please retry.');
      }
    } else {
      showToast('Solution note saved locally.');
    }
  };

  // Protect /sheets/:slug routes: redirect unauthenticated visitors to /auth
  useEffect(() => {
    const match = pathname.match(/^\/sheets\/([^/]+)$/);
    if (!match) return;
    if (!user && !getAccessToken()) {
      setPendingSheetSlug(decodeURIComponent(match[1]));
      navigate('/auth');
    }
  }, [pathname, user, navigate]);

  // Multi-page routing
  const isHome = pathname === '/' || pathname === '/index.html';
  const isAuth = pathname === '/auth' || pathname === '/login' || pathname === '/signup';
  const sheetMatch = pathname.match(/^\/sheets\/([^/]+)$/);
  const matchedSheet =
    sheetMatch && user
      ? sheets.find((s) => s.slug === decodeURIComponent(sheetMatch[1]))
      : null;

  const pendingSheetTitle = pendingSheetSlug
    ? sheets.find((s) => s.slug === pendingSheetSlug)?.title || 'your selected sheet'
    : null;

  // Render dedicated full-page Auth Portal without marketing chrome
  if (isAuth) {
    return (
      <ErrorBoundary>
        <AuthPage
          initialMode={pathname === '/signup' ? 'register' : 'login'}
          redirectNotice={
            pendingSheetTitle
              ? `Sign in or create an account to open ${pendingSheetTitle}.`
              : null
          }
          onAuthenticated={handleAuthenticated}
          onBack={() => {
            setPendingSheetSlug(null);
            navigate('/');
          }}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      {showPreloader && isHome && <Preloader onDone={() => setShowPreloader(false)} />}

      <header className="site-nav">
        <div className="container site-nav-inner">
          <a
            href="/"
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
          >
            <DSADeckEmblem size={28} />
            <span>DSADeck</span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-link ${isHome ? 'active' : ''}`}
              onClick={() => navigate('/')}
            >
              Sheets
            </button>
            {matchedSheet && (
              <span className="nav-link active" style={{ color: 'var(--accent)' }}>
                {matchedSheet.shortTitle}
              </span>
            )}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="btn btn-secondary cmd-trigger-btn"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette (Ctrl+K)"
              title="Quick search (Ctrl+K)"
            >
              <Search size={14} />
              <span className="cmd-trigger-label">Search</span>
              <kbd className="cmd-kbd">Ctrl K</kbd>
            </button>

            <button
              type="button"
              className="btn btn-icon"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {user ? (
              <>
                <button
                  type="button"
                  className={`btn btn-secondary lc-nav-pill ${user.leetcodeUsername ? 'connected' : ''}`}
                  onClick={() => setLcModalOpen(true)}
                  aria-label={
                    user.leetcodeUsername
                      ? `Connected to LeetCode @${user.leetcodeUsername}`
                      : 'Connect your LeetCode ID to auto-sync solved problems'
                  }
                  title={
                    user.leetcodeUsername
                      ? `Connected to LeetCode @${user.leetcodeUsername}`
                      : 'Connect your LeetCode ID to auto-sync solved problems'
                  }
                >
                  <span className="lc-nav-dot" aria-hidden="true" />
                  <Link2 size={14} />
                  <span className="lc-nav-label">
                    {user.leetcodeUsername ? `@${user.leetcodeUsername}` : 'LeetCode'}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary nav-user-btn"
                  onClick={handleLogout}
                  aria-label={`Sign out (${user.email})`}
                  title={`Signed in as ${user.email}`}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt=""
                      className="nav-user-avatar"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <User size={15} />
                  )}
                  <span className="nav-user-name">{user.name.split(' ')[0]}</span>
                  <LogOut size={14} style={{ color: 'var(--text-tertiary)' }} />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary nav-signin-btn"
                onClick={() => navigate('/auth')}
              >
                <LogIn size={15} />
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {isHome ? (
        <HomePage
          sheets={sheets}
          totalSolved={totalSolved}
          totalProblems={totalProblems}
          streakDays={streakDays}
          isLive={isLive}
          isAuthenticated={Boolean(user)}
          lastSheetSlug={lastSheetSlug}
          onOpenSheet={handleOpenSheet}
        />
      ) : matchedSheet ? (
        <SheetDetailPage
          sheet={matchedSheet}
          heatmapDays={heatmapDays}
          velocityData={VELOCITY_DATA}
          streakDays={streakDays}
          isLive={isLive}
          isHydrating={isHydrating}
          showSafeguard={showSafeguard}
          userName={user?.name}
          focusedProblemId={focusedProblemId}
          onClearFocusedProblem={() => setFocusedProblemId(null)}
          onDismissSafeguard={() => setShowSafeguard(false)}
          onBackToSheets={() => navigate('/')}
          onToggleSolved={handleToggleSolved}
          onSetStatus={handleSetStatus}
          onSaveNote={handleSaveNote}
        />
      ) : (
        <NotFoundPage path={pathname} onGoHome={() => navigate('/')} />
      )}

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="brand-link" style={{ marginBottom: 'var(--space-3)' }}>
                <DSADeckEmblem size={24} />
                <span>DSADeck</span>
              </div>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', maxWidth: '40ch' }}>
                A focused DSA mastery tracker built so you can pick one sheet,
                follow every topic, and measure real daily progress.
              </p>
            </div>

            <div>
              <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: 700, marginBottom: 'var(--space-3)' }}>
                Curated Sheets
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {sheets.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="nav-link"
                    style={{ textAlign: 'left' }}
                    onClick={() => handleOpenSheet(s.slug)}
                  >
                    {s.shortTitle}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: 700, marginBottom: 'var(--space-3)' }}>
                Contact
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <a href="https://dsadeck.dev" className="nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Globe size={14} />
                  dsadeck.dev
                </a>
                <a href="mailto:hello@dsadeck.dev" className="nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Mail size={14} />
                  hello@dsadeck.dev
                </a>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 DSADeck (dsadeck.dev). All rights reserved.</span>
            <span>Structured algorithm mastery platform</span>
          </div>
        </div>
      </footer>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        sheets={sheets}
        theme={theme}
        user={user}
        onNavigate={navigate}
        onOpenSheet={handleOpenSheet}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenLeetCode={() => setLcModalOpen(true)}
        onJumpToProblem={handleJumpToProblem}
      />

      {lcModalOpen && user && (
        <LeetCodeSyncModal
          user={user}
          onClose={() => setLcModalOpen(false)}
          onUserUpdated={setUser}
          onSynced={handleLeetCodeSynced}
        />
      )}

      {toast && (
        <div role="status" className="toast-banner">
          <CheckCircle2 size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span>{toast}</span>
        </div>
      )}
    </ErrorBoundary>
  );
}

export default App;
