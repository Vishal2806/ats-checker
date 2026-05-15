import { useEffect, useMemo, useRef, useState } from 'react';
import heroImage from './assets/hero.png';
import './App.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const API_URL = import.meta.env.VITE_API_URL || `${API_BASE_URL}/analyze`;
const REPORTS_URL = `${API_BASE_URL}/reports`;
const APP_NAME = import.meta.env.VITE_APP_NAME || 'ATS Forge';
const ENABLE_REPORT_HISTORY = import.meta.env.VITE_ENABLE_REPORT_HISTORY !== 'false';

const navigation = [
  { id: 'home', label: 'Home' },
  { id: 'analyzer', label: 'Analyzer' },
  { id: 'report', label: 'Report' },
  { id: 'improve', label: 'Improve' },
  { id: 'roadmap', label: 'Roadmap' },
];

const capabilities = [
  'ATS keyword matching',
  'Missing skill detection',
  'Resume section audit',
  'Bullet rewrite suggestions',
  'Action plan by priority',
  'Dark and light workspace',
];

const roadmapItems = [
  'User accounts with saved resume versions',
  'AI generated resume bullet editor',
  'Job tracker with application status',
  'Resume templates and PDF export',
  'LinkedIn profile comparison',
  'Interview question generator from job description',
];

const sampleReport = {
  success: true,
  matchPercentage: 0,
  readinessScore: 0,
  jobKeywords: [],
  resumeKeywords: [],
  matchedKeywords: [],
  missingKeywords: [],
  strengths: [],
  weaknesses: [],
  actionPlan: [],
  rewriteSuggestions: [],
  sectionScores: [],
  impactSignals: { hasMetrics: false, actionVerbs: [], bulletCount: 0 },
  aiSummary: 'Upload a resume and paste a job description to generate the report.',
  extractedText: '',
};

function createReportId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getInitialPage() {
  const hash = window.location.hash.replace('#', '');
  return navigation.some((item) => item.id === hash) ? hash : 'home';
}

function getInitialTheme() {
  const stored = localStorage.getItem('ats-theme');
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function App() {
  const [page, setPage] = useState(getInitialPage);
  const [theme, setTheme] = useState(getInitialTheme);
  const [jobDescription, setJobDescription] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(sampleReport);
  const [reports, setReports] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ats-reports') || '[]');
    } catch {
      return [];
    }
  });
  const [databaseConnected, setDatabaseConnected] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const hasReport = report.success && Boolean(report.extractedText);
  const scoreLabel = getScoreLabel(report.readinessScore || report.matchPercentage);

  const reportStats = useMemo(
    () => [
      { label: 'ATS match', value: `${report.matchPercentage || 0}%` },
      { label: 'Readiness', value: `${report.readinessScore || 0}%` },
      { label: 'Missing signals', value: report.missingKeywords?.length || 0 },
      { label: 'Action items', value: report.actionPlan?.length || 0 },
    ],
    [report],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('ats-theme', theme);
  }, [theme]);

  useEffect(() => {
    const handleHashChange = () => setPage(getInitialPage());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    localStorage.setItem('ats-reports', JSON.stringify(reports.slice(0, 5)));
  }, [reports]);

  useEffect(() => {
    if (!ENABLE_REPORT_HISTORY) return;

    const loadReports = async () => {
      try {
        const response = await fetch(`${REPORTS_URL}?limit=5`);
        const data = await response.json();

        if (response.ok && data.success && data.databaseConnected) {
          setDatabaseConnected(true);
          setReports(data.reports);
        }
      } catch {
        setDatabaseConnected(false);
      }
    };

    loadReports();
  }, []);

  const navigate = (nextPage) => {
    window.location.hash = nextPage;
    setPage(nextPage);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Please upload a valid PDF resume.');
      setResumeFile(null);
      return;
    }

    setResumeFile(file);
    setError('');
  };

  const analyzeResume = async (event) => {
    event.preventDefault();

    if (!jobDescription.trim()) {
      setError('Paste the job description first.');
      return;
    }

    if (!resumeFile) {
      setError('Upload a PDF resume first.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('resume', resumeFile);
      formData.append('jobDescription', jobDescription);

      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Resume analysis failed.');
      }

      const savedReport = {
        ...sampleReport,
        ...data,
        id: createReportId(),
        fileName: resumeFile.name,
        createdAt: new Date().toISOString(),
      };

      setReport(savedReport);
      setDatabaseConnected(Boolean(data.databaseConnected));
      if (ENABLE_REPORT_HISTORY) {
        setReports((currentReports) => [savedReport, ...currentReports].slice(0, 5));
      }
      navigate('report');
    } catch (caughtError) {
      setError(
        caughtError.message ||
          'Could not connect to the backend. Make sure the API is running on port 5000.',
      );
    } finally {
      setLoading(false);
    }
  };

  const resetAnalyzer = () => {
    setJobDescription('');
    setResumeFile(null);
    setError('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const loadReport = (savedReport) => {
    setReport(savedReport);
    navigate('report');
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" type="button" onClick={() => navigate('home')}>
          <span className="brand-mark">A</span>
          <span>
            <strong>{APP_NAME}</strong>
            <small>AI resume optimizer</small>
          </span>
        </button>

        <nav className="nav-tabs" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              className={page === item.id ? 'active' : ''}
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          className="theme-toggle"
          type="button"
          onClick={() => setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))}
          aria-label="Toggle color theme"
        >
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </header>

      {page === 'home' && (
        <HomePage
          capabilities={capabilities}
          reportStats={reportStats}
          scoreLabel={scoreLabel}
          onStart={() => navigate('analyzer')}
        />
      )}

      {page === 'analyzer' && (
        <AnalyzerPage
          error={error}
          fileInputRef={fileInputRef}
          jobDescription={jobDescription}
          loading={loading}
          report={report}
          reports={ENABLE_REPORT_HISTORY ? reports : []}
          resumeFile={resumeFile}
          onAnalyze={analyzeResume}
          onFileChange={handleFileChange}
          onJobDescriptionChange={setJobDescription}
          onLoadReport={loadReport}
          onReset={resetAnalyzer}
          databaseConnected={databaseConnected}
        />
      )}

      {page === 'report' && (
        <ReportPage
          hasReport={hasReport}
          report={report}
          reportStats={reportStats}
          scoreLabel={scoreLabel}
          onAnalyze={() => navigate('analyzer')}
          onImprove={() => navigate('improve')}
        />
      )}

      {page === 'improve' && (
        <ImprovePage hasReport={hasReport} report={report} onAnalyze={() => navigate('analyzer')} />
      )}

      {page === 'roadmap' && <RoadmapPage roadmapItems={roadmapItems} />}
    </main>
  );
}

function HomePage({ capabilities, reportStats, scoreLabel, onStart }) {
  return (
    <section className="page hero-page">
      <div className="hero-copy">
        <p className="eyebrow">Production-ready direction</p>
        <h1>Turn any resume into a role-focused application report.</h1>
        <p>
          Upload a PDF, paste the job description, and get ATS matching, missing keywords,
          section gaps, rewrite suggestions, and a priority action plan in one place.
        </p>
        <div className="hero-actions">
          <button className="primary-action" type="button" onClick={onStart}>
            Analyze resume
          </button>
          <a className="secondary-action" href="#roadmap">Future roadmap</a>
        </div>
      </div>

      <div className="hero-visual">
        <img src={heroImage} alt="Resume analysis dashboard preview" />
        <div className="floating-score">
          <span>{scoreLabel}</span>
          <strong>{reportStats[1].value}</strong>
        </div>
      </div>

      <div className="capability-strip">
        {capabilities.map((item) => (
          <article key={item}>
            <span aria-hidden="true">+</span>
            <p>{item}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function AnalyzerPage({
  databaseConnected,
  error,
  fileInputRef,
  jobDescription,
  loading,
  report,
  reports,
  resumeFile,
  onAnalyze,
  onFileChange,
  onJobDescriptionChange,
  onLoadReport,
  onReset,
}) {
  return (
    <section className="page two-column-page">
      <div className="section-heading">
        <p className="eyebrow">Analyzer</p>
        <h1>Run a deeper resume scan.</h1>
        <p>
          The backend now checks keyword coverage, resume structure, measurable impact, and
          improvement opportunities.
        </p>
      </div>

      <div className="analyzer-grid">
        <form className="workspace-panel" onSubmit={onAnalyze}>
          <label className="field">
            <span>Job description</span>
            <textarea
              value={jobDescription}
              onChange={(event) => onJobDescriptionChange(event.target.value)}
              placeholder="Paste the full job description here..."
              rows="12"
            />
          </label>

          <div className="upload-box">
            <input
              ref={fileInputRef}
              id="resume"
              type="file"
              accept=".pdf,application/pdf"
              onChange={onFileChange}
            />
            <label htmlFor="resume">
              <span className="upload-mark">PDF</span>
              <strong>{resumeFile ? resumeFile.name : 'Choose resume file'}</strong>
              <small>{resumeFile ? 'Ready to scan' : 'Upload a PDF resume'}</small>
            </label>
          </div>

          {error && <p className="alert">{error}</p>}

          <div className="button-row">
            <button className="primary-action" type="submit" disabled={loading}>
              {loading ? 'Analyzing...' : 'Generate report'}
            </button>
            <button className="secondary-action" type="button" onClick={onReset}>
              Reset form
            </button>
          </div>
        </form>

        <aside className="insight-panel">
          <ScoreCard report={report} />
          <div className="history-panel">
            <h3>Recent reports</h3>
            <p className={databaseConnected ? 'database-pill connected' : 'database-pill'}>
              {databaseConnected ? 'MongoDB history active' : 'Local browser history'}
            </p>
            {reports.length ? (
              reports.map((savedReport) => (
                <button key={savedReport.id} type="button" onClick={() => onLoadReport(savedReport)}>
                  <span>{savedReport.fileName}</span>
                  <strong>{savedReport.readinessScore}% ready</strong>
                </button>
              ))
            ) : (
              <p>No saved reports yet. Your last five reports will appear here.</p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

function ReportPage({ hasReport, report, reportStats, scoreLabel, onAnalyze, onImprove }) {
  if (!hasReport) {
    return <EmptyState title="No report yet" body="Analyze a resume first to see the full report." action={onAnalyze} />;
  }

  return (
    <section className="page report-page">
      <div className="report-header">
        <div>
          <p className="eyebrow">Report</p>
          <h1>{scoreLabel}</h1>
          <p>{report.aiSummary}</p>
        </div>
        <button className="primary-action" type="button" onClick={onImprove}>
          Improve resume
        </button>
      </div>

      <div className="stat-grid">
        {reportStats.map((stat) => (
          <article key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </div>

      <div className="report-layout">
        <ScoreCard report={report} />
        <KeywordPanel title="Matched keywords" items={report.matchedKeywords} tone="green" />
        <KeywordPanel title="Missing keywords" items={report.missingKeywords} tone="amber" />
      </div>

      <div className="report-layout wide">
        <ListPanel title="Strengths" items={report.strengths} />
        <ListPanel title="What is lagging" items={report.weaknesses} />
      </div>

      <SectionAudit sections={report.sectionScores} impactSignals={report.impactSignals} />
    </section>
  );
}

function ImprovePage({ hasReport, report, onAnalyze }) {
  if (!hasReport) {
    return <EmptyState title="Nothing to improve yet" body="Generate a report first, then this page will show fixes." action={onAnalyze} />;
  }

  return (
    <section className="page improve-page">
      <div className="section-heading">
        <p className="eyebrow">Improve</p>
        <h1>Upgrade plan for this resume.</h1>
        <p>
          Use these steps to make the resume more specific, measurable, and aligned with the role.
        </p>
      </div>

      <div className="improve-grid">
        <article className="workspace-panel">
          <h2>Priority action plan</h2>
          <div className="action-list">
            {report.actionPlan.map((item) => (
              <div key={`${item.title}-${item.priority}`}>
                <span>{item.priority}</span>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <h2>AI rewrite examples</h2>
          <div className="rewrite-list">
            {report.rewriteSuggestions.map((suggestion) => (
              <div key={suggestion.title}>
                <h3>{suggestion.title}</h3>
                <p><strong>Before:</strong> {suggestion.before}</p>
                <p><strong>After:</strong> {suggestion.after}</p>
              </div>
            ))}
          </div>
        </article>
      </div>

      <article className="text-review-panel">
        <h2>Extracted resume text</h2>
        <p>{report.extractedText}</p>
      </article>
    </section>
  );
}

function RoadmapPage({ roadmapItems }) {
  return (
    <section className="page roadmap-page">
      <div className="section-heading">
        <p className="eyebrow">Roadmap</p>
        <h1>The foundation is ready for bigger features.</h1>
        <p>
          These are the next production features that would make this project stand out as a
          modern AI resume platform.
        </p>
      </div>

      <div className="roadmap-grid">
        {roadmapItems.map((item, index) => (
          <article key={item}>
            <span>{String(index + 1).padStart(2, '0')}</span>
            <h2>{item}</h2>
          </article>
        ))}
      </div>
    </section>
  );
}

function ScoreCard({ report }) {
  const readiness = report.readinessScore || 0;
  const match = report.matchPercentage || 0;

  return (
    <article className="score-card">
      <div className="score-ring" style={{ '--score': `${readiness * 3.6}deg` }}>
        <strong>{readiness}%</strong>
        <span>ready</span>
      </div>
      <div className="score-bars">
        <Progress label="ATS keyword match" value={match} />
        <Progress label="Application readiness" value={readiness} />
      </div>
    </article>
  );
}

function Progress({ label, value }) {
  return (
    <div className="progress-row">
      <div>
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <div className="progress-track">
        <span style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  );
}

function KeywordPanel({ title, items = [], tone }) {
  return (
    <article className="keyword-panel">
      <h2>{title}</h2>
      <div className="chip-list">
        {items.length ? (
          items.map((item, index) => (
            <span className={`chip ${tone}`} key={`${item}-${index}`}>
              {item}
            </span>
          ))
        ) : (
          <span className="chip neutral">No data yet</span>
        )}
      </div>
    </article>
  );
}

function ListPanel({ title, items = [] }) {
  return (
    <article className="list-panel">
      <h2>{title}</h2>
      <ul>
        {items.length ? (
          items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)
        ) : (
          <li>No data yet.</li>
        )}
      </ul>
    </article>
  );
}

function SectionAudit({ sections = [], impactSignals }) {
  return (
    <article className="section-audit">
      <h2>Resume structure audit</h2>
      <div className="audit-grid">
        {sections.map((section) => (
          <div className={section.present ? 'present' : 'missing'} key={section.name}>
            <span>{section.present ? 'Present' : 'Missing'}</span>
            <strong>{section.name}</strong>
          </div>
        ))}
        <div className={impactSignals?.hasMetrics ? 'present' : 'missing'}>
          <span>{impactSignals?.hasMetrics ? 'Present' : 'Missing'}</span>
          <strong>Measurable impact</strong>
        </div>
        <div className="present">
          <span>{impactSignals?.bulletCount || 0}</span>
          <strong>Detected bullets</strong>
        </div>
      </div>
    </article>
  );
}

function EmptyState({ title, body, action }) {
  return (
    <section className="page empty-page">
      <article className="empty-state">
        <p className="eyebrow">Start here</p>
        <h1>{title}</h1>
        <p>{body}</p>
        <button className="primary-action" type="button" onClick={action}>
          Go to analyzer
        </button>
      </article>
    </section>
  );
}

function getScoreLabel(score) {
  if (score >= 82) return 'Interview-ready';
  if (score >= 65) return 'Strong foundation';
  if (score >= 42) return 'Needs targeted fixes';
  return 'Needs a serious upgrade';
}

export default App;
