import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Sun, Moon, Mail, Globe, CheckCircle2, AlertCircle, LogIn, LogOut, User, Link2, Search, Github, Linkedin, ChevronDown, X } from 'lucide-react';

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
import { NotFoundPage } from './components/NotFoundPage.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { AuthPageSkeleton, SheetDetailSkeleton } from './components/LoadingSkeleton.jsx';
import { BRAND, SHORTCUT_KBD, SHORTCUT_LABEL, readStorageWithLegacy, writeStorage } from './utils/brand.js';

const SheetDetailPage = lazy(() =>
  import('./pages/SheetDetailPage.jsx').then((m) => ({ default: m.SheetDetailPage }))
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage.jsx').then((m) => ({ default: m.AuthPage }))
);
const LeetCodeSyncModal = lazy(() =>
  import('./components/LeetCodeSyncModal.jsx').then((m) => ({ default: m.LeetCodeSyncModal }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette.jsx').then((m) => ({ default: m.CommandPalette }))
);

const STORAGE_KEY = 'dsadeck-sheets-v2';
const LEGACY_STORAGE_KEY = 'algoflow-sheets-v2';
const LAST_SHEET_KEY = 'dsadeck-last-sheet-v1';
const LEGACY_LAST_SHEET_KEY = 'algoflow-last-sheet-v1';
const SAFEGUARD_PREFIX = 'dsadeck-safeguard-dismissed-';

const SHORT_TITLE_MAP = Object.fromEntries(
  INITIAL_SHEETS.map((s) => [s.slug, s.shortTitle])
);

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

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
    const raw = readStorageWithLegacy(STORAGE_KEY, LEGACY_STORAGE_KEY);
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

  const [user, setUser] = useState(() => getCachedUser());
  const [isLive, setIsLive] = useState(false);
  const [pendingSheetSlug, setPendingSheetSlug] = useState(null);
  const [lcModalOpen, setLcModalOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = React.useRef(null);
  const accountTriggerRef = React.useRef(null);
  const toastTimerRef = React.useRef(null);
  const [focusedProblemId, setFocusedProblemId] = useState(null);
  const [lastSheetSlug, setLastSheetSlug] = useState(() => {
    return readStorageWithLegacy(LAST_SHEET_KEY, LEGACY_LAST_SHEET_KEY) || null;
  });

  const [sheets, setSheets] = useState(loadInitialSheets);
  const [heatmapDays, setHeatmapDays] = useState(() => generateHeatmapData());
  const [streakDays, setStreakDays] = useState(24);
  const [showSafeguard, setShowSafeguard] = useState(() => {
    try {
      return localStorage.getItem(`${SAFEGUARD_PREFIX}${getTodayKey()}`) !== '1';
    } catch {
      return true;
    }
  });
  const [toast, setToast] = useState(null);
  const [navScrolled, setNavScrolled] = useState(false);
  const [pathname, setPathname] = useState(window.location.pathname || '/');

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writeStorage('dsadeck-theme', theme);
    try {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', theme === 'dark' ? '#090C12' : '#F5F7FA');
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

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onMouseDown = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setAccountMenuOpen(false);
        accountTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenuOpen]);

  const showToast = useCallback((msg, optionsOrVariant = 'success') => {
    const opts =
      typeof optionsOrVariant === 'string'
        ? { variant: optionsOrVariant }
        : optionsOrVariant || {};
    const resolvedVariant =
      opts.variant === 'error' ||
      /unable|could not|failed|error/i.test(String(msg || ''))
        ? 'error'
        : opts.variant || 'success';
    const onUndo = typeof opts.onUndo === 'function' ? opts.onUndo : null;
    const duration = onUndo ? 6000 : 3600;
    setToast({ message: msg, variant: resolvedVariant, onUndo });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.message === msg ? null : prev));
    }, duration);
  }, []);

  const navigate = useCallback((to) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setPathname(to);
    window.scrollTo(0, 0);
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
          shortTitle: SHORT_TITLE_MAP[s.slug] || s.title.replace(/ DSA Sheet| Bootcamp/gi, '').trim(),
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

  const syncLeetCodeIfStale = useCallback(
    (targetUser, isCancelled = () => false) => {
      if (!targetUser?.leetcodeUsername) return;
      const last = targetUser.leetcodeLastSyncedAt
        ? new Date(targetUser.leetcodeLastSyncedAt).getTime()
        : 0;
      if (Date.now() - last <= 15 * 60 * 1000) return;

      integrationsApi
        .syncLeetCode()
        .then(async (res) => {
          if (isCancelled()) return;
          setUser(res.data.user);
          saveCachedUser(res.data.user);
          if (res.data.sync?.newlyMarkedSolved > 0) {
            await loadLiveWorkspace();
            showToast(res.message);
          }
        })
        .catch(() => {
          if (!isCancelled()) {
            showToast('Background LeetCode sync failed — retry manually from the LeetCode dialog.');
          }
        });
    },
    [loadLiveWorkspace, showToast]
  );

  // Restore session via HttpOnly refresh cookie if user was previously signed in
  useEffect(() => {
    const token = getAccessToken();
    const cached = getCachedUser();
    if (!token && !cached) return;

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
          syncLeetCodeIfStale(currentUser, () => cancelled);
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
  }, [loadLiveWorkspace, syncLeetCodeIfStale]);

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
    syncLeetCodeIfStale(loggedInUser);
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
    if (!user) {
      setPendingSheetSlug(slug);
      navigate('/auth');
      return;
    }
    writeStorage(LAST_SHEET_KEY, slug);
    setLastSheetSlug(slug);
    navigate(`/sheets/${slug}`);
  };

  const handleJumpToProblem = (slug, problem) => {
    if (!user) {
      setPendingSheetSlug(slug);
      navigate('/auth');
      return;
    }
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

  const patchProblem = (sheetId, problemId, patch, solvedDelta = 0) => {
    setSheets((prev) =>
      prev.map((sheet) =>
        sheet.id !== sheetId
          ? sheet
          : {
              ...sheet,
              reportedSolved: Math.max(0, sheet.reportedSolved + solvedDelta),
              problems: sheet.problems.map((p) =>
                p.id === problemId ? { ...p, ...patch } : p
              ),
            }
      )
    );
  };

  const handleSetStatus = async (sheetId, problemId, nextStatus, completedTopic = false, meta = {}) => {
    const targetProblem = sheets
      .find((s) => s.id === sheetId)
      ?.problems.find((p) => p.id === problemId);
    if (!targetProblem) return;

    const prevStatus = targetProblem.status || (targetProblem.solved ? 'SOLVED' : 'UNSOLVED');
    const prevSolved = Boolean(targetProblem.solved);
    const nextSolved = nextStatus === 'SOLVED';
    const delta = (nextSolved ? 1 : 0) - (prevSolved ? 1 : 0);

    patchProblem(sheetId, problemId, { solved: nextSolved, status: nextStatus }, delta);

    const onUndo =
      typeof meta.onUndo === 'function'
        ? () => {
            meta.onUndo();
            handleSetStatus(sheetId, problemId, prevStatus, false, { silent: true });
          }
        : undefined;

    if (!meta.silent) {
      if (completedTopic) {
        showToast('Topic mastered — 100% completed.', onUndo ? { onUndo } : 'success');
      } else if (nextStatus === 'REVISIT') {
        showToast('Added to Revisit Queue.');
      } else if (prevStatus === 'REVISIT' && onUndo) {
        showToast(
          nextSolved ? 'Solved & removed from Revisit Queue.' : 'Removed from Revisit Queue.',
          { onUndo }
        );
      } else if (prevStatus === 'REVISIT') {
        showToast('Removed from Revisit Queue.');
      }
    }

    if (!isLive) return;
    try {
      await progressApi.update(problemId, { status: nextStatus });
      await refreshAnalytics();
    } catch (err) {
      patchProblem(sheetId, problemId, { solved: prevSolved, status: prevStatus }, -delta);
      showToast(err?.message || 'Could not update status. Change reverted.');
    }
  };

  const handleToggleSolved = (sheetId, problemId, completedTopic, meta) => {
    const targetProblem = sheets
      .find((s) => s.id === sheetId)
      ?.problems.find((p) => p.id === problemId);
    if (!targetProblem) return;
    return handleSetStatus(
      sheetId,
      problemId,
      targetProblem.solved ? 'UNSOLVED' : 'SOLVED',
      completedTopic,
      meta
    );
  };

  const handleSaveNote = async (sheetId, problemId, note) => {
    const prevNote =
      sheets.find((s) => s.id === sheetId)?.problems.find((p) => p.id === problemId)?.note || '';

    patchProblem(sheetId, problemId, { note });

    if (!isLive) {
      showToast('Solution note saved locally.');
      return;
    }
    try {
      await progressApi.update(problemId, { notes: note });
      showToast('Solution note saved.');
    } catch (err) {
      patchProblem(sheetId, problemId, { note: prevNote });
      showToast(err?.message || 'Could not save note. Please retry.');
    }
  };

  // Multi-page routing (sheets require an authenticated session)
  const isHome = pathname === '/' || pathname === '/index.html';
  const isAuth = pathname === '/auth' || pathname === '/login' || pathname === '/signup';
  const sheetMatch = pathname.match(/^\/sheets\/([^/]+)$/);
  const requestedSheetSlug = sheetMatch ? decodeURIComponent(sheetMatch[1]) : null;
  const matchedSheet = requestedSheetSlug
    ? sheets.find((s) => s.slug === requestedSheetSlug)
    : null;
  const isRestoringSession = Boolean(!user && getAccessToken());
  const redirectTargetSlug = pendingSheetSlug || (requestedSheetSlug && !user ? requestedSheetSlug : null);

  useEffect(() => {
    if (!requestedSheetSlug || user || getAccessToken()) return;
    setPendingSheetSlug(requestedSheetSlug);
    navigate('/auth');
  }, [requestedSheetSlug, user, navigate]);

  const pendingSheetTitle = redirectTargetSlug
    ? sheets.find((s) => s.slug === redirectTargetSlug)?.title || 'your selected sheet'
    : null;

  // Render dedicated full-page Auth Portal without marketing chrome
  if (isAuth || (requestedSheetSlug && !user && !isRestoringSession)) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<AuthPageSkeleton />}>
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
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      {showPreloader && isHome && <Preloader onDone={() => setShowPreloader(false)} />}

      <header className={`site-nav ${navScrolled ? 'scrolled' : ''}`}>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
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
              <div className="nav-sheet-switcher">
                <select
                  aria-label="Switch active sheet"
                  className="nav-sheet-select"
                  value={matchedSheet.slug}
                  onChange={(e) => handleOpenSheet(e.target.value)}
                >
                  {sheets.map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.shortTitle}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="nav-sheet-caret" aria-hidden="true" />
              </div>
            )}
            {isHydrating && !isLive && user && (
              <span className="preview-pill" role="status">
                Syncing account…
              </span>
            )}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="btn btn-secondary cmd-trigger-btn"
              onClick={() => setPaletteOpen(true)}
              aria-label={`Open command palette (${SHORTCUT_LABEL})`}
              title={`Quick search (${SHORTCUT_LABEL})`}
            >
              <Search size={14} />
              <span className="cmd-trigger-label">Search</span>
              <kbd className="cmd-kbd">{SHORTCUT_KBD}</kbd>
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
                <div className="account-menu-wrap" ref={accountMenuRef}>
                  <button
                    ref={accountTriggerRef}
                    type="button"
                    className="btn btn-secondary nav-user-btn"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    aria-label={`Account menu (${user.email})`}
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
                    <ChevronDown size={13} className="nav-user-chevron" aria-hidden="true" />
                  </button>

                  <div
                    className="account-menu"
                    role="menu"
                    data-open={accountMenuOpen ? 'true' : 'false'}
                    aria-hidden={!accountMenuOpen}
                    inert={!accountMenuOpen || undefined}
                  >
                    <div className="account-menu-email">{user.email}</div>
                    <button
                      type="button"
                      role="menuitem"
                      className="account-menu-item danger"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLogout();
                      }}
                    >
                      <LogOut size={14} />
                      Sign out
                    </button>
                  </div>
                </div>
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

      {user && !isLive && !isHydrating && (
        <div className="sync-retry-banner" role="alert">
          <div className="container sync-retry-inner">
            <span>Unable to sync with DSADeck servers. Showing cached or preview data.</span>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ height: 30, fontSize: 'var(--text-xs)' }}
              onClick={loadLiveWorkspace}
            >
              Retry sync
            </button>
          </div>
        </div>
      )}

      <div id="main-content">
      {isHome ? (
        <HomePage
          sheets={sheets}
          totalSolved={totalSolved}
          totalProblems={totalProblems}
          streakDays={streakDays}
          isLive={isLive}
          isHydrating={isHydrating}
          isAuthenticated={Boolean(user)}
          lastSheetSlug={lastSheetSlug}
          onOpenSheet={handleOpenSheet}
          onOpenSearch={() => setPaletteOpen(true)}
        />
      ) : matchedSheet && isRestoringSession ? (
        <SheetDetailSkeleton />
      ) : matchedSheet && user ? (
        <Suspense fallback={<SheetDetailSkeleton />}>
          <SheetDetailPage
            sheet={matchedSheet}
            sheets={sheets}
            onOpenSheet={handleOpenSheet}
            heatmapDays={heatmapDays}
            velocityData={VELOCITY_DATA}
            streakDays={streakDays}
            isLive={isLive}
            isHydrating={isHydrating}
            showSafeguard={showSafeguard}
            userName={user?.name}
            focusedProblemId={focusedProblemId}
            onClearFocusedProblem={() => setFocusedProblemId(null)}
            onDismissSafeguard={() => {
              setShowSafeguard(false);
              writeStorage(`${SAFEGUARD_PREFIX}${getTodayKey()}`, '1');
            }}
            onBackToSheets={() => navigate('/')}
            onToggleSolved={handleToggleSolved}
            onSetStatus={handleSetStatus}
            onSaveNote={handleSaveNote}
            onNotify={showToast}
          />
        </Suspense>
      ) : (
        <NotFoundPage path={pathname} onGoHome={() => navigate('/')} />
      )}
      </div>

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
                Connect
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <a
                  href={BRAND.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Globe size={14} />
                  {BRAND.domain}
                </a>
                <a
                  href={`mailto:${BRAND.email}`}
                  className="nav-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Mail size={14} />
                  {BRAND.email}
                </a>
                <a
                  href={BRAND.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Github size={14} />
                  github.com/Aryan-Patel-CSE
                </a>
                <a
                  href={BRAND.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Linkedin size={14} />
                  LinkedIn — Aryan Patel
                </a>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 DSADeck. Built by Aryan Patel.</span>
            <span>Structured algorithm mastery platform</span>
          </div>
        </div>
      </footer>

      <Suspense fallback={null}>
        {paletteOpen && (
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
        )}

        {lcModalOpen && user && (
          <LeetCodeSyncModal
            user={user}
            onClose={() => setLcModalOpen(false)}
            onUserUpdated={setUser}
            onSynced={handleLeetCodeSynced}
          />
        )}
      </Suspense>

      {toast && (
        <div
          role={toast.variant === 'error' ? 'alert' : 'status'}
          className={`toast-banner ${toast.variant === 'error' ? 'toast-error' : ''}`}
          onMouseEnter={() => {
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
          }}
          onMouseLeave={() => {
            toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
          }}
        >
          {toast.variant === 'error' ? (
            <AlertCircle size={16} style={{ color: 'var(--diff-hard)', flexShrink: 0 }} />
          ) : (
            <CheckCircle2 size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          )}
          <span>{typeof toast === 'string' ? toast : toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              className="btn btn-secondary toast-undo-btn"
              onClick={() => {
                if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
                const fn = toast.onUndo;
                setToast(null);
                fn();
              }}
            >
              Undo
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: 2, marginLeft: 4 }}
            aria-label="Dismiss notification"
            onClick={() => {
              if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
              setToast(null);
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </ErrorBoundary>
  );
}

export default App;
