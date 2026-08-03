import React, { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

let T = {};
const mono = { get fontFamily() { return T.mono; } };
const inp = { height: 30, border: '1px solid #b5b6b6', borderRadius: 2,
  fontSize: 12, padding: '0 9px' };

const Chip = ({ tone, children }) => {
  const map = { get: ['#d0ebd9', '#159943'], post: ['#fae5d3', '#e67e22'],
    put: ['#e0f5fd', '#0091bf'], del: ['#f3d2d7', '#c1113a'],
    green: ['#d0ebd9', '#159943'], red: ['#f3d2d7', '#c1113a'],
    amber: ['#fae5d3', '#e67e22'], grey: ['#dfe6e9', '#666'] };
  const [bg, fg] = map[tone] || map.grey;
  return <span style={{ fontSize: 9.5, fontWeight: 700, padding: '2px 7px',
    borderRadius: 999, whiteSpace: 'nowrap', background: bg, color: fg }}>
    {children}</span>;
};
const Panel = ({ title, hint, right, children }) => (
  <div style={{ background: T.panel, border: `1px solid ${T.border}`,
    borderRadius: 3, boxShadow: '0 3px 5px rgba(0,0,0,.08)',
    overflow: 'hidden', marginBottom: 12 }}>
    <div style={{ display: 'flex', alignItems: 'center', padding: '8px 13px',
      borderBottom: `1px solid ${T.panel2}`, background: '#fafcfc',
      gap: 10 }}>
      <h2 style={{ fontSize: 11.5, fontWeight: 700,
        textTransform: 'uppercase', margin: 0 }}>{title}</h2>
      {hint && <span style={{ marginLeft: 'auto', fontSize: 10.5,
        color: T.sub }}>{hint}</span>}
      {right}
    </div>
    {children}
  </div>);
const Lbl = ({ children }) => (
  <label style={{ display: 'block', fontSize: 9.5,
    textTransform: 'uppercase', letterSpacing: '.06em', color: T.sub,
    fontWeight: 700, marginBottom: 2 }}>{children}</label>);
const Btn = ({ onClick, primary, children, disabled }) => (
  <button type="button" onClick={onClick} disabled={disabled}
    style={{ height: 28, background: primary ? T.accent : '#fff',
      color: primary ? '#fff' : T.accent,
      border: primary ? 0 : `1px solid ${T.border}`, borderRadius: 2,
      fontSize: 11.5, padding: '0 12px', cursor: 'pointer',
      opacity: disabled ? 0.5 : 1 }}>{children}</button>);
const mchip = (m) => (m || 'GET').toLowerCase().slice(0, m === 'DELETE'
  ? 3 : 4);
let SEI_SET = new Set(['SEI']);
const sysMatch = (sys, ps) => {
  const p = (ps || 'SEI').toUpperCase();
  if (sys === 'ALL') return true;
  if (sys === 'NON-SEI') return !SEI_SET.has(p);
  if (sys === 'SEI') return SEI_SET.has(p);
  return p === sys;
};

/* =========================== GUIDED =========================== */
function GuidedTab({ envId }) {
  const [tiles, setTiles] = useState([]);
  const [sel, setSel] = useState(null);
  const [vals, setVals] = useState({});
  const [ans, setAns] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.aconGuidedTiles().then((d) => setTiles(d.tiles || []));
  }, []);
  const run = () => {
    setBusy(true); setAns(null);
    api.aconFlowRun(sel.flow_id, { env_id: envId, inputs: vals })
      .then((r) => { setAns(r); setBusy(false); });
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr',
      gap: 12 }}>
      <Panel title="What do you want to check?">
        {!tiles.length && <div style={{ padding: '16px 13px', fontSize: 12,
          color: T.sub }}>No published services yet — build one in the
          Flow Builder tab.</div>}
        {tiles.map((t) => (
          <div key={t.flow_id}
            onClick={() => { setSel(t); setVals({}); setAns(null); }}
            style={{ display: 'flex', gap: 8, padding: '9px 13px',
              cursor: 'pointer', fontSize: 12.5,
              background: sel?.flow_id === t.flow_id ? T.infoBg : undefined,
              borderBottom: `1px solid ${T.panel2}` }}>
            <span>{t.tile_icon || '🔎'}</span>
            <span>{t.name}</span>
          </div>))}
      </Panel>
      <div>
        {sel && (
          <Panel title={sel.name} hint={sel.description}>
            <div style={{ display: 'flex', gap: 10, padding: '11px 13px',
              alignItems: 'flex-end', flexWrap: 'wrap' }}>
              {(sel.inputs || []).map((f) => (
                <div key={f.name}>
                  <Lbl>{f.label || f.name}</Lbl>
                  <input style={{ ...inp, ...mono, width: 170 }}
                    placeholder={f.example || ''}
                    value={vals[f.name] || ''}
                    onChange={(e) => setVals({ ...vals,
                      [f.name]: e.target.value })} />
                </div>))}
              <Btn primary onClick={run} disabled={busy}>
                {busy ? 'asking…' : 'Get answer ▶'}</Btn>
            </div>
          </Panel>)}
        {ans && (
          <Panel title={ans.ok ? '✓ Answered' : '✗ Problems'}
            hint="masked per entitlements · evidence-logged"
            right={ans.result?.rows?.length > 0 && (
              <Btn onClick={() => {
                const cols = ans.result.columns;
                const csv = [cols.join(','), ...ans.result.rows.map((r) =>
                  cols.map((c) => `"${String(r[c] ?? '')
                    .replace(/"/g, '""')}"`).join(','))].join('\n');
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob([csv],
                  { type: 'text/csv' }));
                a.download = `${(sel?.name || 'answer')
                  .replace(/\W+/g, '_')}.csv`;
                a.click();
              }}>⬇ Excel</Btn>)}>
            {(ans.report || []).map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 8,
                padding: '5px 13px', fontSize: 11.5,
                borderBottom: `1px solid ${T.panel2}` }}>
                <Chip tone={s.ok ? 'green' : 'red'}>
                  {s.ok ? '✓' : '✗'}</Chip>
                <span>{s.step}</span>
                <span style={{ color: T.sub }}>{s.note}</span>
              </div>))}
            {ans.result && (
              <div style={{ padding: '10px 13px' }}>
                {ans.result.summary && <div style={{ fontSize: 12.5,
                  fontWeight: 700, marginBottom: 6 }}>
                  {ans.result.summary}</div>}
                {ans.result.rows?.length > 0 && (
                  <table style={{ fontSize: 11.5,
                    borderCollapse: 'collapse', width: '100%' }}>
                    <thead><tr>
                      {ans.result.columns.map((c) => (
                        <td key={c} style={{ fontSize: 9.5,
                          textTransform: 'uppercase', color: T.sub,
                          padding: '2px 10px 2px 0' }}>{c}</td>))}
                    </tr></thead>
                    <tbody>
                      {ans.result.rows.slice(0, 100).map((r, i) => (
                        <tr key={i}>
                          {ans.result.columns.map((c) => (
                            <td key={c} style={{ ...mono, fontSize: 10.5,
                              padding: '3px 10px 3px 0' }}>
                              {String(r[c] ?? '')}</td>))}
                        </tr>))}
                    </tbody>
                  </table>)}
              </div>)}
            {ans.error && <div style={{ padding: '10px 13px',
              color: T.danger, fontSize: 11.5 }}>{ans.error}</div>}
          </Panel>)}
      </div>
    </div>);
}

/* =========================== CONSOLE =========================== */
function ConsoleTab({ envId, sys }) {
  const [colls, setColls] = useState([]);
  const [reqs, setReqs] = useState([]);
  const [openColl, setOpenColl] = useState(null);
  const [req, setReq] = useState({ method: 'GET', url: '', params: '{}',
    headers: '{}', body: '', tests: 'status == 200\ntime < 2000' });
  const [resp, setResp] = useState(null);
  const [hist, setHist] = useState([]);
  const [busy, setBusy] = useState(false);
  const [runRes, setRunRes] = useState(null);
  const refresh = () => {
    api.aconCollections().then((d) => setColls(d.collections || []));
    api.aconHistory().then((d) => setHist(d.history || []));
  };
  useEffect(() => { refresh(); }, []);
  const openC = (c) => {
    setOpenColl(c);
    api.aconCollRequests(c.coll_id).then((d) => setReqs(d.requests || []));
  };
  const pick = (r) => setReq({ method: r.method, url: r.url_tmpl,
    params: r.params_json || '{}', headers: r.headers_json || '{}',
    body: '', tests: (JSON.parse(r.tests_json || '[]')).join('\n'),
    req_id: r.req_id });
  const send = () => {
    setBusy(true); setResp(null);
    let p = {}; let h = {};
    try { p = JSON.parse(req.params || '{}'); } catch (e) { /* keep */ }
    try { h = JSON.parse(req.headers || '{}'); } catch (e) { /* keep */ }
    api.aconExecute({ env_id: envId, method: req.method, url: req.url,
      params: p, headers: h, body: req.body || null,
      tests: req.tests.split('\n').filter(Boolean), req_id: req.req_id })
      .then((r) => { setResp(r); setBusy(false); refresh(); });
  };
  const runColl = (c) => {
    setRunRes({ running: c.name });
    api.aconRunCollection(c.coll_id, envId)
      .then((r) => { setRunRes({ ...r, name: c.name }); });
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr 220px',
      gap: 12 }}>
      <Panel title="Collections">
        {colls.filter((c) => sysMatch(sys || 'ALL', c.provider_system)).map((c) => (
          <div key={c.coll_id} style={{ padding: '7px 12px',
            borderBottom: `1px solid ${T.panel2}` }}>
            <div onClick={() => openC(c)} style={{ display: 'flex', gap: 6,
              cursor: 'pointer', fontSize: 12,
              fontWeight: openColl?.coll_id === c.coll_id ? 700 : 400 }}>
              <span>{c.name}</span>
              <Chip tone="grey">{c.provider_system || 'SEI'} · {c.source} · {c.n_requests}</Chip>
            </div>
            {openColl?.coll_id === c.coll_id && (
              <>
                {reqs.filter((r) => sysMatch(sys || 'ALL', r.provider_system)).map((r) => (
                  <div key={r.req_id} onClick={() => pick(r)}
                    style={{ display: 'flex', gap: 6, padding: '3px 0 3px 8px',
                      cursor: 'pointer', alignItems: 'center' }}>
                    <Chip tone={mchip(r.method)}>{r.method}</Chip>
                    <span style={{ ...mono, fontSize: 9.5, overflow: 'hidden',
                      textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.name}</span>
                  </div>))}
                <div style={{ paddingTop: 4 }}>
                  <Btn onClick={() => runColl(c)}>▶ run collection</Btn>
                </div>
              </>)}
          </div>))}
      </Panel>
      <div>
        <Panel title="Request">
          <div style={{ display: 'flex', gap: 8, padding: '9px 12px' }}>
            <select value={req.method} style={{ ...inp, ...mono,
              fontWeight: 700 }}
              onChange={(e) => setReq({ ...req, method: e.target.value })}>
              {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                <option key={m}>{m}</option>))}
            </select>
            <input style={{ ...inp, ...mono, flex: 1 }} value={req.url}
              placeholder="{{baseUrl}}/wealth/v2/accounts/{{accountId}}"
              onChange={(e) => setReq({ ...req, url: e.target.value })} />
            <Btn primary onClick={send} disabled={busy}>
              {busy ? '…' : 'Send ▶'}</Btn>
            <Btn onClick={() => {
              let p = {}; let h = {};
              try { p = JSON.parse(req.params || '{}'); } catch (e) {}
              try { h = JSON.parse(req.headers || '{}'); } catch (e) {}
              api.aconSaveRequest({ name: `${req.method} ${req.url
                .split('/').slice(-2).join('/')}`.slice(0, 120),
                method: req.method, url: req.url, params: p, headers: h,
                body: req.body || null,
                tests: req.tests.split('\n').filter(Boolean) })
                .then(() => refresh());
            }}>Save</Btn>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8, padding: '0 12px 10px' }}>
            {['params', 'headers', 'tests'].map((k) => (
              <div key={k}>
                <Lbl>{k}</Lbl>
                <textarea rows={3} value={req[k]}
                  onChange={(e) => setReq({ ...req, [k]: e.target.value })}
                  style={{ width: '100%', ...mono, fontSize: 10,
                    border: `1px solid ${T.panel2}`, borderRadius: 2 }} />
              </div>))}
          </div>
        </Panel>
        {resp && (
          <Panel title="Response" hint={resp.contract
            ? `validated vs ${resp.contract}` : ''}>
            <div style={{ display: 'flex', gap: 12, padding: '8px 12px',
              ...mono, fontSize: 11, borderBottom:
                `1px solid ${T.panel2}`, alignItems: 'center' }}>
              <b style={{ color: resp.error || resp.status >= 400
                ? T.danger : T.success, fontSize: 12.5 }}>
                {resp.error ? 'ERROR' : resp.status}</b>
              <span>{resp.elapsed_ms} ms</span>
              {resp.bytes != null && <span>{resp.bytes} B</span>}
              <span style={{ marginLeft: 'auto', display: 'flex', gap: 5 }}>
                {resp.schema_ok === 'Y' && <Chip tone="green">SCHEMA ✓</Chip>}
                {resp.schema_ok === 'N' && <Chip tone="red">SCHEMA ✗</Chip>}
                {(resp.tests || []).length > 0 && (
                  <Chip tone={resp.tests.every((t) => t.ok)
                    ? 'green' : 'red'}>
                    TESTS {resp.tests.filter((t) => t.ok).length}/
                    {resp.tests.length}</Chip>)}
              </span>
            </div>
            <pre style={{ margin: 0, background: '#0f1c33',
              color: '#9fd0a8', ...mono, fontSize: 10.5,
              padding: '10px 12px', maxHeight: 300, overflow: 'auto' }}>
              {resp.error || JSON.stringify(resp.body, null, 2)}</pre>
            {(resp.schema_notes || []).map((n, i) => (
              <div key={i} style={{ padding: '4px 12px', fontSize: 10.5,
                color: T.warning }}>⚠ {n}</div>))}
          </Panel>)}
        {runRes && (
          <Panel title={`Collection run · ${runRes.name || ''}`}>
            {runRes.running && <div style={{ padding: '9px 12px',
              fontSize: 11.5, color: T.sub }}>running…</div>}
            {(runRes.results || []).map((r, i) => (
              <div key={i} style={{ display: 'flex', gap: 8,
                padding: '4px 12px', fontSize: 11,
                borderBottom: `1px solid ${T.panel2}` }}>
                <Chip tone={r.ok ? 'green' : 'red'}>{r.ok ? '✓' : '✗'}</Chip>
                <span style={{ ...mono, fontSize: 10.5 }}>{r.name}</span>
                <span style={{ color: T.sub }}>{r.status} ·
                  {r.elapsed_ms}ms {r.error || (r.notes || []).join(' ')}
                </span>
              </div>))}
          </Panel>)}
      </div>
      <Panel title="History" hint="evidence-logged">
        {hist.map((h, i) => (
          <div key={i} style={{ padding: '6px 11px',
            borderBottom: `1px solid ${T.panel2}` }}>
            <div style={{ display: 'flex', gap: 6, ...mono, fontSize: 9.5 }}>
              <Chip tone={mchip(h.method)}>{h.method}</Chip>
              <b style={{ color: h.status_code >= 400 || !h.status_code
                ? T.danger : T.success }}>{h.status_code || 'ERR'}</b>
              <span style={{ color: T.sub }}>{h.elapsed_ms}ms ·
                {h.ran_at}</span>
            </div>
            <div style={{ ...mono, fontSize: 9, color: T.sub,
              overflow: 'hidden', textOverflow: 'ellipsis',
              whiteSpace: 'nowrap' }}>{h.url_final}</div>
          </div>))}
      </Panel>
    </div>);
}

/* ======================= ENVIRONMENTS ======================= */
function EnvTab({ envs, refresh }) {
  const [form, setForm] = useState(null);
  const save = () => {
    api.aconSaveEnv(form).then(() => { setForm(null); refresh(); });
  };
  return (
    <div>
      <Panel title={`Environments · ${envs.length}`}
        right={<Btn primary onClick={() => setForm({ name: '',
          vars: [{ name: 'baseUrl', value: '', kind: 'PLAIN' }] })}>
          + New</Btn>}>
        {envs.map((e) => (
          <div key={e.env_id} style={{ display: 'flex', gap: 10,
            padding: '8px 13px', borderBottom: `1px solid ${T.panel2}`,
            alignItems: 'center' }}>
            <b style={{ fontSize: 12.5 }}>{e.name}</b>
            <span style={{ ...mono, fontSize: 10, color: T.sub }}>
              {(e.vars || []).map((v) => v.name).join(' · ')}</span>
            {e.enabled === 'N' && <Chip tone="grey">disabled</Chip>}
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
              <Btn onClick={() => api.aconSetEnvEnabled(e.env_id,
                e.enabled === 'N' ? 'Y' : 'N').then(refresh)}>
                {e.enabled === 'N' ? 'enable' : 'disable'}</Btn>
              <Btn onClick={() => setForm({ env_id: e.env_id, name: e.name,
                vars: e.vars.map((v) => ({ ...v, kind:
                  v.value?.includes('\u25cf') ? 'SECRET' : 'PLAIN' })) })}>
                edit</Btn></span>
          </div>))}
      </Panel>
      {form && (
        <Panel title={form.env_id ? `Edit · ${form.name}`
          : 'New environment'}
          hint="secrets write-only — enter once or use env:VAR reference">
          <div style={{ padding: '10px 13px' }}>
            <Lbl>Name</Lbl>
            <input style={{ ...inp, width: 260, marginBottom: 9 }}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            {form.vars.map((v, i) => (
              <div key={i} style={{ display: 'flex', gap: 7,
                marginBottom: 5 }}>
                <input style={{ ...inp, ...mono, width: 150 }}
                  placeholder="name" value={v.name}
                  onChange={(e) => { const vs = [...form.vars];
                    vs[i] = { ...v, name: e.target.value };
                    setForm({ ...form, vars: vs }); }} />
                <input style={{ ...inp, ...mono, flex: 1 }}
                  placeholder={v.kind === 'SECRET'
                    ? 'secret or env:VARNAME' : 'value'}
                  type={v.kind === 'SECRET' ? 'password' : 'text'}
                  value={v.value || ''}
                  onChange={(e) => { const vs = [...form.vars];
                    vs[i] = { ...v, value: e.target.value };
                    setForm({ ...form, vars: vs }); }} />
                <select value={v.kind} style={inp}
                  onChange={(e) => { const vs = [...form.vars];
                    vs[i] = { ...v, kind: e.target.value };
                    setForm({ ...form, vars: vs }); }}>
                  <option>PLAIN</option><option>SECRET</option>
                </select>
              </div>))}
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <Btn onClick={() => setForm({ ...form,
                vars: [...form.vars, { name: '', value: '',
                  kind: 'PLAIN' }] })}>+ variable</Btn>
              <Btn primary onClick={save}>Save</Btn>
              <Btn onClick={() => setForm(null)}>Cancel</Btn>
            </div>
            <div style={{ fontSize: 10, color: T.sub, marginTop: 8 }}>
              <b>Connection</b>: baseUrl, tokenUrl, clientId, clientSecret
              (SECRET) — the engine mints {'{{token}}'} automatically.
              <br /><b>Test data</b>: testAccountId etc — synthetic or
              approved accounts only, never real client numbers.
              testAccountId fills {'{{accountId}}'} in unattended runs;
              user input overrides.
            </div>
          </div>
        </Panel>)}
    </div>);
}

/* ========================= CONTRACTS ========================= */
function IngestSources() {
  const [srcs, setSrcs] = useState([]);
  const [form, setForm] = useState(null);
  const refresh = () => api.aconIngestSources()
    .then((d) => setSrcs(d.sources || []));
  useEffect(() => { refresh(); }, []);
  return (
    <div>
      {srcs.map((x) => (
        <div key={x.source_id} style={{ display: 'flex', gap: 9,
          padding: '5px 13px', borderBottom: `1px solid ${T.panel2}`,
          fontSize: 11, alignItems: 'center' }}>
          <Chip tone="grey">{x.system_code}</Chip>
          <Chip tone="grey">{x.source_type}</Chip>
          <span style={{ ...mono, fontSize: 9.5, overflow: 'hidden',
            textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            maxWidth: 360 }}>{x.location}</span>
          <span style={{ marginLeft: 'auto', fontSize: 10,
            color: (x.last_result || '').startsWith('FAILED')
              ? T.danger : T.sub }}>
            {x.last_run_at || 'never run'} · {x.last_result || '—'}</span>
        </div>))}
      {!srcs.length && <div style={{ padding: '8px 13px', fontSize: 11,
        color: T.sub }}>No sources yet — add where each system keeps
        its spec (file path, URL, or Postman export).</div>}
      {form ? (
        <div style={{ padding: '8px 13px', display: 'flex', gap: 6,
          flexWrap: 'wrap', borderTop: `2px solid ${T.accent}` }}>
          <input style={{ ...inp, ...mono, width: 110 }}
            placeholder="SYSTEM" value={form.system_code}
            onChange={(e) => setForm({ ...form,
              system_code: e.target.value.toUpperCase() })} />
          <select style={inp} value={form.source_type}
            onChange={(e) => setForm({ ...form,
              source_type: e.target.value })}>
            <option>URL</option><option>FILE</option><option>POSTMAN</option>
          </select>
          <input style={{ ...inp, ...mono, flex: 1, fontSize: 10.5 }}
            placeholder="https://…/openapi.json or /path/spec.json"
            value={form.location}
            onChange={(e) => setForm({ ...form,
              location: e.target.value })} />
          <input style={{ ...inp, width: 140, fontSize: 10.5 }}
            placeholder="api name (postman)" value={form.api_name || ''}
            onChange={(e) => setForm({ ...form,
              api_name: e.target.value })} />
          <Btn primary onClick={() => api.aconAddIngestSource(form)
            .then(() => { setForm(null); refresh(); })}>Save</Btn>
          <Btn onClick={() => setForm(null)}>Cancel</Btn>
        </div>) : (
        <div style={{ padding: '7px 13px' }}>
          <Btn onClick={() => setForm({ system_code: '',
            source_type: 'URL', location: '' })}>＋ Add source</Btn>
        </div>)}
    </div>);
}

function DecodeEditor() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ decode_set: 'RESTRICTION_CODES',
    code: '', meaning: '' });
  const refresh = () => api.aconDecodes().then((d) =>
    setRows(d.decodes || []));
  useEffect(() => { refresh(); }, []);
  return (
    <div>
      {rows.slice(0, 12).map((r, i) => (
        <div key={i} style={{ display: 'flex', gap: 8,
          padding: '4px 13px', fontSize: 11,
          borderBottom: `1px solid ${T.panel2}` }}>
          <Chip tone="grey">{r.decode_set}</Chip>
          <span style={{ ...mono, fontSize: 10.5, width: 60 }}>{r.code}</span>
          <span>{r.meaning}</span>
        </div>))}
      <div style={{ display: 'flex', gap: 6, padding: '7px 13px',
        alignItems: 'center' }}>
        <input style={{ ...inp, ...mono, width: 160, fontSize: 10 }}
          value={form.decode_set}
          onChange={(e) => setForm({ ...form,
            decode_set: e.target.value.toUpperCase() })} />
        <input style={{ ...inp, ...mono, width: 70, fontSize: 10 }}
          placeholder="code" value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <input style={{ ...inp, flex: 1, fontSize: 11 }}
          placeholder="meaning" value={form.meaning}
          onChange={(e) => setForm({ ...form, meaning: e.target.value })} />
        <Btn primary onClick={() => api.aconSaveDecode(form)
          .then(() => { setForm({ ...form, code: '', meaning: '' });
            refresh(); })}>Add</Btn>
      </div>
    </div>);
}

function ContractsTab({ sys, preSystem }) {
  const [list, setList] = useState([]);
  const [ing, setIng] = useState(null);
  const [diff, setDiff] = useState(null);
  const [systems, setSystems] = useState([]);
  const [sysForm, setSysForm] = useState(null);
  useEffect(() => {
    api.aconSystems().then((d) => setSystems(d.systems || []));
    if (preSystem) {
      setIng({ api_name: '', version: '', spec_json: '',
        provider_system: preSystem });
    }
  }, [preSystem]);
  const refresh = () => api.aconContracts()
    .then((d) => setList(d.contracts || []));
  useEffect(() => { refresh(); }, []);
  const ingest = () => {
    const ps = ing.provider_system || 'SEI';
    const done = (r) => {
      if (r.ok) {
        setIng(null); refresh();
        setDiff(r.changes?.length ? { name: r.api_name,
          old: 'previous', new: r.version, changes: r.changes } : null);
      } else setIng({ ...ing, err: r.error });
    };
    if (ing.mode === 'POSTMAN') {
      api.aconContractFromPostman({ api_name: ing.api_name,
        version: ing.version, provider_system: ps,
        collection_json: ing.spec_json }).then(done);
    } else if (ing.mode === 'MANUAL') {
      const eps = (ing.manual || []).filter((e) => e.path);
      api.aconContractManual({ api_name: ing.api_name,
        version: ing.version, provider_system: ps,
        endpoints: eps.map((e) => ({ method: e.method, path: e.path,
          summary: e.summary,
          query_params: (e.qp || '').split(',').map((x) => x.trim())
            .filter(Boolean) })) }).then(done);
    } else if (ing.source === 'URL') {
      api.aconContractFromUrl({ url: ing.url, provider_system: ps,
        api_name: ing.api_name || null,
        version: ing.version || null }).then(done);
    } else {
      api.aconIngestContract({ api_name: ing.api_name,
        version: ing.version, spec_json: ing.spec_json,
        provider_system: ps }).then(done);
    }
  };
  return (
    <div>
      <Panel title="Provider systems"
        hint="chips, filters and onboarding are driven by this registry"
        right={<Btn onClick={() => setSysForm({ system_code: '',
          display_name: '', parent_class: 'NON-SEI',
          status: 'PLANNED' })}>+ Register system</Btn>}>
        {systems.map((x) => (
          <div key={x.system_code} style={{ display: 'flex', gap: 9,
            padding: '6px 13px', borderBottom: `1px solid ${T.panel2}`,
            alignItems: 'center', fontSize: 12 }}>
            <b style={{ ...mono, fontSize: 11 }}>{x.system_code}</b>
            <span>{x.display_name}</span>
            <Chip tone="grey">{x.parent_class}</Chip>
            <Chip tone={x.status === 'ONBOARDED' ? 'green' : 'grey'}>
              {x.status}</Chip>
            <span style={{ marginLeft: 'auto', fontSize: 10.5,
              color: T.sub }}>{x.n_contracts || 0} contract(s)
              {x.auth_hint ? ` · ${x.auth_hint}` : ''}</span>
          </div>))}
        {sysForm && (
          <div style={{ padding: '9px 13px', display: 'flex', gap: 7,
            flexWrap: 'wrap', alignItems: 'center',
            borderTop: `2px solid ${T.accent}` }}>
            <input style={{ ...inp, ...mono, width: 120 }}
              placeholder="CODE" value={sysForm.system_code}
              onChange={(e) => setSysForm({ ...sysForm,
                system_code: e.target.value.toUpperCase() })} />
            <input style={{ ...inp, width: 190 }} placeholder="Display name"
              value={sysForm.display_name}
              onChange={(e) => setSysForm({ ...sysForm,
                display_name: e.target.value })} />
            <select style={inp} value={sysForm.parent_class}
              onChange={(e) => setSysForm({ ...sysForm,
                parent_class: e.target.value })}>
              <option>NON-SEI</option><option>SEI</option>
            </select>
            <select style={inp} value={sysForm.auth_hint || ''}
              onChange={(e) => setSysForm({ ...sysForm,
                auth_hint: e.target.value })}>
              <option value="">auth?</option><option>OAUTH2</option>
              <option>APIKEY</option><option>BASIC</option>
              <option>MTLS</option>
            </select>
            <Btn primary onClick={() => api.aconSaveSystem(sysForm)
              .then(() => { setSysForm(null);
                api.aconSystems().then((d) =>
                  setSystems(d.systems || [])); })}>Save</Btn>
            <Btn onClick={() => setSysForm(null)}>Cancel</Btn>
          </div>)}
      </Panel>
      <Panel title="Ingestion sources · manifest"
        hint="scheduled/repeatable — same pipeline for every system · CLI: python -m ingestion.api_contract_ingest"
        right={<Btn onClick={() => api.aconRunIngestion()
          .then(() => setTimeout(refresh, 3000))}>▶ Run all</Btn>}>
        <IngestSources />
      </Panel>
      <Panel title="Answer decodes"
        hint="code → meaning tables Guided answers join against (present-step lookup)">
        <DecodeEditor />
      </Panel>
      <Panel title="Contract registry"
        hint="the promises the console validates against"
        right={<Btn primary onClick={() => setIng({ api_name: '',
          version: '', spec_json: '' })}>⬆ Ingest Swagger</Btn>}>
        {list.filter((c) => sysMatch(sys || 'ALL', c.provider_system)).map((c) => (
          <div key={c.contract_id} style={{ display: 'flex', gap: 10,
            padding: '8px 13px', borderBottom: `1px solid ${T.panel2}`,
            alignItems: 'center' }}>
            <Chip tone="grey">{c.provider_system || 'SEI'}</Chip>
            <b style={{ fontSize: 12.5 }}>{c.api_name}</b>
            <span style={{ ...mono, fontSize: 11 }}>{c.version}</span>
            <span style={{ fontSize: 10.5, color: T.sub }}>
              {c.ingested_at}</span>
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
              <Chip tone={c.status === 'CURRENT' ? 'green'
                : c.status === 'DRIFT' ? 'red' : 'grey'}>{c.status}</Chip>
              <Btn onClick={() => api.aconGenerate(c.contract_id)
                .then(() => window.location.reload())}>
                → auto-collection</Btn>
              <Btn onClick={() => api.aconContractDiff(c.api_name)
                .then((d) => setDiff({ name: c.api_name, ...d }))}>
                diff</Btn>
            </span>
          </div>))}
      </Panel>
      {diff && (
        <Panel title={`Contract diff · ${diff.name} · ${diff.old || ''} → ${
            diff.new || ''}`}
          hint="field-level changes between the two latest versions">
          {(diff.changes || []).length === 0 && (
            <div style={{ padding: '9px 13px', fontSize: 11.5,
              color: T.sub }}>{diff.note || 'no field changes'}</div>)}
          {(diff.changes || []).map((ch, i) => (
            <div key={i} style={{ display: 'flex', gap: 8,
              padding: '5px 13px', fontSize: 11,
              borderBottom: `1px solid ${T.panel2}`,
              alignItems: 'center' }}>
              <Chip tone={ch.kind === 'BREAKING' ? 'red' : 'amber'}>
                {ch.kind}</Chip>
              <span style={{ ...mono, fontSize: 10 }}>{ch.field}</span>
              <span style={{ color: T.sub }}>{ch.note}</span>
            </div>))}
        </Panel>)}
      {ing && (
        <Panel title="Ingest contract"
          hint="three modes — every system reaches the same contract store">
          <div style={{ padding: '10px 13px' }}>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              {[['OPENAPI', 'OpenAPI / Swagger JSON'],
                ['POSTMAN', 'From Postman collection'],
                ['MANUAL', 'Define endpoints by hand']].map(([k, l]) => (
                <span key={k} onClick={() => setIng({ ...ing, mode: k })}
                  style={{ fontSize: 10.5, fontWeight: 700,
                    padding: '3px 10px', borderRadius: 999,
                    cursor: 'pointer',
                    background: (ing.mode || 'OPENAPI') === k
                      ? T.navy : T.panel2,
                    color: (ing.mode || 'OPENAPI') === k
                      ? '#fff' : T.sub }}>{l}</span>))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input style={{ ...inp, width: 240 }} placeholder="API name"
                value={ing.api_name} onChange={(e) => setIng({ ...ing,
                  api_name: e.target.value })} />
              <input style={{ ...inp, width: 100 }} placeholder="version"
                value={ing.version} onChange={(e) => setIng({ ...ing,
                  version: e.target.value })} />
              <select style={inp} value={ing.provider_system || 'SEI'}
                onChange={(e) => {
                  if (e.target.value === '__NEW__') {
                    setIng({ ...ing, newSys: { system_code: '',
                      display_name: '', parent_class: 'NON-SEI' } });
                  } else {
                    setIng({ ...ing, provider_system: e.target.value,
                      newSys: null });
                  }
                }}>
                {systems.map((x) => (
                  <option key={x.system_code} value={x.system_code}>
                    {x.system_code}
                    {x.status === 'PLANNED' ? ' (planned)' : ''}
                  </option>))}
                <option value="__NEW__">＋ New system…</option>
              </select>
            </div>
            {ing.newSys && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 8,
                padding: '8px 10px', background: T.infoBg,
                borderRadius: 3, flexWrap: 'wrap',
                alignItems: 'center' }}>
                <span style={{ fontSize: 10.5, fontWeight: 700 }}>
                  New system:</span>
                <input style={{ ...inp, ...mono, width: 110 }}
                  placeholder="CODE" value={ing.newSys.system_code}
                  onChange={(e) => setIng({ ...ing, newSys: {
                    ...ing.newSys,
                    system_code: e.target.value.toUpperCase() } })} />
                <input style={{ ...inp, width: 180 }}
                  placeholder="Display name"
                  value={ing.newSys.display_name}
                  onChange={(e) => setIng({ ...ing, newSys: {
                    ...ing.newSys, display_name: e.target.value } })} />
                <select style={inp} value={ing.newSys.parent_class}
                  onChange={(e) => setIng({ ...ing, newSys: {
                    ...ing.newSys, parent_class: e.target.value } })}>
                  <option>NON-SEI</option><option>SEI</option>
                </select>
                <Btn primary onClick={() => {
                  const code = ing.newSys.system_code;
                  if (!code) return;
                  api.aconSaveSystem({ ...ing.newSys, status: 'PLANNED' })
                    .then(() => api.aconSystems().then((d) => {
                      setSystems(d.systems || []);
                      setIng({ ...ing, provider_system: code,
                        newSys: null });
                    }));
                }}>Create &amp; select</Btn>
                <Btn onClick={() => setIng({ ...ing,
                  newSys: null })}>Cancel</Btn>
              </div>)}
            {(ing.mode || 'OPENAPI') === 'OPENAPI' && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 8,
                alignItems: 'center' }}>
                {[['UPLOAD', '⬆ Upload file'], ['PASTE', 'Paste JSON'],
                  ['URL', 'From URL']].map(([k, l]) => (
                  <span key={k}
                    onClick={() => setIng({ ...ing, source: k })}
                    style={{ fontSize: 10.5, fontWeight: 700,
                      padding: '3px 10px', borderRadius: 999,
                      cursor: 'pointer',
                      background: (ing.source || 'UPLOAD') === k
                        ? T.accent : T.panel2,
                      color: (ing.source || 'UPLOAD') === k
                        ? '#fff' : T.sub }}>{l}</span>))}
              </div>)}
            {(ing.mode || 'OPENAPI') === 'OPENAPI'
              && (ing.source || 'UPLOAD') === 'UPLOAD' && (
              <div style={{ marginBottom: 8 }}>
                <input type="file" accept=".json,application/json"
                  onChange={(e) => {
                    const file = e.target.files && e.target.files[0];
                    if (!file) return;
                    const rd = new FileReader();
                    rd.onload = () => {
                      let ok = true;
                      try { JSON.parse(rd.result); }
                      catch (err) { ok = false; }
                      setIng({ ...ing,
                        spec_json: ok ? rd.result : '',
                        fileName: file.name,
                        err: ok ? null : `${file.name} is not valid JSON`,
                      });
                    };
                    rd.readAsText(file);
                  }}
                  style={{ fontSize: 11.5 }} />
                {ing.fileName && !ing.err && (
                  <span style={{ fontSize: 10.5, color: T.success,
                    marginLeft: 8 }}>✓ {ing.fileName} loaded — name and
                    version will be read from its info block</span>)}
              </div>)}
            {(ing.mode || 'OPENAPI') === 'OPENAPI'
              && ing.source === 'URL' && (
              <input style={{ ...inp, ...mono, width: '100%',
                marginBottom: 8, fontSize: 10.5 }}
                placeholder="https://vendor.com/api/openapi.json — fetched server-side through your proxy"
                value={ing.url || ''}
                onChange={(e) => setIng({ ...ing, url: e.target.value })} />)}
            {((ing.mode || 'OPENAPI') === 'POSTMAN'
              || ((ing.mode || 'OPENAPI') === 'OPENAPI'
                  && ing.source === 'PASTE')) && (
              <textarea rows={8}
                placeholder={ing.mode === 'POSTMAN'
                  ? 'paste Postman collection JSON — becomes a '
                    + 'presence-level contract until a real spec exists'
                  : 'paste OpenAPI JSON…'}
                value={ing.spec_json}
                onChange={(e) => setIng({ ...ing,
                  spec_json: e.target.value })}
                style={{ width: '100%', ...mono, fontSize: 10 }} />)}
            {ing.mode === 'MANUAL' && (
              <div>
                {(ing.manual || [{ method: 'GET', path: '', summary: '',
                  qp: '' }]).map((e2, i) => (
                  <div key={i} style={{ display: 'flex', gap: 6,
                    marginBottom: 4 }}>
                    <select value={e2.method} style={{ ...inp, ...mono }}
                      onChange={(ev) => { const m2 = [...(ing.manual
                        || [e2])]; m2[i] = { ...e2,
                        method: ev.target.value };
                        setIng({ ...ing, manual: m2 }); }}>
                      {['GET', 'POST', 'PUT', 'DELETE'].map((m3) => (
                        <option key={m3}>{m3}</option>))}
                    </select>
                    <input style={{ ...inp, ...mono, flex: 1,
                      fontSize: 10.5 }}
                      placeholder="/accounts/{acctNo}/positions"
                      value={e2.path}
                      onChange={(ev) => { const m2 = [...(ing.manual
                        || [e2])]; m2[i] = { ...e2, path: ev.target.value };
                        setIng({ ...ing, manual: m2 }); }} />
                    <input style={{ ...inp, width: 170, fontSize: 10.5 }}
                      placeholder="summary" value={e2.summary}
                      onChange={(ev) => { const m2 = [...(ing.manual
                        || [e2])]; m2[i] = { ...e2,
                        summary: ev.target.value };
                        setIng({ ...ing, manual: m2 }); }} />
                    <input style={{ ...inp, ...mono, width: 150,
                      fontSize: 10.5 }}
                      placeholder="query,params" value={e2.qp}
                      onChange={(ev) => { const m2 = [...(ing.manual
                        || [e2])]; m2[i] = { ...e2, qp: ev.target.value };
                        setIng({ ...ing, manual: m2 }); }} />
                  </div>))}
                <Btn onClick={() => setIng({ ...ing,
                  manual: [...(ing.manual || []), { method: 'GET',
                    path: '', summary: '', qp: '' }] })}>+ endpoint</Btn>
              </div>)}
            {ing.err && <div style={{ color: T.danger, fontSize: 11 }}>
              {ing.err}</div>}
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <Btn primary onClick={ingest}>Ingest</Btn>
              <Btn onClick={() => setIng(null)}>Cancel</Btn>
            </div>
          </div>
        </Panel>)}
    </div>);
}

/* ====================== COLLECTION BUILDER ====================== */
function BuilderTab({ sys }) {
  const [colls, setColls] = useState([]);
  const [schedEdit, setSchedEdit] = useState({});
  const [reqs, setReqs] = useState([]);
  const [picked, setPicked] = useState({});
  const [name, setName] = useState('Ops · Parallel-Run Daily Checks');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    api.aconCollections().then(async (d) => {
      const cs = d.collections || [];
      setColls(cs);
      const all = [];
      for (const c of cs) {
        const r = await api.aconCollRequests(c.coll_id);
        (r.requests || []).forEach((x) => all.push({ ...x,
          coll: c.name, provider_system: c.provider_system }));
      }
      setReqs(all);
    });
  }, []);
  const ids = Object.keys(picked).filter((k) => picked[k]);
  const create = () => {
    api.aconBuildCollection({ name, req_ids: ids })
      .then((r) => setMsg(r.ok ? `created ✓ (${ids.length} requests)`
        : r.error));
  };
  const exportPm = () => {
    api.aconBuildCollection({ name, req_ids: ids }).then((r) => {
      if (!r.ok) { setMsg(r.error); return; }
      api.aconExportPostman(r.coll_id).then((pm) => {
        const blob = new Blob([JSON.stringify(pm, null, 2)],
          { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${name.replace(/\W+/g, '_')}.postman_collection.json`;
        a.click();
        setMsg('exported ✓ — secrets are never included');
      });
    });
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px',
      gap: 12 }}>
      <Panel title="Pick endpoints · from every collection"
        hint="contract warnings surface here">
        {reqs.filter((r) => sysMatch(sys || 'ALL', r.provider_system)).map((r) => (
          <div key={r.req_id} style={{ display: 'flex', gap: 8,
            padding: '5px 13px', borderBottom: `1px solid ${T.panel2}`,
            alignItems: 'center' }}>
            <input type="checkbox" checked={!!picked[r.req_id]}
              onChange={(e) => setPicked({ ...picked,
                [r.req_id]: e.target.checked })} />
            <Chip tone={mchip(r.method)}>{r.method}</Chip>
            <span style={{ ...mono, fontSize: 10.5 }}>{r.name}</span>
            <span style={{ marginLeft: 'auto', fontSize: 9.5,
              color: T.sub }}>{r.coll}</span>
          </div>))}
      </Panel>
      <div>
      <Panel title={`New collection · ${ids.length} picked`}>
        <div style={{ padding: '10px 13px', display: 'flex',
          flexDirection: 'column', gap: 8 }}>
          <Lbl>Collection name</Lbl>
          <input style={inp} value={name}
            onChange={(e) => setName(e.target.value)} />
          <Btn primary onClick={create} disabled={!ids.length}>
            Create in Console</Btn>
          <Btn onClick={exportPm} disabled={!ids.length}>
            ⬇ Export .postman_collection.json</Btn>
          <span style={{ fontSize: 10.5, color: msg.includes('✓')
            ? T.success : T.danger }}>{msg}</span>
          <span style={{ fontSize: 10, color: T.sub }}>
            Exports carry variables and auth structure only — secrets stay
            in CP 360.</span>
        </div>
      </Panel>
      <Panel title="Manage collections"
        hint="schedule feeds the CronJob runner · AUTO are contract-owned">
        {colls.map((c) => (
          <div key={c.coll_id} style={{ display: 'flex', gap: 7,
            padding: '6px 12px', fontSize: 11.5,
            borderBottom: `1px solid ${T.panel2}`,
            alignItems: 'center' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis',
              whiteSpace: 'nowrap', maxWidth: 130 }}>{c.name}</span>
            <Chip tone="grey">{c.source}</Chip>
            <input style={{ ...inp, ...mono, width: 78, height: 24,
              fontSize: 10 }} placeholder="tag"
              value={schedEdit[c.coll_id] ?? c.schedule_tag ?? ''}
              onChange={(e) => setSchedEdit({ ...schedEdit,
                [c.coll_id]: e.target.value })} />
            <Btn onClick={() => api.aconSetSchedule(c.coll_id,
              schedEdit[c.coll_id] ?? c.schedule_tag ?? '')
              .then(() => setMsg('schedule saved ✓'))}>set</Btn>
            {c.source !== 'AUTO' && (
              <Btn onClick={() => {
                if (window.confirm(`Delete collection ${c.name}?`)) {
                  api.aconDeleteCollection(c.coll_id).then(() =>
                    api.aconCollections().then((d) =>
                      setColls(d.collections || [])));
                }
              }}>✕</Btn>)}
          </div>))}
      </Panel>
      </div>
    </div>);
}

/* ========================= FLOW BUILDER ========================= */
const EMPTY_STEP = { name: '', method: 'GET', url: '', params: {},
  foreach: '', extract: {} };
function FlowBuilderTab({ envId }) {
  const [flows, setFlows] = useState([]);
  const [f, setF] = useState(null);
  const [test, setTest] = useState(null);
  const [msg, setMsg] = useState('');
  const refresh = () => api.aconFlows().then((d) => setFlows(d.flows || []));
  useEffect(() => { refresh(); }, []);
  const newFlow = () => setF({ name: '', description: '', tile_icon: '🧾',
    inputs: [{ name: 'officeCode', label: 'Office code', example: 'NY27' }],
    steps: [{ ...EMPTY_STEP }], published: 'N' });
  const setStep = (i, k, v) => {
    const st = [...f.steps]; st[i] = { ...st[i], [k]: v };
    setF({ ...f, steps: st });
  };
  const save = (publish) => {
    api.aconSaveFlow({ ...f, published: publish ? 'Y' : f.published,
      reviewed: f.reviewed || 'N' })
      .then((r) => {
        setMsg(r.ok ? (r.note ? `saved — ${r.note}`
          : publish ? 'published ✓' : 'saved ✓') : r.error);
        if (r.ok) { setF({ ...f, flow_id: r.flow_id,
          published: publish ? 'Y' : f.published }); refresh(); }
      });
  };
  const testRun = () => {
    const inputs = {};
    (f.inputs || []).forEach((x) => { inputs[x.name] = x.example || ''; });
    api.aconSaveFlow(f).then((r) => {
      if (!r.ok) { setMsg(r.error); return; }
      setF({ ...f, flow_id: r.flow_id });
      setTest({ running: true });
      api.aconFlowRun(r.flow_id, { env_id: envId, inputs, sample: true })
        .then(setTest);
    });
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px',
      gap: 12 }}>
      <div>
        <Panel title="Your services"
          right={<Btn primary onClick={newFlow}>+ Build a new service</Btn>}>
          {flows.map((x) => (
            <div key={x.flow_id} style={{ display: 'flex', gap: 8,
              padding: '7px 13px', borderBottom: `1px solid ${T.panel2}`,
              alignItems: 'center', cursor: 'pointer' }}
              onClick={() => { setF(x); setTest(null); setMsg(''); }}>
              <span>{x.tile_icon}</span><b style={{ fontSize: 12 }}>
                {x.name}</b>
              <Chip tone={x.published === 'Y' ? 'green' : 'grey'}>
                {x.published === 'Y' ? 'PUBLISHED' : 'DRAFT'}</Chip>
            </div>))}
        </Panel>
        {f && (
          <Panel title="Service definition"
            hint="draft until published · POST/PUT steps need review">
            <div style={{ padding: '10px 13px' }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input style={{ ...inp, flex: 1 }}
                  placeholder="Service name" value={f.name}
                  onChange={(e) => setF({ ...f, name: e.target.value })} />
                <input style={{ ...inp, width: 46, textAlign: 'center' }}
                  value={f.tile_icon} onChange={(e) => setF({ ...f,
                    tile_icon: e.target.value })} />
              </div>
              <input style={{ ...inp, width: '100%', marginBottom: 8 }}
                placeholder="What it answers (shown on the tile)"
                value={f.description || ''}
                onChange={(e) => setF({ ...f,
                  description: e.target.value })} />
              <Lbl>Asks the user for</Lbl>
              {(f.inputs || []).map((x, i) => (
                <div key={i} style={{ display: 'flex', gap: 6,
                  marginBottom: 4 }}>
                  <input style={{ ...inp, ...mono, width: 130 }}
                    placeholder="name" value={x.name}
                    onChange={(e) => { const v = [...f.inputs];
                      v[i] = { ...x, name: e.target.value };
                      setF({ ...f, inputs: v }); }} />
                  <input style={{ ...inp, width: 160 }} placeholder="label"
                    value={x.label || ''}
                    onChange={(e) => { const v = [...f.inputs];
                      v[i] = { ...x, label: e.target.value };
                      setF({ ...f, inputs: v }); }} />
                  <input style={{ ...inp, ...mono, width: 110 }}
                    placeholder="example" value={x.example || ''}
                    onChange={(e) => { const v = [...f.inputs];
                      v[i] = { ...x, example: e.target.value };
                      setF({ ...f, inputs: v }); }} />
                </div>))}
              <Btn onClick={() => setF({ ...f, inputs: [...(f.inputs || []),
                { name: '', label: '' }] })}>+ input</Btn>

              {(f.steps || []).map((s, i) => (
                <div key={i} style={{ border: `1px solid ${T.panel2}`,
                  borderRadius: 3, padding: '8px 10px', margin: '9px 0' }}>
                  <div style={{ display: 'flex', gap: 7,
                    alignItems: 'center', marginBottom: 5 }}>
                    <Chip tone="grey">STEP {i + 1}</Chip>
                    <input style={{ ...inp, flex: 1 }}
                      placeholder="what this step does" value={s.name}
                      onChange={(e) => setStep(i, 'name', e.target.value)} />
                    <Btn onClick={() => setF({ ...f, steps:
                      f.steps.filter((_, j) => j !== i) })}>✕</Btn>
                  </div>
                  {!s.present ? (
                    <>
                      <div style={{ display: 'flex', gap: 6,
                        marginBottom: 4 }}>
                        <select value={s.method} style={{ ...inp, ...mono }}
                          onChange={(e) => setStep(i, 'method',
                            e.target.value)}>
                          {['GET', 'POST'].map((m) => (
                            <option key={m}>{m}</option>))}
                        </select>
                        <input style={{ ...inp, ...mono, flex: 1,
                          fontSize: 10.5 }}
                          placeholder="{{baseUrl}}/accounts/{{each.accountList}}?include=restrictions"
                          value={s.url}
                          onChange={(e) => setStep(i, 'url',
                            e.target.value)} />
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input style={{ ...inp, ...mono, width: 200,
                          fontSize: 10.5 }}
                          placeholder="runs per item of… (e.g. accountList)"
                          value={s.foreach || ''}
                          onChange={(e) => setStep(i, 'foreach',
                            e.target.value)} />
                        <input style={{ ...inp, ...mono, flex: 1,
                          fontSize: 10.5 }}
                          placeholder='keep: {"accountList":"accounts[].accountId"}'
                          value={typeof s.extract === 'string' ? s.extract
                            : JSON.stringify(s.extract || {})}
                          onChange={(e) => {
                            let v = e.target.value;
                            try { v = JSON.parse(e.target.value); }
                            catch (err) { /* keep typing */ }
                            setStep(i, 'extract', v);
                          }} />
                      </div>
                    </>) : (
                    <input style={{ ...inp, ...mono, width: '100%',
                      fontSize: 10.5 }}
                      value={JSON.stringify(s.present)}
                      onChange={(e) => {
                        try { setStep(i, 'present',
                          JSON.parse(e.target.value)); }
                        catch (err) { /* keep typing */ }
                      }} />)}
                </div>))}
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn onClick={() => setF({ ...f, steps: [...f.steps,
                  { ...EMPTY_STEP }] })}>+ API step</Btn>
                <Btn onClick={() => setF({ ...f, steps: [...f.steps,
                  { name: 'Shape the answer', present: { type: 'table',
                    zip: true, columns: [], summary: '' } }] })}>
                  + present step</Btn>
                <span style={{ flex: 1 }} />
                <label style={{ fontSize: 10.5, display: 'flex', gap: 4,
                  alignItems: 'center' }}>
                  <input type="checkbox" checked={f.reviewed === 'Y'}
                    onChange={(e) => setF({ ...f, reviewed:
                      e.target.checked ? 'Y' : 'N' })} />
                  reviewer sign-off obtained</label>
                <Btn onClick={testRun}>▶ Test (sampled)</Btn>
                <Btn onClick={() => save(false)}>Save draft</Btn>
                <Btn primary onClick={() => save(true)}>Publish</Btn>
              </div>
              <div style={{ fontSize: 10.5, marginTop: 5,
                color: msg.includes('✓') ? T.success : T.danger }}>
                {msg}</div>
            </div>
          </Panel>)}
      </div>
      <div>
        {test && (
          <Panel title="Test run" hint="sampled · fan-out capped at 50">
            {test.running && <div style={{ padding: '9px 12px',
              fontSize: 11.5, color: T.sub }}>running…</div>}
            {(test.report || []).map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 7,
                padding: '5px 12px', fontSize: 11.5,
                borderBottom: `1px solid ${T.panel2}` }}>
                <Chip tone={s.ok ? 'green' : 'red'}>{s.ok ? '✓' : '✗'}</Chip>
                <span>{s.step}</span>
                <span style={{ color: T.sub }}>{s.note}</span>
              </div>))}
            {test.available && (
              <>
                <div style={{ padding: '7px 12px 3px', fontSize: 10,
                  textTransform: 'uppercase', color: T.sub,
                  fontWeight: 700 }}>Available values (for next steps)</div>
                {Object.entries(test.available).map(([k, v]) => (
                  <div key={k} style={{ padding: '3px 12px', ...mono,
                    fontSize: 10.5 }}>
                    <b style={{ color: T.accent }}>{k}</b>
                    <span style={{ color: T.sub }}> · {String(v)}</span>
                  </div>))}
              </>)}
            {test.error && <div style={{ padding: '8px 12px',
              color: T.danger, fontSize: 11.5 }}>{test.error}</div>}
          </Panel>)}
        <Panel title="How it works">
          <div style={{ padding: '9px 12px', fontSize: 11,
            color: T.sub, lineHeight: 1.6 }}>
            Use <b style={{ ...mono, fontSize: 10 }}>
              {'{{input.name}}'}</b> for user inputs,{' '}
            <b style={{ ...mono, fontSize: 10 }}>{'{{each.list}}'}</b>{' '}
            inside a fan-out step, and keep values with paths like{' '}
            <b style={{ ...mono, fontSize: 10 }}>
              accounts[].accountId</b>. Published flows appear as Guided
            tiles, run with masking + evidence, and are flagged if any
            underlying contract drifts.
          </div>
        </Panel>
      </div>
    </div>);
}


/* ======================== CATALOG ADMIN ======================== */
function AdminTab({ goIngest }) {
  const [systems, setSystems] = useState([]);
  const [code, setCode] = useState(null);
  const [d, setD] = useState(null);
  const [msg, setMsg] = useState('');
  const [envRes, setEnvRes] = useState({});
  useEffect(() => {
    api.aconSystems().then((r) => {
      setSystems(r.systems || []);
      if (!code && r.systems?.length) setCode(r.systems[0].system_code);
    });
  }, []);
  useEffect(() => {
    if (code) api.aconAdminSystem(code).then(setD);
  }, [code]);
  const M = d?.metrics || {};
  const cards = [[M.contracts, 'Contracts'], [M.endpoints, 'Endpoints'],
    [M.collections, 'Collections'], [M.environments, 'Environments'],
    [M.drift, 'Open drift'],
    [M.pass_rate != null ? `${M.pass_rate}%` : '—', '7-day pass']];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '270px 1fr',
      gap: 12 }}>
      <Panel title="Systems">
        {systems.map((x) => (
          <div key={x.system_code} onClick={() => setCode(x.system_code)}
            style={{ padding: '9px 13px', cursor: 'pointer',
              borderBottom: `1px solid ${T.panel2}`,
              background: code === x.system_code ? T.infoBg : undefined,
              borderLeft: code === x.system_code
                ? `3px solid ${T.accent}` : '3px solid transparent' }}>
            <div style={{ display: 'flex', gap: 7,
              alignItems: 'center' }}>
              <b style={{ fontSize: 12.5 }}>{x.system_code}</b>
              <Chip tone={x.status === 'ONBOARDED' ? 'green' : 'grey'}>
                {x.status}</Chip>
            </div>
            <div style={{ fontSize: 10.5, color: T.sub }}>
              {x.display_name} · {x.n_contracts || 0} contract(s)</div>
          </div>))}
      </Panel>
      {d && !d.error && (
        <div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center',
            marginBottom: 10 }}>
            <h2 style={{ fontSize: 15, margin: 0 }}>
              {d.system.system_code} — {d.system.display_name}</h2>
            <Chip tone={d.system.status === 'ONBOARDED'
              ? 'green' : 'grey'}>{d.system.status}</Chip>
            <Chip tone="grey">{d.system.parent_class}</Chip>
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 7 }}>
              <Btn primary onClick={() => goIngest(code)}>
                ⬆ Ingest now</Btn>
              <Btn onClick={() => api.aconRunIngestion(code).then(() => {
                setMsg('sources running — refresh shortly');
                setTimeout(() => api.aconAdminSystem(code).then(setD),
                  4000);
              })}>▶ Run sources</Btn>
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            {cards.map(([v, l]) => (
              <div key={l} style={{ background: T.panel,
                border: `1px solid ${T.border}`, borderRadius: 3,
                padding: '8px 13px', minWidth: 100 }}>
                <div style={{ fontSize: 19, fontWeight: 700,
                  color: l === 'Open drift' && v > 0
                    ? T.danger : T.navy }}>{v ?? 0}</div>
                <div style={{ fontSize: 9, textTransform: 'uppercase',
                  letterSpacing: '.05em', color: T.sub,
                  fontWeight: 700 }}>{l}</div>
              </div>))}
          </div>
          {msg && <div style={{ fontSize: 11, color: T.success,
            marginBottom: 8 }}>{msg}</div>}
          {d.contracts.some((c) => c.status === 'DRIFT') && (
            <Panel title="Health & attention"
              hint="unacknowledged drift — acknowledge once triaged">
              {d.contracts.filter((c) => c.status === 'DRIFT').map((c) => (
                <div key={c.contract_id} style={{ display: 'flex', gap: 8,
                  padding: '6px 13px', fontSize: 11.5,
                  borderBottom: `1px solid ${T.panel2}`,
                  alignItems: 'center' }}>
                  <Chip tone="red">DRIFT</Chip>
                  <b>{c.api_name}</b>
                  <span style={{ ...mono, fontSize: 10.5 }}>{c.version}</span>
                  <span style={{ marginLeft: 'auto' }}>
                    <Btn onClick={() => api.aconAckDrift(c.contract_id)
                      .then(() => api.aconAdminSystem(code).then(setD))}>
                      Acknowledge</Btn></span>
                </div>))}
            </Panel>)}
          <Panel title="Contracts">
            {d.contracts.map((c) => (
              <div key={c.contract_id} style={{ display: 'flex', gap: 8,
                padding: '6px 13px', fontSize: 12,
                borderBottom: `1px solid ${T.panel2}`,
                alignItems: 'center' }}>
                <b>{c.api_name}</b>
                <span style={{ ...mono, fontSize: 11 }}>{c.version}</span>
                <Chip tone={c.status === 'CURRENT' ? 'green'
                  : c.status === 'DRIFT' ? 'red' : 'grey'}>
                  {c.status}</Chip>
                <span style={{ marginLeft: 'auto', fontSize: 10.5,
                  color: T.sub }}>{c.ingested_at}</span>
                {c.status !== 'RETIRED' && (
                  <Btn onClick={() => {
                    if (window.confirm(`Retire ${c.api_name} ${c.version}?`)) {
                      api.aconRetireContract(c.contract_id)
                        .then(() => api.aconAdminSystem(code).then(setD));
                    }
                  }}>retire</Btn>)}
              </div>))}
            {!d.contracts.length && <div style={{ padding: '9px 13px',
              fontSize: 11.5, color: T.sub }}>No contracts yet — use
              Ingest now to bring the first catalog in.</div>}
          </Panel>
          <Panel title="Ingestion sources">
            {d.sources.map((x) => (
              <div key={x.source_id} style={{ display: 'flex', gap: 8,
                padding: '5px 13px', fontSize: 11,
                borderBottom: `1px solid ${T.panel2}`,
                alignItems: 'center' }}>
                <Chip tone="grey">{x.source_type}</Chip>
                <span style={{ ...mono, fontSize: 9.5, maxWidth: 380,
                  overflow: 'hidden', textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap' }}>{x.location}</span>
                {x.enabled !== 'Y' && <Chip tone="grey">disabled</Chip>}
                <Btn onClick={() => api.aconSetSourceEnabled(
                  x.source_id, x.enabled === 'Y' ? 'N' : 'Y')
                  .then(() => api.aconAdminSystem(code).then(setD))}>
                  {x.enabled === 'Y' ? 'disable' : 'enable'}</Btn>
                <span style={{ marginLeft: 'auto', fontSize: 10,
                  color: (x.last_result || '').startsWith('FAILED')
                    ? T.danger : T.sub }}>
                  {x.last_run_at || 'never'} · {x.last_result || '—'}
                </span>
              </div>))}
            {!d.sources.length && <div style={{ padding: '8px 13px',
              fontSize: 11, color: T.sub }}>No registered sources — this
              system ingests interactively only.</div>}
          </Panel>
          <div style={{ display: 'grid',
            gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Panel title="Environments">
              {d.environments.map((e) => (
                <div key={e.env_id} style={{ display: 'flex', gap: 8,
                  padding: '6px 13px', fontSize: 12,
                  borderBottom: `1px solid ${T.panel2}`,
                  alignItems: 'center' }}>
                  <b>{e.name}</b>
                  {envRes[e.env_id] && (
                    <Chip tone={envRes[e.env_id].ok ? 'green' : 'red'}>
                      {envRes[e.env_id].ok
                        ? `reachable · ${envRes[e.env_id].elapsed_ms}ms`
                        : 'unreachable'}</Chip>)}
                  <span style={{ marginLeft: 'auto' }}>
                    <Btn onClick={() => api.aconEnvTest(e.env_id)
                      .then((r) => setEnvRes({ ...envRes,
                        [e.env_id]: r }))}>test</Btn></span>
                </div>))}
              {!d.environments.length && <div style={{
                padding: '8px 13px', fontSize: 11, color: T.sub }}>
                No environments tagged to this system yet.</div>}
            </Panel>
            <Panel title="Collections">
              {d.collections.map((c) => (
                <div key={c.coll_id} style={{ display: 'flex', gap: 8,
                  padding: '6px 13px', fontSize: 12,
                  borderBottom: `1px solid ${T.panel2}` }}>
                  <span>{c.name}</span>
                  <Chip tone="grey">{c.source} · {c.n_requests}</Chip>
                </div>))}
            </Panel>
          </div>
        </div>)}
    </div>);
}

/* ============================ SHELL ============================ */
const TABS = [['guided', '🧭 Guided'], ['console', '⌘ Console']];
const ADMIN_TABS = [['overview', '🗂 Overview'],
  ['contracts', '📜 Contracts & Ingestion'],
  ['env', '⚙ Environments & Tests'], ['builder', '🧺 Collection Builder'],
  ['flows', '🛠 Flow Builder']];

export default function Api360Console({ t }) {
  T = { infoBg: '#e0f5fd', info: '#0091bf', warningBg: '#fae5d3',
    mono: "'Roboto Mono', monospace", panel2: '#dfe6e9',
    navy: '#10193b', ...t };
  const [tab, setTab] = useState('guided');
  const [envs, setEnvs] = useState([]);
  const [envId, setEnvId] = useState('');
  const [sysParent, setSysParent] = useState('ALL'); // ALL|SEI|NON-SEI
  const [sysChild, setSysChild] = useState('ALL');   // within NON-SEI
  const [systems, setSystems] = useState([]);
  useEffect(() => {
    api.aconSystems().then((d) => {
      const ss = d.systems || [];
      setSystems(ss);
      SEI_SET = new Set(ss.filter((x) => x.parent_class === 'SEI')
        .map((x) => x.system_code));
      if (!SEI_SET.size) SEI_SET = new Set(['SEI']);
    });
  }, []);
  const nonSei = systems.filter((x) => x.parent_class !== 'SEI');
  const sys = sysParent === 'NON-SEI'
    ? (sysChild === 'ALL' ? 'NON-SEI' : sysChild) : sysParent;
  const refreshEnvs = () => api.aconEnvironments().then((d) => {
    setEnvs(d.environments || []);
    if (!envId && d.environments?.length) {
      setEnvId(d.environments[0].env_id);
    }
  });
  useEffect(() => { refreshEnvs(); }, []);
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10,
        marginBottom: 4 }}>
        <h1 style={{ fontSize: 19, fontWeight: 500, margin: 0 }}>
          API 360 · Console</h1>
        <span style={{ marginLeft: 'auto', fontSize: 11, color: T.sub }}>
          Environment</span>
        <select value={envId} onChange={(e) => setEnvId(e.target.value)}
          style={{ height: 26, fontSize: 11.5 }}>
          {envs.filter((e) => sysMatch(sys, e.provider_system)).map((e) => (
            <option key={e.env_id} value={e.env_id}>{e.name}</option>))}
        </select>
      </div>
      <div style={{ color: T.sub, fontSize: 12.5, marginBottom: 8 }}>
        Guided answers for the business · a full console for engineers ·
        one contract-validated, PII-masked, evidence-logged platform</div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center',
        marginBottom: 10 }}>
        <div style={{ display: 'inline-flex', background: '#e8edf0',
          border: `1px solid ${T.border}`, borderRadius: 999,
          padding: 2 }}>
          {['ALL', 'SEI', 'NON-SEI'].map((x) => (
            <span key={x}
              onClick={() => { setSysParent(x); setSysChild('ALL'); }}
              style={{ padding: '4px 16px', fontSize: 11.5,
                borderRadius: 999, cursor: 'pointer',
                background: sysParent === x ? T.navy : 'transparent',
                color: sysParent === x ? '#fff' : T.sub,
                fontWeight: sysParent === x ? 600 : 400 }}>
              {x === 'ALL' ? 'All' : x === 'SEI' ? 'SEI' : 'Non-SEI'}
            </span>))}
        </div>
        {sysParent === 'NON-SEI' && (
          <select value={sysChild}
            onChange={(e) => setSysChild(e.target.value)}
            style={{ height: 28, fontSize: 11.5, borderRadius: 999,
              border: `1px solid ${T.border}`, padding: '0 12px',
              background: '#fff', color: T.navy }}>
            <option value="ALL">All non-SEI systems</option>
            {nonSei.map((x) => (
              <option key={x.system_code} value={x.system_code}
                disabled={x.status === 'PLANNED'}>
                {x.system_code}
                {x.display_name ? ` — ${x.display_name}` : ''}
                {x.status === 'PLANNED' ? ' (planned)' : ''}
              </option>))}
          </select>)}
      </div>
      <div style={{ display: 'flex', gap: 4, borderBottom:
        `1px solid ${T.border}`, marginBottom: 12 }}>
        {TABS.map(([k, label]) => (
          <div key={k} onClick={() => setTab(k)}
            style={{ padding: '7px 15px', fontSize: 12.5, cursor: 'pointer',
              borderBottom: tab === k ? `2px solid ${T.pop || '#31bced'}`
                : '2px solid transparent',
              fontWeight: tab === k ? 700 : 400,
              color: tab === k ? T.navy : T.sub }}>{label}</div>))}
      </div>
      {tab === 'guided' && <GuidedTab envId={envId} />}
      {tab === 'console' && <ConsoleTab envId={envId} sys={sys} />}
    </div>);
}



function DriftBadge() {
  const [n, setN] = useState(0);
  useEffect(() => {
    api.aconDriftUnread().then((d) => setN(d.unread || 0));
  }, []);
  if (!n) return null;
  return (
    <span style={{ background: '#c1113a', color: '#fff', fontSize: 10.5,
      fontWeight: 700, borderRadius: 999, padding: '2px 9px' }}>
      {n} unacknowledged drift</span>);
}

/* =================== API CATALOG ADMIN (Admin nav screen) =================== */
export function ApiCatalogAdmin({ t }) {
  T = { infoBg: '#e0f5fd', info: '#0091bf', warningBg: '#fae5d3',
    mono: "'Roboto Mono', monospace", panel2: '#dfe6e9',
    navy: '#10193b', ...t };
  const [tab, setTab] = useState('overview');
  const [ingestSys, setIngestSys] = useState(null);
  const [envs, setEnvs] = useState([]);
  const [envId, setEnvId] = useState('');
  const refreshEnvs = () => api.aconEnvironments().then((d) => {
    setEnvs(d.environments || []);
    if (!envId && d.environments?.length) {
      setEnvId(d.environments[0].env_id);
    }
  });
  useEffect(() => { refreshEnvs(); }, []);
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10,
        marginBottom: 4 }}>
        <h1 style={{ fontSize: 19, fontWeight: 500, margin: 0 }}>
          API Catalog Admin</h1>
        <DriftBadge />
        {tab === 'flows' && (
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 8,
            alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: T.sub }}>Environment</span>
            <select value={envId}
              onChange={(e) => setEnvId(e.target.value)}
              style={{ height: 26, fontSize: 11.5 }}>
              {envs.map((e) => (
                <option key={e.env_id} value={e.env_id}>{e.name}</option>))}
            </select>
          </span>)}
      </div>
      <div style={{ color: T.sub, fontSize: 12.5, marginBottom: 10 }}>
        one home for everything that shapes the catalog — systems,
        contracts, ingestion, environments, collections, flows</div>
      <div style={{ display: 'flex', gap: 4, borderBottom:
        `1px solid ${T.border}`, marginBottom: 12 }}>
        {ADMIN_TABS.map(([k, label]) => (
          <div key={k} onClick={() => setTab(k)}
            style={{ padding: '7px 15px', fontSize: 12.5,
              cursor: 'pointer',
              borderBottom: tab === k ? `2px solid ${T.pop || '#31bced'}`
                : '2px solid transparent',
              fontWeight: tab === k ? 700 : 400,
              color: tab === k ? T.navy : T.sub }}>{label}</div>))}
      </div>
      {tab === 'overview' && <AdminTab goIngest={(c) => {
        setIngestSys(c); setTab('contracts'); }} />}
      {tab === 'contracts' && <ContractsTab sys="ALL"
        preSystem={ingestSys} />}
      {tab === 'env' && <EnvTab envs={envs} refresh={refreshEnvs} />}
      {tab === 'builder' && <BuilderTab sys="ALL" />}
      {tab === 'flows' && <FlowBuilderTab envId={envId} />}
    </div>);
}
