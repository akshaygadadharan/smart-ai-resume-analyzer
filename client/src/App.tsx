import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  BrainCircuit,
  Briefcase,
  Compass,
  EyeOff,
  FileCheck2,
  History,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Upload,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type {
  CareerTrack,
  FullAnalysisReport,
  LlmConfig,
  ParsedResume,
  ResumeRevision,
  SampleJobDescription,
  SampleResume,
} from './types/resume';
import {
  analyzeResume,
  clearWorkspaceRevisions,
  fetchSamples,
  fetchWorkspaceState,
  parseUploadedFile,
  persistWorkspaceRevision,
} from './api/client';
import type { DocxTemplateId } from './utils/docxCodec';
import { IntakeWorkspace } from './components/IntakeWorkspace';
import { OverviewDashboard } from './components/OverviewDashboard';
import { AtsAuditView } from './components/AtsAuditView';
import { SkillGapView } from './components/SkillGapView';
import { BulletCoachView } from './components/BulletCoachView';
import { CareerStudioView } from './components/CareerStudioView';
import { CareerRecommendationsView } from './components/CareerRecommendationsView';
import { CinematicIntro } from './components/CinematicIntro';
import { RecruiterRankView } from './components/RecruiterRankView';
import { VersionTrackerView } from './components/VersionTrackerView';
import { SettingsModal } from './components/SettingsModal';

const REVISIONS_KEY = 'smart_ai_resume_revisions_v1';
const THEME_KEY = 'smart_ai_resume_theme_v1';
const MAX_REVISIONS = 25;

function safeGetStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore restricted storage contexts (e.g., strict file:// privacy modes)
  }
}

type TabId =
  | 'intake'
  | 'overview'
  | 'ats'
  | 'skills'
  | 'careers'
  | 'bullets'
  | 'studio'
  | 'ranker'
  | 'versions';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = safeGetStorage(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [hasEntered, setHasEntered] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('intake');
  const [tracks, setTracks] = useState<CareerTrack[]>([]);
  const [sampleResumes, setSampleResumes] = useState<SampleResume[]>([]);
  const [sampleJds, setSampleJds] = useState<SampleJobDescription[]>([]);

  const [resumeText, setResumeText] = useState('');
  const [fileName, setFileName] = useState('Pasted Resume');
  const [fileFormat, setFileFormat] = useState('text');
  const [pageCount, setPageCount] = useState(1);
  const [jdText, setJdText] = useState('');
  const [trackId, setTrackId] = useState('software_dev');
  const [lastAnalyzedJd, setLastAnalyzedJd] = useState('');
  const [lastAnalyzedTrack, setLastAnalyzedTrack] = useState('software_dev');

  const [parsedPreview, setParsedPreview] = useState<ParsedResume | null>(null);
  const [report, setReport] = useState<FullAnalysisReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [llmConfig, setLlmConfig] = useState<LlmConfig | null>(null);
  const [redactPii, setRedactPii] = useState(false);
  const [fxEnabled, setFxEnabled] = useState<boolean>(() => safeGetStorage('smart_ai_fx_3d_v1') !== 'off');
  const [docxTemplate, setDocxTemplate] = useState<DocxTemplateId>('classic');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const [revisions, setRevisions] = useState<ResumeRevision[]>(() => {
    try {
      const raw = safeGetStorage(REVISIONS_KEY);
      return raw ? (JSON.parse(raw) as ResumeRevision[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    safeSetStorage(THEME_KEY, theme);
  }, [theme]);

  // MotionSites desktop pointer spotlight tracking on cards (hover-capable fine pointers only)
  useEffect(() => {
    if (!fxEnabled || typeof window === 'undefined' || !window.matchMedia) return;
    const pointerOk = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    ).matches;
    if (!pointerOk) return;

    let rafId = 0;
    let lastX = 0;
    let lastY = 0;
    let activeCard: HTMLElement | null = null;

    const flush = () => {
      rafId = 0;
      if (!activeCard) return;
      const rect = activeCard.getBoundingClientRect();
      activeCard.style.setProperty('--mx', `${(lastX - rect.left).toFixed(1)}px`);
      activeCard.style.setProperty('--my', `${(lastY - rect.top).toFixed(1)}px`);
    };

    const onPointerMove = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const card = target?.closest('.card, .kpi-card') as HTMLElement | null;
      if (!card) return;
      activeCard = card;
      lastX = event.clientX;
      lastY = event.clientY;
      if (!rafId) rafId = window.requestAnimationFrame(flush);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [fxEnabled]);

  useEffect(() => {
    safeSetStorage(REVISIONS_KEY, JSON.stringify(revisions.slice(-MAX_REVISIONS)));
  }, [revisions]);

  const appendRevision = useCallback((res: FullAnalysisReport, text: string, note: string) => {
    setRevisions((prev) => {
      const nextNum = prev.length + 1;
      const entry: ResumeRevision = {
        id: `rev-${Date.now()}`,
        versionLabel: `v${nextNum}`,
        createdAt: res.analyzedAt,
        note,
        trackLabel: res.match.track.label,
        overallFitScore: res.match.overallFitScore,
        atsScore: res.atsAudit.atsScore,
        semanticScore: res.match.semanticScore,
        skillCoverageScore: res.match.skillCoverageScore,
        impactScore: res.bullets.averageBulletScore,
        wordCount: res.parsed.wordCount,
        resumeText: text,
      };
      void persistWorkspaceRevision(entry);
      return [...prev.slice(-(MAX_REVISIONS - 1)), entry];
    });
  }, []);

  const runDiagnostics = useCallback(
    async (
      overrides?: Partial<{
        text: string;
        name: string;
        format: string;
        pages: number;
        jd: string;
        track: string;
        note: string;
        switchToOverview: boolean;
      }>,
    ) => {
      const targetText = overrides?.text ?? resumeText;
      if (targetText.trim().length < 20) {
        setError('Please upload or paste at least 20 characters of resume text.');
        return;
      }
      setError('');
      setIsLoading(true);
      try {
        const nextJd = overrides?.jd ?? jdText;
        const nextTrack = overrides?.track ?? trackId;
        const res = await analyzeResume({
          resumeText: targetText,
          fileName: overrides?.name ?? fileName,
          format: overrides?.format ?? fileFormat,
          pageCount: overrides?.pages ?? pageCount,
          jdText: nextJd,
          trackId: nextTrack,
          redactPii,
          llmConfig,
        });
        setReport(res);
        setParsedPreview(res.parsed);
        setLastAnalyzedJd(nextJd);
        setLastAnalyzedTrack(nextTrack);
        appendRevision(res, targetText, overrides?.note || `Analyzed ${overrides?.name ?? fileName}`);
        if (overrides?.switchToOverview !== false) {
          setActiveTab('overview');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to analyze resume.');
      } finally {
        setIsLoading(false);
      }
    },
    [appendRevision, fileFormat, fileName, jdText, llmConfig, pageCount, redactPii, resumeText, trackId],
  );

  // Initial bootstrap: load tracks & samples, prefill first realistic pair and run initial diagnostics.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchSamples();
        if (cancelled) return;
        setTracks(data.tracks);
        setSampleResumes(data.resumes);
        setSampleJds(data.jobDescriptions);

        const ws = await fetchWorkspaceState();
        if (!cancelled && ws?.revisions && ws.revisions.length > 0) {
          setRevisions((prev) => (prev.length >= ws.revisions.length ? prev : ws.revisions));
        }

        const firstRes = data.resumes[0];
        const firstJd = data.jobDescriptions[0];
        if (firstRes && firstJd) {
          setResumeText(firstRes.text);
          setFileName(firstRes.fileName);
          setFileFormat('txt');
          setJdText(firstJd.text);
          setTrackId(firstRes.track);

          const initialReport = await analyzeResume({
            resumeText: firstRes.text,
            fileName: firstRes.fileName,
            format: 'txt',
            pageCount: 1,
            jdText: firstJd.text,
            trackId: firstRes.track,
            llmConfig: null,
          });
          if (cancelled) return;
          setReport(initialReport);
          setParsedPreview(initialReport.parsed);
          setLastAnalyzedJd(firstJd.text);
          setLastAnalyzedTrack(firstRes.track);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to reach analyzer API.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keyboard shortcut: Ctrl/Cmd + Enter runs analysis (only once inside the platform)
  useEffect(() => {
    if (!hasEntered) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void runDiagnostics();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasEntered, runDiagnostics]);

  const handleFileUpload = async (file: File) => {
    setError('');
    setIsLoading(true);
    try {
      const { parsed } = await parseUploadedFile(file);
      setResumeText(parsed.rawText);
      setFileName(parsed.fileName);
      setFileFormat(parsed.format);
      setPageCount(parsed.pageCount);
      setParsedPreview(parsed);
      await runDiagnostics({
        text: parsed.rawText,
        name: parsed.fileName,
        format: parsed.format,
        pages: parsed.pageCount,
        note: `Uploaded ${parsed.fileName}`,
        switchToOverview: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSamplePair = (resumeId: string, jdId?: string) => {
    const sr = sampleResumes.find((r) => r.id === resumeId);
    if (!sr) return;
    const jd = sampleJds.find((j) => j.id === jdId) || sampleJds[0];
    setResumeText(sr.text);
    setFileName(sr.fileName);
    setFileFormat('txt');
    setPageCount(1);
    setTrackId(sr.track);
    if (jd) setJdText(jd.text);
    void runDiagnostics({
      text: sr.text,
      name: sr.fileName,
      format: 'txt',
      pages: 1,
      jd: jd?.text || jdText,
      track: sr.track,
      note: `Sample: ${sr.fileName}`,
      switchToOverview: true,
    });
  };

  const tabs: { id: TabId; label: string; icon: ReactNode; badge?: string | number; requiresReport?: boolean }[] = [
    { id: 'intake', label: 'Intake & Parser', icon: <Upload size={15} /> },
    {
      id: 'overview',
      label: 'Overview & Radar',
      icon: <Compass size={15} />,
      badge: report ? `${report.match.overallFitScore}` : undefined,
      requiresReport: true,
    },
    {
      id: 'ats',
      label: 'ATS Audit',
      icon: <FileCheck2 size={15} />,
      badge: report ? `${report.atsAudit.atsScore}` : undefined,
      requiresReport: true,
    },
    {
      id: 'skills',
      label: 'Skill Gaps & JD',
      icon: <Target size={15} />,
      badge: report ? `${report.match.missingSkills.length} gaps` : undefined,
      requiresReport: true,
    },
    {
      id: 'careers',
      label: 'Careers & Courses',
      icon: <Briefcase size={15} />,
      badge: report?.recommendedRoles?.[0] ? `${report.recommendedRoles[0].fitScore}%` : undefined,
      requiresReport: true,
    },
    {
      id: 'bullets',
      label: 'Bullet Rewriter',
      icon: <Wand2 size={15} />,
      badge: report ? `${report.bullets.weakCount} weak` : undefined,
      requiresReport: true,
    },
    {
      id: 'studio',
      label: 'Cover Letter & Interview',
      icon: <MessageSquare size={15} />,
      requiresReport: true,
    },
    { id: 'ranker', label: 'Recruiter Ranker', icon: <Users size={15} /> },
    {
      id: 'versions',
      label: 'Versions & Export',
      icon: <History size={15} />,
      badge: revisions.length > 0 ? `${revisions.length}` : undefined,
    },
  ];

  const handleIntroComplete = useCallback(() => {
    setHasEntered(true);
  }, []);

  return (
    <>
      {!hasEntered && <CinematicIntro onEnter={handleIntroComplete} />}

      <div
        className={`app-shell ${fxEnabled ? 'fx-3d' : 'fx-off'} ${
          hasEntered ? 'app-shell-revealed' : 'app-shell-gated'
        }`}
        aria-hidden={!hasEntered}
      >
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <BrainCircuit size={18} />
          </div>
          <h1 className="brand-title">Smart AI Resume Analyzer</h1>
        </div>

        <div className="topbar-actions">
          {report && (
            <span
              className={`pill pill-compact ${report.security.status === 'clean' ? 'pill-green' : 'pill-red'}`}
              title="Scans resume for hidden zero-width characters & prompt-injection payloads"
            >
              {report.security.status === 'clean' ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
              {report.security.status === 'clean' ? 'Clean' : report.security.riskLevel}
            </span>
          )}

          <button
            id="header-menu-btn"
            type="button"
            className="btn btn-sm menu-trigger-btn"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="header-utility-menu"
            aria-label="Open Workspace Controls Menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Menu size={16} />
            <span className="menu-trigger-label">Menu</span>
          </button>
        </div>
      </header>

      {menuOpen &&
        typeof document !== 'undefined' &&
        document.body &&
        createPortal(
          <div
            id="header-utility-menu"
            className="menu-drawer-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Workspace Settings Menu"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMenuOpen(false);
            }}
          >
            <div className="menu-drawer-panel liquid-glass-rim stack-sm">
              <div className="modal-sheet-handle" aria-hidden="true" />
              <div className="row-between">
                <span className="menu-drawer-heading">Workspace Controls</span>
                <button
                  type="button"
                  className="btn btn-sm modal-close-btn"
                  aria-label="Close Menu"
                  onClick={() => setMenuOpen(false)}
                >
                  <X size={15} />
                </button>
              </div>

              <div className="menu-status-row">
                <span className="menu-item-label">Engine Mode</span>
                <span className={`pill ${llmConfig ? 'pill-accent' : 'pill-muted'}`}>
                  <Sparkles size={12} />
                  {llmConfig
                    ? `${llmConfig.provider === 'ollama' || llmConfig.provider === 'custom' ? 'Local AI' : 'Live AI'} (${llmConfig.provider})`
                    : 'Offline BM25 + NLP'}
                </span>
              </div>

              <button
                type="button"
                className={`btn menu-action-row ${redactPii ? 'btn-teal' : ''}`}
                onClick={() => setRedactPii((v) => !v)}
                title="Mask Name, Email, Phone, URLs & Location before sending text to external LLMs"
              >
                <span className="row-gap">
                  <EyeOff size={15} /> PII Redact
                </span>
                <span className={`pill ${redactPii ? 'pill-green' : 'pill-muted'}`}>
                  {redactPii ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                className={`btn menu-action-row ${fxEnabled ? 'btn-primary' : ''}`}
                onClick={() => {
                  setFxEnabled((prev) => {
                    const next = !prev;
                    safeSetStorage('smart_ai_fx_3d_v1', next ? 'on' : 'off');
                    return next;
                  });
                }}
                title="Toggle 3D holographic animations and motion effects"
              >
                <span className="row-gap">
                  <Box size={15} /> 3D FX
                </span>
                <span className={`pill ${fxEnabled ? 'pill-accent' : 'pill-muted'}`}>
                  {fxEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                id="ai-key-btn"
                type="button"
                className={`btn menu-action-row ${llmConfig ? 'btn-teal' : ''}`}
                aria-haspopup="dialog"
                aria-expanded={settingsOpen}
                aria-controls="ai-key-modal"
                onClick={() => {
                  setMenuOpen(false);
                  setSettingsOpen(true);
                }}
              >
                <span className="row-gap">
                  <Settings size={15} /> AI Key
                </span>
                <span className="dim menu-action-hint">
                  {llmConfig ? llmConfig.provider : 'Configure'}
                </span>
              </button>

              <button
                type="button"
                className="btn menu-action-row"
                aria-label="Toggle Color Theme"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              >
                <span className="row-gap">
                  {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />} Theme
                </span>
                <span className="pill pill-muted">
                  {theme === 'dark' ? 'Dark' : 'Light'}
                </span>
              </button>
            </div>
          </div>,
          document.body,
        )}

      <nav className="nav-tabs" aria-label="Primary Diagnostic Views">
        {tabs.map((t) => {
          const disabled = Boolean(t.requiresReport && !report);
          return (
            <button
              key={t.id}
              type="button"
              disabled={disabled}
              className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge !== undefined && <span className="tab-badge">{t.badge}</span>}
            </button>
          );
        })}
      </nav>

      <main className="main-content">
        {error && <div className="banner-error">{error}</div>}

        <div key={activeTab} className="ms-stage-enter">
          {activeTab === 'intake' && (
            <IntakeWorkspace
              resumeText={resumeText}
              setResumeText={setResumeText}
              fileName={fileName}
              jdText={jdText}
              setJdText={setJdText}
              trackId={trackId}
              setTrackId={setTrackId}
              tracks={tracks}
              sampleResumes={sampleResumes}
              sampleJds={sampleJds}
              parsedPreview={parsedPreview}
              jdDirty={Boolean(report && (jdText !== lastAnalyzedJd || trackId !== lastAnalyzedTrack))}
              isLoading={isLoading}
              onFileUpload={handleFileUpload}
              onAnalyze={() => runDiagnostics({ note: `Manual run (${fileName})`, switchToOverview: true })}
              onReanalyzeJd={() => runDiagnostics({ note: `Updated JD/Track (${fileName})`, switchToOverview: false })}
              onLoadSamplePair={handleLoadSamplePair}
            />
          )}

          {activeTab === 'overview' && report && (
            <OverviewDashboard
              report={report}
              fxEnabled={fxEnabled}
              onNavigateTab={(tab) => setActiveTab(tab as TabId)}
            />
          )}

          {activeTab === 'ats' && report && (
            <AtsAuditView
              report={report}
              resumeText={resumeText}
              docxTemplate={docxTemplate}
              isReanalyzing={isLoading}
              onApplyAutoFix={(fixedText, note) => {
                setResumeText(fixedText);
                void runDiagnostics({ text: fixedText, note, switchToOverview: false });
              }}
            />
          )}

          {activeTab === 'skills' && report && <SkillGapView report={report} />}

          {activeTab === 'careers' && report && (
            <CareerRecommendationsView
              report={report}
              onSelectTrack={(nextTrackId) => {
                const matchedJd = sampleJds.find((j) => j.track === nextTrackId)?.text;
                setTrackId(nextTrackId);
                if (matchedJd) setJdText(matchedJd);
                void runDiagnostics({
                  track: nextTrackId,
                  jd: matchedJd || jdText,
                  note: `Switched track to ${nextTrackId}`,
                  switchToOverview: false,
                });
              }}
            />
          )}

          {activeTab === 'bullets' && report && (
            <BulletCoachView
              report={report}
              resumeText={resumeText}
              setResumeText={setResumeText}
              llmConfig={llmConfig}
              docxTemplate={docxTemplate}
              setDocxTemplate={setDocxTemplate}
              isReanalyzing={isLoading}
              onReanalyzeDraft={(note) =>
                runDiagnostics({ text: resumeText, note, switchToOverview: false })
              }
            />
          )}

          {activeTab === 'studio' && report && (
            <CareerStudioView
              key={report.analyzedAt}
              report={report}
              resumeText={resumeText}
              jdText={jdText}
              llmConfig={llmConfig}
            />
          )}

          {activeTab === 'ranker' && (
            <RecruiterRankView
              jdText={jdText}
              trackId={trackId}
              tracks={tracks}
              sampleResumes={sampleResumes}
              sampleJds={sampleJds}
            />
          )}

          {activeTab === 'versions' && (
            <VersionTrackerView
              revisions={revisions}
              currentReport={report}
              docxTemplate={docxTemplate}
              setDocxTemplate={setDocxTemplate}
              onRestoreRevision={(rev) => {
                setResumeText(rev.resumeText);
                void runDiagnostics({
                  text: rev.resumeText,
                  note: `Restored ${rev.versionLabel}`,
                  switchToOverview: true,
                });
              }}
              onClearRevisions={() => {
                setRevisions([]);
                void clearWorkspaceRevisions();
              }}
            />
          )}
        </div>
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        llmConfig={llmConfig}
        setLlmConfig={setLlmConfig}
      />
      </div>
    </>
  );
}

export default App;
