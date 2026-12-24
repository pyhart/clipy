/* Clipy MCP server over stdio. No dependencies. Needs CLIPY_URL and CLIPY_TOKEN (or CLIPY_EMAIL and CLIPY_PASSWORD). */
import process from 'node:process';
import readline from 'node:readline';

const BASE = (process.env.CLIPY_URL || 'http://localhost:4000').replace(/\/$/, '');
let token = process.env.CLIPY_TOKEN || '';

async function api(path, { method = 'GET', body } = {}) {
  if (!token && path !== '/api/auth/login') {
    const { CLIPY_EMAIL: email, CLIPY_PASSWORD: password } = process.env;
    if (!email || !password) throw new Error('Set CLIPY_TOKEN, or CLIPY_EMAIL and CLIPY_PASSWORD.');
    const login = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    if (login.needCode) throw new Error('This account uses two step login. Set CLIPY_TOKEN instead of the password.');
    token = login.token;
  }
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Clipy answered ${res.status}`);
  return data;
}

const obj = (properties = {}, required = []) => ({ type: 'object', properties, required });
const TOOLS = [
  { name: 'find_campaigns', description: 'List open campaigns that pay clippers per 1,000 views.', inputSchema: obj(), run: () => api('/api/campaigns') },
  { name: 'submit_clip', description: 'Send the link of a posted clip to a campaign.', inputSchema: obj({ campaignId: { type: 'string' }, url: { type: 'string' } }, ['campaignId', 'url']), run: ({ campaignId, url }) => api(`/api/campaigns/${encodeURIComponent(campaignId)}/submissions`, { method: 'POST', body: { url } }) },
  { name: 'my_earnings', description: 'Show clips you sent in, their status and what they earned.', inputSchema: obj(), run: () => api('/api/my/submissions') },
  { name: 'list_sources', description: 'List uploaded source videos in the active workspace.', inputSchema: obj(), run: () => api('/api/sources') },
  {
    name: 'create_clip',
    description: 'Cut a clip from a source video and queue it for rendering.',
    inputSchema: obj({
      sourceId: { type: 'string' },
      title: { type: 'string' },
      startTime: { type: 'number', description: 'Seconds' },
      endTime: { type: 'number', description: 'Seconds' },
      aspectRatio: { type: 'string', enum: ['original', '9:16', '4:5', '1:1', '16:9'] },
      outputFormat: { type: 'string', enum: ['mp4', 'webm', 'gif'] }
    }, ['sourceId', 'startTime', 'endTime']),
    run: (a) => api('/api/clips', { method: 'POST', body: { ...a, renderNow: true } })
  },
  { name: 'list_clips', description: 'List clips, optionally by status.', inputSchema: obj({ status: { type: 'string', enum: ['draft', 'queued', 'rendering', 'done', 'failed'] } }), run: (a) => api(`/api/clips${a.status ? `?status=${encodeURIComponent(a.status)}` : ''}`) },
  { name: 'get_clip', description: 'Get one clip with its render progress.', inputSchema: obj({ id: { type: 'string' } }, ['id']), run: (a) => api(`/api/clips/${encodeURIComponent(a.id)}`) }
];

const send = (msg) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...msg })}\n`);

readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  if (!line.trim()) return;
  let req;
  try { req = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: 'Parse error' } }); }
  const { id, method, params = {} } = req;
  if (id === undefined) return;
  if (method === 'initialize') {
    return send({ id, result: { protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'clipy', version: '1.0.0' } } });
  }
  if (method === 'ping') return send({ id, result: {} });
  if (method === 'tools/list') return send({ id, result: { tools: TOOLS.map(({ run, ...t }) => t) } });
  if (method === 'tools/call') {
    const tool = TOOLS.find((t) => t.name === params.name);
    if (!tool) return send({ id, error: { code: -32602, message: `Unknown tool ${params.name}` } });
    try {
      const data = await tool.run(params.arguments || {});
      return send({ id, result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] } });
    } catch (err) {
      return send({ id, result: { isError: true, content: [{ type: 'text', text: err.message }] } });
    }
  }
  return send({ id, error: { code: -32601, message: 'Method not found' } });
});
