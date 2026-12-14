import { useEffect, useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import type { LlmConfig } from '../types/resume';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  llmConfig: LlmConfig | null;
  setLlmConfig: (cfg: LlmConfig | null) => void;
}

export function SettingsModal({ open, onClose, llmConfig, setLlmConfig }: SettingsModalProps) {
  const [provider, setProvider] = useState<'openai' | 'gemini' | 'ollama' | 'custom'>(
    llmConfig?.provider || 'openai',
  );
  const [apiKey, setApiKey] = useState(llmConfig?.apiKey || '');
  const [model, setModel] = useState(llmConfig?.model || '');
  const [baseUrl, setBaseUrl] = useState(llmConfig?.baseUrl || 'http://127.0.0.1:11434');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isLocal = provider === 'ollama' || provider === 'custom';

  const handleSave = () => {
    if (!isLocal && !apiKey.trim()) {
      setLlmConfig(null);
    } else if (provider === 'custom' && !baseUrl.trim()) {
      setLlmConfig(null);
    } else {
      const defaultModel =
        provider === 'gemini'
          ? 'gemini-2.5-flash'
          : provider === 'ollama'
            ? 'llama3.2'
            : 'gpt-4o-mini';
      setLlmConfig({
        provider,
        apiKey: apiKey.trim(),
        model: model.trim() || defaultModel,
        baseUrl: isLocal ? baseUrl.trim() : undefined,
      });
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="AI Engine Settings">
      <div className="modal-card stack-sm">
        <div className="row-between">
          <h3 className="card-title" style={{ margin: 0 }}>
            <KeyRound size={18} color="var(--accent)" />
            AI Enhancement &amp; Local LLM Settings
          </h3>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close Settings">
            <X size={16} />
          </button>
        </div>

        <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
          All parsing, ATS scoring, BM25 semantic matching, bullet rewriting, and interview prep run <strong>100% locally</strong> with zero keys required. Connect a private local LLM (Ollama / LM Studio) or an optional cloud API key for this session only (never saved to disk).
        </p>

        <div className="stack-sm">
          <label className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Provider</label>
          <select
            aria-label="LLM Provider"
            className="select"
            value={provider}
            onChange={(e) => {
              const next = e.target.value as 'openai' | 'gemini' | 'ollama' | 'custom';
              setProvider(next);
              if (next === 'ollama' && !baseUrl) setBaseUrl('http://127.0.0.1:11434');
            }}
          >
            <option value="openai">OpenAI (gpt-4o-mini)</option>
            <option value="gemini">Google Gemini (gemini-2.5-flash)</option>
            <option value="ollama">Local AI — Ollama (127.0.0.1:11434, Free &amp; Private)</option>
            <option value="custom">Custom OpenAI-Compatible Base URL (LM Studio / vLLM)</option>
          </select>

          {isLocal && (
            <>
              <label className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Endpoint Base URL
              </label>
              <input
                type="text"
                className="input"
                placeholder="http://127.0.0.1:11434"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
            </>
          )}

          <label className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
            API Key {isLocal ? '(Optional for Local Endpoints)' : '(Session Memory Only)'}
          </label>
          <input
            type="password"
            className="input"
            placeholder={isLocal ? 'Optional bearer token' : 'sk-... or AIza... (leave empty for offline NLP engine)'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />

          <label className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Optional Model Override</label>
          <input
            type="text"
            className="input"
            placeholder={
              provider === 'gemini'
                ? 'gemini-2.5-flash'
                : provider === 'ollama'
                  ? 'llama3.2'
                  : 'gpt-4o-mini'
            }
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        </div>

        <div className="row-between" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setApiKey('');
              setLlmConfig(null);
              onClose();
            }}
          >
            Use Offline NLP Only
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            Save Session Settings
          </button>
        </div>
      </div>
    </div>
  );
}
