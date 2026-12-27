import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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

  // Re-sync form fields whenever the modal opens so canceled edits do not linger
  useEffect(() => {
    if (!open) return;
    setProvider(llmConfig?.provider || 'openai');
    setApiKey(llmConfig?.apiKey || '');
    setModel(llmConfig?.model || '');
    setBaseUrl(llmConfig?.baseUrl || 'http://127.0.0.1:11434');
  }, [open, llmConfig]);

  // Lock background scroll cleanly while open (critical on mobile viewports) & bind Escape
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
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

  const modalNode = (
    <div
      id="ai-key-modal"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="AI Engine Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card liquid-glass-rim stack-sm">
        <div className="modal-sheet-handle" aria-hidden="true" />
        <div className="modal-header-row">
          <h3 className="card-title modal-title">
            <KeyRound size={18} color="var(--accent)" />
            <span>AI Enhancement &amp; Local LLM Settings</span>
          </h3>
          <button
            type="button"
            className="btn btn-sm modal-close-btn"
            onClick={onClose}
            aria-label="Close Settings"
          >
            <X size={16} />
          </button>
        </div>

        <p className="muted modal-lead">
          All parsing, ATS scoring, BM25 semantic matching, bullet rewriting, and interview prep run{' '}
          <strong>100% locally</strong> with zero keys required. Connect a private local LLM
          (Ollama / LM Studio) or an optional cloud API key for this session only (never saved to
          disk).
        </p>

        <div className="stack-sm">
          <label htmlFor="llm-provider-select" className="muted modal-label">
            Provider
          </label>
          <select
            id="llm-provider-select"
            aria-label="LLM Provider"
            className="select modal-field"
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
              <label htmlFor="llm-baseurl-input" className="muted modal-label">
                Endpoint Base URL
              </label>
              <input
                id="llm-baseurl-input"
                type="url"
                inputMode="url"
                className="input modal-field"
                placeholder="http://127.0.0.1:11434"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
            </>
          )}

          <label htmlFor="llm-apikey-input" className="muted modal-label">
            API Key {isLocal ? '(Optional for Local Endpoints)' : '(Session Memory Only)'}
          </label>
          <input
            id="llm-apikey-input"
            type="password"
            autoComplete="off"
            className="input modal-field"
            placeholder={
              isLocal
                ? 'Optional bearer token'
                : 'sk-... or AIza... (leave empty for offline NLP engine)'
            }
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />

          <label htmlFor="llm-model-input" className="muted modal-label">
            Optional Model Override
          </label>
          <input
            id="llm-model-input"
            type="text"
            className="input modal-field"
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

        <div className="row-between modal-footer">
          <button
            type="button"
            className="btn btn-sm modal-action-btn"
            onClick={() => {
              setApiKey('');
              setLlmConfig(null);
              onClose();
            }}
          >
            Use Offline NLP Only
          </button>
          <button
            type="button"
            className="btn btn-primary modal-action-btn"
            onClick={handleSave}
          >
            Save Session Settings
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}
