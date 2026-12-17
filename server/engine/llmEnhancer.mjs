// Optional live LLM enhancement adapter (OpenAI, Gemini, or local Ollama / OpenAI-compatible).
// API keys are used strictly per-request in memory and never persisted to disk.

export const ALLOWED_LOOPBACK_LLM_PORTS = new Set([11434, 1234]);

const NATIVE_FETCH = typeof globalThis.fetch === 'function' ? globalThis.fetch : null;

export function getAllowedLoopbackPorts(extraPorts) {
  const ports = new Set(ALLOWED_LOOPBACK_LLM_PORTS);
  const envRaw =
    typeof process !== 'undefined' && process.env?.ALLOWED_LOOPBACK_LLM_PORTS
      ? process.env.ALLOWED_LOOPBACK_LLM_PORTS
      : '';
  for (const token of String(envRaw).split(',')) {
    const num = Number.parseInt(token.trim(), 10);
    if (Number.isInteger(num) && num >= 1 && num <= 65535) {
      ports.add(num);
    }
  }
  if (extraPorts) {
    for (const p of extraPorts) {
      const num = Number.parseInt(String(p), 10);
      if (Number.isInteger(num) && num >= 1 && num <= 65535) {
        ports.add(num);
      }
    }
  }
  return ports;
}

function stripIpv6Brackets(host) {
  return host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
}

function parseIpv4Octets(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums;
}

function isLoopbackIp(ip) {
  const clean = stripIpv6Brackets(String(ip || '').trim().toLowerCase());
  if (!clean) return false;
  if (clean === '::1') return true;
  if (clean.startsWith('::ffff:')) {
    const mapped = clean.slice(7);
    const octets = parseIpv4Octets(mapped);
    if (octets) return octets[0] === 127;
    if (mapped === '7f00:1' || mapped === '0:0:0:0:7f00:1') return true;
  }
  const octets = parseIpv4Octets(clean);
  return Boolean(octets && octets[0] === 127);
}

export function isPrivateOrReservedIp(ip) {
  const raw = stripIpv6Brackets(String(ip || '').trim().toLowerCase());
  if (!raw) return true;
  // Strip IPv6 zone index (e.g., fe80::1%eth0)
  const clean = raw.split('%')[0];

  const ipv4 = parseIpv4Octets(clean);
  if (ipv4) {
    const [a, b] = ipv4;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC 1918
    if (a === 192 && b === 168) return true; // RFC 1918
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT RFC 6598
    if (a === 192 && b === 0) return true;
    if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  // IPv6 checks
  if (!clean.includes(':')) return false;
  if (clean === '::' || clean === '::1') return true;

  // IPv4-mapped IPv6 (dotted ::ffff:169.254.169.254 or hex ::ffff:a9fe:a9fe)
  if (clean.startsWith('::ffff:')) {
    const tail = clean.slice(7);
    if (parseIpv4Octets(tail)) return isPrivateOrReservedIp(tail);
    const hexParts = tail.split(':');
    if (hexParts.length === 2 && /^[0-9a-f]{1,4}$/.test(hexParts[0]) && /^[0-9a-f]{1,4}$/.test(hexParts[1])) {
      const hi = Number.parseInt(hexParts[0], 16);
      const lo = Number.parseInt(hexParts[1], 16);
      return isPrivateOrReservedIp(`${hi >> 8}.${hi & 0xff}.${lo >> 8}.${lo & 0xff}`);
    }
    return true;
  }

  const firstHextet = clean.split(':')[0];
  if (firstHextet) {
    const val = Number.parseInt(firstHextet.padStart(4, '0'), 16);
    // fc00::/7 Unique Local Address (ULA)
    if ((val & 0xfe00) === 0xfc00) return true;
    // fe80::/10 Link-local
    if ((val & 0xffc0) === 0xfe80) return true;
    // ff00::/8 Multicast
    if ((val & 0xff00) === 0xff00) return true;
  }
  return false;
}

function isLiteralLoopbackHostname(host) {
  const clean = stripIpv6Brackets(String(host || '').toLowerCase());
  return clean === 'localhost' || isLoopbackIp(clean);
}

export function validateLlmBaseUrl(rawUrl = '', options = {}) {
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
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Embedded URL credentials are blocked' };
  }

  const host = parsed.hostname.toLowerCase();
  const bareHost = stripIpv6Brackets(host);
  const isLoopback = isLiteralLoopbackHostname(host);
  const allowedPorts = options.allowedLoopbackPorts || getAllowedLoopbackPorts();

  if (isLoopback) {
    const effectivePort = parsed.port ? Number(parsed.port) : parsed.protocol === 'https:' ? 443 : 80;
    if (!allowedPorts.has(effectivePort)) {
      return {
        ok: false,
        reason: `Loopback port ${effectivePort} is not on the local LLM port allowlist (${[...allowedPorts].join(', ')})`,
      };
    }
    return { ok: true, isLoopback: true, hostname: bareHost, port: effectivePort, url: parsed.toString().replace(/\/+$/, '') };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Remote LLM endpoints must use HTTPS' };
  }
  if (/^metadata(?:\.google\.internal)?$/i.test(bareHost)) {
    return { ok: false, reason: 'Cloud metadata hosts are blocked (SSRF protection)' };
  }
  if ((parseIpv4Octets(bareHost) || bareHost.includes(':')) && isPrivateOrReservedIp(bareHost)) {
    return { ok: false, reason: 'Private network and reserved IPs are blocked (SSRF protection)' };
  }

  return { ok: true, isLoopback: false, hostname: bareHost, url: parsed.toString().replace(/\/+$/, '') };
}

export async function resolveAndValidateLlmUrl(rawUrl = '', options = {}) {
  const syncCheck = validateLlmBaseUrl(rawUrl, options);
  if (!syncCheck.ok) return syncCheck;
  if (syncCheck.isLoopback) {
    const pinnedIp = syncCheck.hostname === '::1' ? '::1' : '127.0.0.1';
    const pinnedFamily = pinnedIp === '::1' ? 6 : 4;
    return { ...syncCheck, resolvedIp: pinnedIp, resolvedFamily: pinnedFamily };
  }

  const bareHost = syncCheck.hostname;
  // Literal public IPv4/IPv6 already verified above
  if (parseIpv4Octets(bareHost)) {
    return { ...syncCheck, resolvedIp: bareHost, resolvedFamily: 4 };
  }
  if (bareHost.includes(':')) {
    return { ...syncCheck, resolvedIp: bareHost, resolvedFamily: 6 };
  }

  let lookupFn = options.lookup;
  if (!lookupFn && typeof window === 'undefined') {
    const dns = await import(/* @vite-ignore */ 'node:dns/promises');
    lookupFn = dns.lookup;
  }

  if (!lookupFn) return syncCheck;

  let records;
  try {
    records = await lookupFn(bareHost, { all: true });
  } catch {
    return { ok: false, reason: `DNS resolution failed for host "${bareHost}"` };
  }

  const list = Array.isArray(records) ? records : records ? [records] : [];
  if (list.length === 0) {
    return { ok: false, reason: `No DNS records found for host "${bareHost}"` };
  }

  for (const rec of list) {
    const addr = rec?.address || '';
    if (isPrivateOrReservedIp(addr)) {
      return {
        ok: false,
        reason: `DNS resolved host "${bareHost}" to blocked private/reserved IP "${addr}" (SSRF protection)`,
      };
    }
  }

  const primary = list[0];
  const resolvedIp = stripIpv6Brackets(String(primary.address || '').split('%')[0]);
  const resolvedFamily = primary.family || (resolvedIp.includes(':') ? 6 : 4);
  return { ...syncCheck, resolvedIp, resolvedFamily };
}

export async function pinnedNodePost(
  targetUrl,
  { headers = {}, body = '', signal, resolvedIp, resolvedFamily, _requestFn = null },
) {
  const parsed = new URL(targetUrl);
  const isHttps = parsed.protocol === 'https:';
  let reqFn = _requestFn;
  if (!reqFn) {
    const mod = await import(/* @vite-ignore */ isHttps ? 'node:https' : 'node:http');
    reqFn = mod.request || mod.default?.request;
  }
  const port = parsed.port ? Number(parsed.port) : isHttps ? 443 : 80;
  const cleanIp = stripIpv6Brackets(resolvedIp);
  const family = resolvedFamily || (cleanIp.includes(':') ? 6 : 4);

  return new Promise((resolve, reject) => {
    const req = reqFn(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port,
        path: `${parsed.pathname}${parsed.search}`,
        method: 'POST',
        headers: {
          ...headers,
          'Content-Length': Buffer.byteLength(body, 'utf8'),
        },
        signal,
        // Disable Happy Eyeballs multi-family probing on Node 22/24 and pin lookup strictly to resolvedIp
        autoSelectFamily: false,
        lookup: (_host, opts, cb) => {
          if (opts?.all) {
            cb(null, [{ address: cleanIp, family }]);
          } else {
            cb(null, cleanIp, family);
          }
        },
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400) {
          res.resume();
          reject(new Error(`Redirect blocked (HTTP ${res.statusCode})`));
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const textBody = Buffer.concat(chunks).toString('utf8');
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode || 500,
            async json() {
              return JSON.parse(textBody || '{}');
            },
          });
        });
      },
    );
    req.on('error', reject);
    if (body) req.write(body, 'utf8');
    req.end();
  });
}

async function performPost(url, options, resolvedIp, resolvedFamily) {
  const isNodeRuntime = typeof window === 'undefined' && typeof process !== 'undefined' && Boolean(process.versions?.node);
  const fetchMocked = NATIVE_FETCH && globalThis.fetch !== NATIVE_FETCH;
  if (isNodeRuntime && !fetchMocked && resolvedIp) {
    return pinnedNodePost(url, {
      headers: options.headers,
      body: options.body,
      signal: options.signal,
      resolvedIp,
      resolvedFamily,
    });
  }
  return fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: options.headers,
    signal: options.signal,
    body: options.body,
  });
}

export async function enhanceWithOptionalLlm({
  provider = 'openai',
  apiKey = '',
  model = '',
  baseUrl = '',
  prompt,
  systemPrompt,
  _lookup = null,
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
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`;
      const fetchMocked = NATIVE_FETCH && globalThis.fetch !== NATIVE_FETCH;
      let resolvedIp = null;
      let resolvedFamily = 4;
      if (typeof window === 'undefined' && !fetchMocked) {
        const dnsCheck = await resolveAndValidateLlmUrl(url, { lookup: _lookup || undefined });
        if (!dnsCheck.ok) return { usedLlm: false, text: null, error: dnsCheck.reason };
        resolvedIp = dnsCheck.resolvedIp;
        resolvedFamily = dnsCheck.resolvedFamily;
      }
      const res = await performPost(
        url,
        {
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey.trim(),
          },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
          }),
        },
        resolvedIp,
        resolvedFamily,
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text ? { usedLlm: true, text } : { usedLlm: false, text: null };
    }

    let endpoint = 'https://api.openai.com/v1/chat/completions';
    let resolvedIp = null;
    let resolvedFamily = 4;
    const fetchMocked = NATIVE_FETCH && globalThis.fetch !== NATIVE_FETCH;

    if (provider === 'ollama' || provider === 'custom') {
      const candidate = baseUrl.trim() || 'http://127.0.0.1:11434';
      const check = await resolveAndValidateLlmUrl(candidate, { lookup: _lookup || undefined });
      if (!check.ok) {
        return { usedLlm: false, text: null, error: check.reason };
      }
      resolvedIp = check.resolvedIp || null;
      resolvedFamily = check.resolvedFamily || 4;
      endpoint = check.url.endsWith('/chat/completions')
        ? check.url
        : `${check.url}/v1/chat/completions`;
    } else if (typeof window === 'undefined' && !fetchMocked) {
      const check = await resolveAndValidateLlmUrl(endpoint, { lookup: _lookup || undefined });
      if (!check.ok) {
        return { usedLlm: false, text: null, error: check.reason };
      }
      resolvedIp = check.resolvedIp || null;
      resolvedFamily = check.resolvedFamily || 4;
    }

    const headers = { 'Content-Type': 'application/json' };
    if (apiKey && apiKey.trim()) {
      headers.Authorization = `Bearer ${apiKey.trim()}`;
    }

    const defaultModel = provider === 'ollama' ? 'llama3.2' : 'gpt-4o-mini';

    const res = await performPost(
      endpoint,
      {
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
      },
      resolvedIp,
      resolvedFamily,
    );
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
