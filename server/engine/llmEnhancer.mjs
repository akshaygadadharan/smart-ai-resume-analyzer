// Optional live LLM enhancement adapter (OpenAI, Gemini, or local Ollama / OpenAI-compatible).
// API keys are used strictly per-request in memory and never persisted to disk.

const BLOCKED_HOST_PATTERNS = [
  /^169\.254\./i,
  /^metadata\.google\.internal$/i,
  /^metadata$/i,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\.0\.0\.0$/,
  /^\[::1?\]$/,
];

export function validateLlmBaseUrl(rawUrl = '') {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { ok: false, reason: 'Empty URL' };
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'Malformed URL' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only http:// and https:// endpoints are permitted' };
  }
  const host = parsed.hostname.toLowerCase();
  const isLoopback = host === '127.0.0.1' || host === 'localhost';
  if (!isLoopback && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Remote LLM endpoints must use HTTPS' };
  }
  if (!isLoopback && BLOCKED_HOST_PATTERNS.some((re) => re.test(host))) {
    return { ok: false, reason: 'Private network and cloud metadata hosts are blocked (SSRF protection)' };
  }
  return { ok: true, url: parsed.toString().replace(/\/+$/, '') };
}

export async function enhanceWithOptionalLlm({
  provider = 'openai',
  apiKey = '',
  model = '',
  baseUrl = '',
  prompt,
  systemPrompt,
}) {
  const isLocal = provider === 'ollama' || provider === 'custom';
  if (!isLocal && (!apiKey || !apiKey.trim())) {
    return { usedLlm: false, text: null };
  }
  if (provider === 'custom' && !baseUrl.trim()) {
    return { usedLlm: false, text: null };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    if (provider === 'gemini') {
      const targetModel = model || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
        }),
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text ? { usedLlm: true, text } : { usedLlm: false, text: null };
    }

    let endpoint = 'https://api.openai.com/v1/chat/completions';
    if (provider === 'ollama' || provider === 'custom') {
      const candidate = baseUrl.trim() || 'http://127.0.0.1:11434';
      const check = validateLlmBaseUrl(candidate);
      if (!check.ok) {
        return { usedLlm: false, text: null, error: check.reason };
      }
      endpoint = check.url.endsWith('/chat/completions')
        ? check.url
        : `${check.url}/v1/chat/completions`;
    }

    const headers = { 'Content-Type': 'application/json' };
    if (apiKey && apiKey.trim()) {
      headers.Authorization = `Bearer ${apiKey.trim()}`;
    }

    const defaultModel = provider === 'ollama' ? 'llama3.2' : 'gpt-4o-mini';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: model || defaultModel,
        temperature: 0.4,
        max_tokens: 700,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return text ? { usedLlm: true, text } : { usedLlm: false, text: null };
  } catch (err) {
    return { usedLlm: false, text: null, error: err?.message || 'LLM request failed' };
  } finally {
    clearTimeout(timer);
  }
}
