import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check, Copy, Download, FileText, Mail, MessageSquare, Mic, MicOff, RefreshCw, Sparkles, Timer, Volume2 } from 'lucide-react';
import type { AnswerEvaluation, FullAnalysisReport, LlmConfig } from '../types/resume';
import { evaluatePracticeAnswer, regenerateStudio } from '../api/client';
import { downloadTextFile } from '../utils/exportReport';

interface CareerStudioViewProps {
  report: FullAnalysisReport;
  resumeText: string;
  jdText: string;
  llmConfig: LlmConfig | null;
}

export function CareerStudioView({
  report,
  resumeText,
  jdText,
  llmConfig,
}: CareerStudioViewProps) {
  const [studio, setStudio] = useState(report.studio);
  const [coverLetterDraft, setCoverLetterDraft] = useState(report.studio.coverLetter);
  const [tone, setTone] = useState(report.studio.tone || 'confident');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<Record<string, AnswerEvaluation>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [activeTimerId, setActiveTimerId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(90);
  const [listeningId, setListeningId] = useState<string | null>(null);
  const [studioError, setStudioError] = useState('');
  const recognitionRef = useRef<any>(null);

  const initialColdEmail = useMemo(() => {
    const candidateName = report.parsed.contact.name && report.parsed.contact.name !== 'Candidate'
      ? report.parsed.contact.name
      : 'Candidate';
    const topSkills = report.match.matchedSkills.slice(0, 4).map((s) => s.skill).join(', ') || report.match.track.label;
    const standout = report.parsed.allBullets.find((b) => /\d+%|\$\d|\d+x/i.test(b.text))?.text
      || report.parsed.allBullets[0]?.text
      || `delivered measurable projects in ${topSkills}`;
    const contactLine = [report.parsed.contact.email, report.parsed.contact.phone, report.parsed.contact.linkedin]
      .filter(Boolean)
      .join(' | ');
    return [
      `Subject: Application for ${report.studio.targetRole} — ${candidateName} (${topSkills})`,
      '',
      'Hi Hiring Team,',
      '',
      `I am reaching out regarding the ${report.studio.targetRole} opening. With hands-on strength in ${topSkills}, I recently ${standout.charAt(0).toLowerCase()}${standout.slice(1).replace(/\.$/, '')}.`,
      '',
      `My background aligns closely with your requirements (${report.match.overallFitScore}/100 role-fit score), and I would welcome a quick 15-minute conversation to discuss how I can contribute right away.`,
      '',
      'Best regards,',
      candidateName,
      contactLine,
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
  }, [report]);

  const [coldEmailDraft, setColdEmailDraft] = useState(initialColdEmail);

  useEffect(() => {
    setColdEmailDraft(initialColdEmail);
  }, [initialColdEmail]);

  useEffect(() => {
    if (!activeTimerId) return undefined;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setActiveTimerId(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTimerId]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop?.();
        window.speechSynthesis?.cancel?.();
      } catch {
        // Ignore cleanup issues on unsupported browsers
      }
    };
  }, []);

  const toggleMockTimer = (qId: string) => {
    if (activeTimerId === qId) {
      setActiveTimerId(null);
    } else {
      setSecondsLeft(90);
      setActiveTimerId(qId);
    }
  };

  const speakQuestion = (text: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore if speech synthesis is unavailable
    }
  };

  const toggleDictation = (qId: string) => {
    const win = window as any;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (listeningId === qId) {
      recognitionRef.current?.stop?.();
      setListeningId(null);
      return;
    }

    try {
      recognitionRef.current?.stop?.();
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = 'en-US';
      rec.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          if (event.results[i].isFinal) {
            transcript += ` ${event.results[i][0].transcript}`;
          }
        }
        if (transcript.trim()) {
          setAnswers((prev) => ({
            ...prev,
            [qId]: `${prev[qId] ? `${prev[qId].trim()} ` : ''}${transcript.trim()}`,
          }));
        }
      };
      rec.onerror = () => setListeningId(null);
      rec.onend = () => setListeningId(null);
      recognitionRef.current = rec;
      rec.start();
      setListeningId(qId);
    } catch {
      setListeningId(null);
    }
  };

  const handleToneRegenerate = async (nextTone: string) => {
    setTone(nextTone);
    setStudioError('');
    setIsRegenerating(true);
    try {
      const res = await regenerateStudio({
        resumeText,
        jdText: typeof jdText === 'string' ? jdText : '',
        trackId: report.match.track.id,
        tone: nextTone,
        llmConfig,
      });
      setStudio(res.studio);
      setCoverLetterDraft(res.studio.coverLetter);
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Failed to regenerate cover letter for this JD.');
    } finally {
      setIsRegenerating(false);
    }
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleEvaluateAnswer = async (questionId: string) => {
    const q = report.interviewQuestions.find((item) => item.id === questionId);
    if (!q) return;
    setStudioError('');
    setEvaluatingId(questionId);
    try {
      const res = await evaluatePracticeAnswer(q, answers[questionId] || '');
      setEvaluations((prev) => ({ ...prev, [questionId]: res.evaluation }));
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Failed to evaluate practice answer.');
    } finally {
      setEvaluatingId(null);
    }
  };

  return (
    <div className="stack-md">
      {studioError && <div className="banner-error">{studioError}</div>}
      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Sparkles size={17} color="var(--accent)" />
              Tailored Professional Summaries
            </h3>
            <span className="pill pill-accent">Role: {studio.targetRole}</span>
          </div>

          {studio.summaries.map((s) => (
            <div
              key={s.id}
              className="glass-item-block"
            >
              <div className="row-between" style={{ marginBottom: 6 }}>
                <strong style={{ fontSize: '0.86rem' }}>{s.title}</strong>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => copyText(s.id, s.text)}
                >
                  {copiedId === s.id ? <Check size={13} /> : <Copy size={13} />}
                  {copiedId === s.id ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div style={{ fontSize: '0.86rem' }}>{s.text}</div>
            </div>
          ))}
        </div>

        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <FileText size={17} color="var(--teal)" />
              Role-Aligned Cover Letter Draft
            </h3>
            <div className="row-gap">
              <select
                aria-label="Cover Letter Tone"
                className="select"
                style={{ width: 'auto', padding: '5px 10px', fontSize: '0.8rem' }}
                value={tone}
                onChange={(e) => handleToneRegenerate(e.target.value)}
              >
                <option value="confident">Tone: Confident &amp; Direct</option>
                <option value="collaborative">Tone: Warm &amp; Collaborative</option>
                <option value="technical">Tone: Technical Specialist</option>
              </select>
              <button
                type="button"
                className="btn btn-sm"
                disabled={isRegenerating}
                onClick={() => handleToneRegenerate(tone)}
              >
                <RefreshCw size={13} />
                {isRegenerating ? 'Drafting...' : 'Refresh'}
              </button>
            </div>
          </div>

          <textarea
            aria-label="Editable Cover Letter"
            className="textarea"
            style={{ minHeight: 280, fontFamily: 'inherit', fontSize: '0.86rem' }}
            value={coverLetterDraft}
            onChange={(e) => setCoverLetterDraft(e.target.value)}
          />

          <div className="row-gap">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => copyText('cover-letter', coverLetterDraft)}
            >
              {copiedId === 'cover-letter' ? <Check size={13} /> : <Copy size={13} />}
              {copiedId === 'cover-letter' ? 'Copied Cover Letter' : 'Copy Cover Letter'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => downloadTextFile('cover-letter.txt', coverLetterDraft)}
            >
              <Download size={13} /> Download .TXT
            </button>
          </div>
        </div>
      </div>

      {/* Instant HR Cold Email Outreach Generator */}
      <div className="card stack-sm">
        <div className="row-between">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <Mail size={17} color="var(--accent)" />
              Instant HR Cold Outreach Email
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
              Short, high-conversion recruiter email tailored from your standout bullet and matched JD skills.
            </p>
          </div>
          <div className="row-gap">
            <button
              type="button"
              className="btn btn-sm btn-teal"
              onClick={() => copyText('cold-email', coldEmailDraft)}
            >
              {copiedId === 'cold-email' ? <Check size={13} /> : <Copy size={13} />}
              {copiedId === 'cold-email' ? 'Copied Email' : 'Copy HR Email'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => downloadTextFile('hr-outreach-email.txt', coldEmailDraft)}
            >
              <Download size={13} /> Download .TXT
            </button>
          </div>
        </div>
        <textarea
          aria-label="Editable HR Cold Outreach Email"
          className="textarea"
          style={{ minHeight: 155, fontFamily: 'inherit', fontSize: '0.85rem' }}
          value={coldEmailDraft}
          onChange={(e) => setColdEmailDraft(e.target.value)}
        />
      </div>

      <div className="card stack-sm">
        <div className="row-between">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <Calendar size={17} color="var(--teal)" />
              30-60-90 Day Role Ramp-Up &amp; Skill-Gap Roadmap
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.83rem' }}>
              Tailored onboarding &amp; upskilling plan combining your matched strengths with your highest-priority JD skill gaps.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              copyText(
                'ramp-up',
                report.rampUpPlan
                  .map((p) => `## ${p.phase}: ${p.focus}\n${p.goals.map((g) => `- ${g}`).join('\n')}`)
                  .join('\n\n'),
              )
            }
          >
            {copiedId === 'ramp-up' ? <Check size={13} /> : <Copy size={13} />}
            {copiedId === 'ramp-up' ? 'Copied Plan' : 'Copy 30-60-90 Plan'}
          </button>
        </div>
        <div className="grid-3">
          {report.rampUpPlan.map((phase) => (
            <div
              key={phase.phase}
              className="glass-item-block"
            >
              <span className="pill pill-accent" style={{ marginBottom: 6 }}>{phase.phase}</span>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 6 }}>{phase.focus}</div>
              <ul style={{ margin: '0 0 0 16px', padding: 0, fontSize: '0.81rem' }} className="muted">
                {phase.goals.map((g, idx) => (
                  <li key={idx} style={{ marginBottom: 4 }}>{g}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="card stack-sm">
        <div className="row-between">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <MessageSquare size={17} color="var(--accent)" />
              Personalized Interview Question Predictor &amp; STAR Practice
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.83rem' }}>
              Generated from your listed projects, roles, and identified skill gaps—test your answers below for instant STAR &amp; keyword scoring.
            </p>
          </div>
          <span className="pill pill-muted">{report.interviewQuestions.length} Questions</span>
        </div>

        <div className="stack-sm">
          {report.interviewQuestions.map((q) => {
            const ev = evaluations[q.id];
            return (
              <div
                key={q.id}
                className="glass-item-block"
              >
                <div className="row-between" style={{ marginBottom: 6 }}>
                  <div className="row-gap">
                    <span className="pill pill-accent">{q.category}</span>
                    <span className="pill pill-muted">{q.difficulty}</span>
                    <span className="dim" style={{ fontSize: '0.78rem' }}>{q.sourceAnchor}</span>
                  </div>
                  <div className="row-gap">
                    <button
                      type="button"
                      className={`btn btn-sm ${activeTimerId === q.id ? 'btn-primary' : ''}`}
                      onClick={() => toggleMockTimer(q.id)}
                      title="Start 90-second timed mock interview countdown"
                    >
                      <Timer size={13} />
                      {activeTimerId === q.id ? `${secondsLeft}s` : '90s Timer'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => speakQuestion(q.question)}
                      title="Read question aloud"
                    >
                      <Volume2 size={13} /> Speak
                    </button>
                    {typeof window !== 'undefined' &&
                      Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) && (
                        <button
                          type="button"
                          className={`btn btn-sm ${listeningId === q.id ? 'btn-teal' : ''}`}
                          onClick={() => toggleDictation(q.id)}
                        >
                          {listeningId === q.id ? <MicOff size={13} /> : <Mic size={13} />}
                          {listeningId === q.id ? 'Stop Mic' : 'Voice Answer'}
                        </button>
                      )}
                  </div>
                </div>

                <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 6 }}>
                  {q.question}
                </div>
                <div className="muted" style={{ fontSize: '0.81rem', marginBottom: 8 }}>
                  <strong>Interviewer Intent:</strong> {q.intent}
                </div>

                <details style={{ marginBottom: 10 }}>
                  <summary style={{ cursor: 'pointer', fontSize: '0.82rem', color: 'var(--teal)', fontWeight: 600 }}>
                    View STAR Coaching Hints &amp; Expected Keywords
                  </summary>
                  <ul style={{ margin: '6px 0 4px 18px', fontSize: '0.81rem' }} className="muted">
                    {q.starFramework.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                  <div className="chip-wrap" style={{ marginTop: 6 }}>
                    {q.expectedKeywords.map((kw) => (
                      <span key={kw} className="pill pill-muted">{kw}</span>
                    ))}
                  </div>
                </details>

                <div className="stack-sm">
                  <textarea
                    aria-label={`Practice answer for ${q.id}`}
                    className="textarea"
                    style={{ minHeight: 82, fontFamily: 'inherit', fontSize: '0.84rem' }}
                    placeholder="Draft your STAR response here to get instant coaching feedback..."
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  />
                  <div className="row-between">
                    <button
                      type="button"
                      className="btn btn-sm btn-teal"
                      disabled={evaluatingId === q.id || !(answers[q.id] || '').trim()}
                      onClick={() => handleEvaluateAnswer(q.id)}
                    >
                      {evaluatingId === q.id ? 'Checking...' : 'Check STAR & Keyword Coverage'}
                    </button>
                    {ev && (
                      <div className="row-gap">
                        <span className={`pill ${ev.score >= 75 ? 'pill-green' : ev.score >= 55 ? 'pill-amber' : 'pill-red'}`}>
                          Practice Score: {ev.score}/100 ({ev.wordCount} words)
                        </span>
                        <span className="pill pill-muted">
                          S:{ev.starCoverage.situation ? '✓' : '·'} A:{ev.starCoverage.action ? '✓' : '·'} R:{ev.starCoverage.result ? '✓' : '·'} Metrics:{ev.starCoverage.metric ? '✓' : '·'}
                        </span>
                      </div>
                    )}
                  </div>
                  {ev && (
                    <div className="muted" style={{ fontSize: '0.81rem' }}>
                      {ev.feedback.join(' ')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
