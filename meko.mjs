import { randomUUID } from 'node:crypto';

const url = process.env.MEKO_MCP_URL || 'http://127.0.0.1:7777/mcp';
export function configured() {
  return Boolean(process.env.MEKO_API_KEY && process.env.MEKO_DATAPACK_ID);
}

export async function connect() {
  const address = new URL(url);
  if (!(address.protocol === 'https:' || (address.protocol === 'http:' && ['127.0.0.1','localhost'].includes(address.hostname)))) {
    throw new Error('Choose HTTPS or a loopback Meko endpoint.');
  }
  const headers = {
    'content-type':'application/json', accept:'application/json, text/event-stream',
    authorization:'Bearer ' + process.env.MEKO_API_KEY, 'user-agent':'DecisionLedger/2'
  };
  async function post(method, params, notification = false) {
    const id = randomUUID();
    const body = {jsonrpc:'2.0', method, params, ...(notification ? {} : {id})};
    const res = await fetch(url, {method:'POST', headers, redirect:'error', body:JSON.stringify(body), signal:AbortSignal.timeout(45000)});
    if (!res.ok) throw new Error('Meko HTTP ' + res.status);
    if (res.headers.has('mcp-session-id')) headers['mcp-session-id'] = res.headers.get('mcp-session-id');
    if (notification) { await res.body?.cancel(); return; }
    const raw = await res.text();
    const messages = res.headers.get('content-type')?.includes('text/event-stream')
      ? raw.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>JSON.parse(line.slice(5)))
      : [JSON.parse(raw)];
    const reply = messages.find(item=>item.id === id);
    if (!reply || reply.error) throw new Error(reply?.error?.message || 'Missing MCP reply');
    return reply.result;
  }
  const hello = await post('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'DecisionLedger',version:'2.0'}});
  headers['mcp-protocol-version'] = hello.protocolVersion;
  await post('notifications/initialized',{},true);
  return async (name,args) => {
    const response = await post('tools/call',{name,arguments:args});
    const text = response.content?.find(b=>b.type==='text')?.text;
    if (response.isError) throw new Error('Meko ' + name + ' rejected the call');
    const data = text ? JSON.parse(text) : response.structuredContent;
    if (!data || data.error || data.detail?.error) throw new Error('Meko ' + name + ' failed: ' + JSON.stringify(data?.error || {}).slice(0,220));
    return data;
  };
}
