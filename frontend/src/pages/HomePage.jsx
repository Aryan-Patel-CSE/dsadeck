import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Flame, CheckCircle2, PlayCircle } from 'lucide-react';
import { HeroSection } from '../components/HeroSection.jsx';
import { HomePageSkeleton } from '../components/LoadingSkeleton.jsx';

gsap.registerPlugin(ScrollTrigger);

const SHEET_TAGS = {
  'blind-75': 'Sprint · 4 wks',
  'neetcode-150': 'Core · 8 wks',
  'striver-180': 'Interview · 6 wks',
  'striver-sheet': 'Deep Track',
  'kunal-kushwaha-java-dsa': 'Java Foundation',
  'apna-college-375': 'Comprehensive',
};

export const HomePage = ({
  sheets,
  totalSolved,
  totalProblems,
  streakDays,
  isLive,
  isHydrating = false,
  isAuthenticated,
  lastSheetSlug,
  onOpenSheet,
  onOpenSearch,
}) => {
  const gridRef = useRef(null);
  const sectionRef = useRef(null);
  const lastSheet = lastSheetSlug ? sheets.find((s) => s.slug === lastSheetSlug) : null;

  const handleCardMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.section-header', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 86%',
          once: true,
        },
      });

      if (gridRef.current) {
        gsap.from(gridRef.current.querySelectorAll('.sheet-card'), {
          y: 24,
          opacity: 0,
          duration: 0.6,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: gridRef.current,
            start: 'top 84%',
            once: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [sheets]);

  const scrollToSheets = () => {
    document.getElementById('choose-sheet')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main>
      <HeroSection
        sheetCount={sheets.length}
        totalSolved={totalSolved}
        totalProblems={totalProblems}
        streakDays={streakDays}
        isLive={isLive}
        onJumpToWorkspace={scrollToSheets}
        onOpenSearch={onOpenSearch}
      />

      <section className="section" id="choose-sheet" ref={sectionRef} style={{ borderBottom: 'none' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Choose one sheet to master</h2>
              <p className="section-subtitle">
                Every learner focuses best on one curated roadmap at a time. Select your track to open its dedicated workspace.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)' }}>
              {isAuthenticated && lastSheet && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenSheet(lastSheet.slug)}
                >
                  <PlayCircle size={15} />
                  Resume {lastSheet.shortTitle}
                </button>
              )}
              {!isLive && (
                <span className="preview-pill">Preview data</span>
              )}
              <span className="streak-chip">
                <Flame size={14} strokeWidth={2} />
                {streakDays}-Day {isLive ? 'Streak' : 'Sample Streak'}
              </span>
            </div>
          </div>

          {isHydrating && !isLive ? (
            <HomePageSkeleton />
          ) : (
          <div ref={gridRef} className="sheet-groups content-reveal">
            {[
              {
                title: 'Interview Sprints',
                subtitle: 'Focused high-yield sets for upcoming coding rounds',
                slugs: ['blind-75', 'neetcode-150', 'striver-180'],
              },
              {
                title: 'Full Foundations',
                subtitle: 'Comprehensive end-to-end DSA tracks',
                slugs: ['striver-sheet', 'kunal-kushwaha-java-dsa', 'apna-college-375'],
              },
            ].map((group) => {
              const groupSheets = sheets.filter((s) => group.slugs.includes(s.slug));
              if (groupSheets.length === 0) return null;
              return (
                <div key={group.title} className="sheet-group-block">
                  <div className="sheet-group-header">
                    <h3 className="sheet-group-title">{group.title}</h3>
                    <span className="sheet-group-sub">{group.subtitle}</span>
                  </div>
                  <div className="sheet-grid">
                    {groupSheets.map((sheet) => {
                      const pct = Math.round(
                        (sheet.reportedSolved / Math.max(1, sheet.reportedTotal)) * 100
                      );

                      return (
                        <button
                          key={sheet.id}
                          type="button"
                          className={`sheet-card sheet-card-spotlight ${sheet.slug === lastSheetSlug ? 'sheet-card-active' : ''}`}
                          onMouseMove={handleCardMouseMove}
                          onClick={() => onOpenSheet(sheet.slug)}
                        >
                          <div>
                            <div className="sheet-card-top">
                              <span className="badge badge-accent mono">{pct}% complete</span>
                              <span className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                                {SHEET_TAGS[sheet.slug] || `${sheet.reportedTotal} problems`}
                              </span>
                            </div>

                            <h3 className="sheet-card-title" style={{ marginTop: 'var(--space-4)' }}>
                              {sheet.title}
                            </h3>
                            <p className="sheet-card-desc">{sheet.description}</p>
                          </div>

                          <div>
                            <div className="progress-track" aria-label={`${pct}% completed`}>
                              <div
                                className="progress-fill"
                                data-pct={pct}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="sheet-card-footer">
                              <span>
                                {sheet.reportedSolved} / {sheet.reportedTotal} solved
                              </span>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  color: 'var(--accent)',
                                  fontWeight: 600,
                                }}
                              >
                                {isAuthenticated ? 'Open track' : 'Sign in to open'}
                                <ArrowRight size={13} />
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          )}

          <div
            style={{
              marginTop: 'var(--space-8)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-5)',
              color: 'var(--text-tertiary)',
              fontSize: 'var(--text-xs)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={14} style={{ color: 'var(--accent)' }} />
              {sheets.length} curated interview sheets available
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={14} style={{ color: 'var(--accent)' }} />
              {isLive ? 'Progress synced to your account' : 'Sign in required to open sheets and save progress'}
            </span>
          </div>
        </div>
      </section>
    </main>
  );
};
