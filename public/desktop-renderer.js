// @ts-nocheck
// This classic renderer contains deliberate final overrides for backward compatibility.
const $ = (s) => document.querySelector(s);
const app = $('#app');
const DEFAULT_CONNECTION = window.__DEX_CONFIG__ || { url: 'https://bxbpuqzrbvkfrmwohqwd.supabase.co', key: 'sb_publishable_2aAwawQ3-zBwZTu3lE6n6Q__-g2fWsN' };
const state = { connection: { ...DEFAULT_CONNECTION }, session: null, profile: null, role: '', data: {}, page: 'overview', busy: false };
const esc = (v) => String(v ?? '—').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
const money = (v) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(v || 0));
const date = (v) => v ? new Date(v).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const status = (v) => `<span class="badge ${String(v || '').toLowerCase().replaceAll(' ', '-')}">${esc(v || 'unknown')}</span>`;
function legacy_toast_1(message, kind = 'ok') { const node = document.createElement('div'); node.className = `toast ${kind}`; node.textContent = message; document.body.append(node); setTimeout(() => node.remove(), 4200); }
function loading(label = 'Loading live data…') { return `<div class="empty"><div class="spinner"></div>${label}</div>`; }
async function legacyRequest(path, options = {}) {
    const url = `${state.connection.url.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
    const headers = { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
        const body = await response.text();
        throw new Error(body || `Request failed (${response.status})`);
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
}
async function authenticate(email, password) {
    const url = `${state.connection.url.replace(/\/$/, '')}/auth/v1/token?grant_type=password`;
    const response = await fetch(url, { method: 'POST', headers: { apikey: state.connection.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (!response.ok)
        throw new Error('Sign-in failed. Check your credentials and backend connection.');
    state.session = await response.json();
    await window.dexAdmin.saveSession(state.session);
    await hydrateIdentity();
}
async function legacy_hydrateIdentity_1() {
    const uid = state.session.user.id;
    const [profiles, roles] = await Promise.all([
        request(`rest/v1/profiles?id=eq.${encodeURIComponent(uid)}&select=*`),
        request(`rest/v1/user_roles?user_id=eq.${encodeURIComponent(uid)}&select=*`)
    ]);
    state.profile = profiles?.[0] || { email: state.session.user.email, name: 'Administrator' };
    state.role = roles?.[0]?.role || '';
    if (state.role.toLowerCase() !== 'admin')
        throw new Error('This account is not an administrator.');
}
async function legacy_refreshData_1() {
    state.busy = true;
    render();
    const queries = {
        packages: 'rest/v1/cargo_packages?select=*&order=registered_at.desc&limit=250',
        employees: 'api/public/admin/employees',
        notifications: 'rest/v1/payment_notifications?select=*&order=uploaded_at.desc&limit=100',
        commissions: 'rest/v1/commissions?select=*&order=created_at.desc&limit=150',
        audits: 'rest/v1/audit_logs?select=*&order=timestamp.desc&limit=100',
        broadcasts: 'rest/v1/broadcast_messages?select=*&order=created_at.desc&limit=50'
    };
    const entries = await Promise.all(Object.entries(queries).map(async ([key, path]) => {
        try {
            const value = await request(path);
            return [key, key === 'employees' ? (value.employees || value || []) : (value || [])];
        }
        catch (e) {
            console.warn(key, e);
            return [key, []];
        }
    }));
    state.data = Object.fromEntries(entries);
    state.busy = false;
    render();
}
function navItem(id, icon, label) { return `<button class="nav ${state.page === id ? 'active' : ''}" data-page="${id}"><span>${icon}</span>${label}</button>`; }
function legacy_shell_1(content) { return `<div class="shell"><aside><div class="brand"><div class="mark">D</div><div><b>DEX</b><small>ADMIN CONSOLE</small></div></div><div class="workspace">OPERATIONS</div>${navItem('overview', '◫', 'Overview')}${navItem('shipments', '▣', 'Shipments')}${navItem('payments', '◉', 'Payments')}${navItem('staff', '♚', 'Staff & access')}${navItem('commissions', '◈', 'Commissions')}<div class="workspace">SYSTEM</div>${navItem('broadcasts', '◌', 'Announcements')}${navItem('audit', '◷', 'Audit trail')}<div class="side-bottom"><div class="admin-dot">${esc((state.profile?.name || 'A').slice(0, 1))}</div><div><b>${esc(state.profile?.name || 'Administrator')}</b><small>System administrator</small></div><button id="signout" title="Sign out">↪</button></div></aside><main><header><div><p class="eyebrow">DEX LOGISTICS / CONTROL CENTER</p><h1>${({ overview: 'Operations overview', shipments: 'Shipment control', payments: 'Payment queue', staff: 'Staff & access', commissions: 'Commission center', broadcasts: 'Announcements', audit: 'Audit trail' })[state.page]}</h1></div><div class="top-actions"><span class="live"><i></i> LIVE BACKEND</span><button class="secondary" id="refresh">↻ Refresh</button></div></header>${content}</main></div>`; }
function metric(label, value, detail, accent = 'blue') { return `<article class="metric ${accent}"><span>${label}</span><strong>${value}</strong><small>${detail}</small></article>`; }
function legacy_overview_1() { const p = state.data.packages || [], n = state.data.notifications || [], c = state.data.commissions || []; const collected = p.filter(x => ['collected', 'delivered'].includes((x.status || '').toLowerCase())).length, revenue = p.reduce((a, x) => a + Number(x.amount_due || 0), 0), pending = n.filter(x => x.status === 'pending').length; const recent = p.slice(0, 6); return `<section class="metrics">${metric('Total shipments', p.length, 'All time records', 'blue')}${metric('Collected', collected, `${p.length ? Math.round(collected / p.length * 100) : 0}% completion rate`, 'green')}${metric('Expected revenue', money(revenue), 'From loaded shipments', 'amber')}${metric('Payment review', pending, pending ? 'Needs attention' : 'All caught up', 'red')}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>Shipment flow</h2><p>Current operational distribution</p></div></div><div class="flow">${['received', 'in transit', 'arrived', 'cleared', 'collected'].map(s => { const count = p.filter(x => (x.status || '').toLowerCase() === s).length; return `<div><b>${count}</b><span>${s}</span><i style="width:${p.length ? Math.max(8, count / p.length * 100) : 8}%"></i></div>`; }).join('')}</div></article><article class="panel attention"><div class="panel-head"><div><h2>Action center</h2><p>Prioritize these items next</p></div></div><button class="action" data-goto="payments"><span>◉</span><div><b>${pending} payment notification${pending === 1 ? '' : 's'} awaiting review</b><small>Open payment queue</small></div>›</button><button class="action" data-goto="commissions"><span>◈</span><div><b>${c.filter(x => x.status === 'pending').length} pending commission${c.filter(x => x.status === 'pending').length === 1 ? '' : 's'}</b><small>Review employee earnings</small></div>›</button></article></section><section class="panel"><div class="panel-head"><div><h2>Recent shipments</h2><p>Latest records synchronised from the mobile backend</p></div><button class="text-btn" data-goto="shipments">View all →</button></div>${shipmentTable(recent)}</section>`; }
function legacy_shipmentTable_1(rows) { return rows.length ? `<div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Consignee</th><th>Route</th><th>Amount due</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.tracking_number)}</b></td><td>${esc(x.consignee_name || x.customers?.name)}</td><td>${esc(x.origin)} <span class="muted">→</span> ${esc(x.destination)}</td><td>${money(x.amount_due)}</td><td>${status(x.status)}</td><td><button class="row-btn" data-track="${esc(x.tracking_number)}">Manage</button></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">No shipments returned by the backend.</div>`; }
function legacy_shipments_1() { const rows = state.data.packages || []; return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search tracking number, consignee or phone"></div><button class="primary" id="new-shipment">+ Register shipment</button></section><section class="panel">${shipmentTable(rows)}</section>`; }
function legacy_payments_1() { const rows = state.data.notifications || []; return `<section class="panel"><div class="panel-head"><div><h2>Payment notifications</h2><p>Mobile payment evidence, STK results and allocations</p></div><span class="count">${rows.length} records</span></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Phone</th><th>Amount</th><th>Evidence</th><th>Received</th><th>Status</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.mpesa_receipt || x.notification_number || x.id)}</b></td><td>${esc(x.sender_phone)}</td><td>${money(x.amount)}</td><td>${esc(x.evidence_type)}</td><td>${date(x.uploaded_at || x.timestamp)}</td><td>${status(x.status)}</td></tr>`).join('')}</tbody></table></div></section>`; }
function legacy_staff_1() { const rows = state.data.employees || []; return `<section class="toolbar"><p class="muted">Manage access through the protected admin endpoint.</p><button class="primary" id="add-staff">+ Add team member</button></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Code</th><th>Role</th><th>Contact</th><th>Commission</th><th>Access</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.full_name)}</b><br><small>${esc(x.email)}</small></td><td>${esc(x.employee_code || x.id)}</td><td>${status(x.role)}</td><td>${esc(x.phone)}</td><td>${x.commission_percentage ?? 0}%</td><td><button class="toggle ${x.is_active ? 'on' : ''}" data-employee="${esc(x.id)}" data-active="${x.is_active}"><i></i>${x.is_active ? 'Active' : 'Inactive'}</button></td></tr>`).join('')}</tbody></table></div></section>`; }
function legacy_commissions_1() { const rows = state.data.commissions || []; return `<section class="panel"><div class="panel-head"><div><h2>Employee commissions</h2><p>Approve validated earnings and record payments.</p></div><span class="count">${money(rows.filter(x => x.status !== 'paid').reduce((a, x) => a + Number(x.amount || 0), 0))} outstanding</span></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Employee</th><th>Gross profit</th><th>Rate</th><th>Commission</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.reference || x.order_id)}</b></td><td>${esc(x.employee_id)}</td><td>${money(x.gross_profit)}</td><td>${Number(x.rate || 0)}%</td><td>${money(x.amount)}</td><td>${status(x.status)}</td><td>${x.status === 'pending' ? `<button class="row-btn approve" data-commission="${x.id}">Approve</button>` : x.status === 'approved' ? `<button class="row-btn paid" data-paid="${x.id}">Mark paid</button>` : '—'}</td></tr>`).join('')}</tbody></table></div></section>`; }
function legacy_broadcasts_1() { const rows = state.data.broadcasts || []; return `<section class="grid broadcast-grid"><article class="panel compose"><h2>Send announcement</h2><p>Broadcast a concise operational update to the target group.</p><form id="broadcast-form"><label>Audience<select name="target"><option value="all">All staff</option><option value="sales">Sales team</option><option value="operations">Operations</option></select></label><label>Message<textarea name="message" maxlength="500" placeholder="Write an important update…" required></textarea></label><button class="primary" type="submit">Send announcement →</button></form></article><article class="panel"><div class="panel-head"><div><h2>Recent announcements</h2><p>Distributed via the connected backend</p></div></div><div class="timeline">${rows.map(x => `<div><i></i><b>${esc(x.message)}</b><small>${esc(x.target)} · ${date(x.created_at || x.timestamp)}</small></div>`).join('') || '<div class="empty">No announcements yet.</div>'}</div></article></section>`; }
function audit() { const rows = state.data.audits || []; return `<section class="toolbar"><p class="muted">Immutable operational record from the backend.</p><button class="secondary" id="export-audit">⇩ Export CSV</button></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Time</th><th>Action</th><th>Actor</th><th>Details</th></tr></thead><tbody>${rows.map(x => `<tr><td>${date(x.timestamp)}</td><td>${status(x.action)}</td><td>${esc(x.actor)}</td><td>${esc(x.details)}</td></tr>`).join('')}</tbody></table></div></section>`; }
function legacy_render_1() { if (!state.session)
    return renderLogin(); const view = state.busy ? loading() : ({ overview, shipments, payments, staff, commissions, broadcasts, audit })[state.page](); app.innerHTML = shell(view); bind(); }
function legacyRenderLogin() { const configured = state.connection.url && state.connection.key; app.innerHTML = `<div class="login"><div class="login-art"><div class="orb"></div><div class="login-brand"><div class="mark">D</div><b>DEX</b><span>LOGISTICS CONTROL</span></div><h1>Move faster.<br><em>See everything.</em></h1><p>A focused operations workspace for the people keeping cargo moving.</p><div class="feature-list"><span>◉ Live backend data</span><span>◈ Role-protected actions</span><span>◷ Secure local session</span></div></div><div class="login-card"><p class="eyebrow">${configured ? 'ADMINISTRATOR SIGN IN' : 'CONNECT BACKEND'}</p><h2>${configured ? 'Welcome back' : 'One-time connection setup'}</h2><p>${configured ? 'Use your existing active DEX admin account.' : 'Use the same Supabase URL and publishable key as the mobile app.'}</p>${configured ? `<form id="login-form"><label>Email<input required type="email" name="email" placeholder="admin@company.com"></label><label>Password<input required type="password" name="password" placeholder="••••••••"></label><button class="primary wide">Sign in to console →</button></form><button class="link-btn" id="change-connection">Change backend connection</button>` : `<form id="setup-form"><label>Supabase project URL<input required type="url" name="url" placeholder="https://your-project.supabase.co"></label><label>Publishable / anon key<input required name="key" placeholder="sb_publishable_…"></label><button class="primary wide">Save and continue →</button></form>`}</div></div>`; $('#login-form')?.addEventListener('submit', async (e) => { e.preventDefault(); const f = new FormData(e.target); try {
    e.target.querySelector('button').textContent = 'Signing in…';
    await authenticate(f.get('email'), f.get('password'));
    await refreshData();
}
catch (err) {
    toast(err.message, 'error');
    e.target.querySelector('button').textContent = 'Sign in to console →';
} }); $('#setup-form')?.addEventListener('submit', async (e) => { e.preventDefault(); state.connection = Object.fromEntries(new FormData(e.target)); await window.dexAdmin.saveConnection(state.connection); renderLogin(); }); $('#change-connection')?.addEventListener('click', async () => { state.connection = {}; await window.dexAdmin.saveConnection({}); renderLogin(); }); }
function legacy_bind_1() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#shipment-search')?.addEventListener('input', e => { const q = e.target.value.toLowerCase(); document.querySelectorAll('tbody tr').forEach(row => row.hidden = !row.textContent.toLowerCase().includes(q)); }); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); $('#add-staff')?.addEventListener('click', addStaff); $('#new-shipment')?.addEventListener('click', () => toast('Shipment registration remains available in the mobile receiving workflow.', 'error')); }
async function legacy_setEmployee_1(id, is_active) { try {
    await request('api/public/admin/employees', { method: 'PATCH', body: JSON.stringify({ employee_id: id, is_active }) });
    toast(`Account ${is_active ? 'activated' : 'deactivated'}.`);
    await refreshData();
}
catch (e) {
    toast(`Access update failed: ${e.message}`, 'error');
} }
async function legacy_commission_1(id, rpc) { try {
    await request(`rest/v1/rpc/${rpc}`, { method: 'POST', body: JSON.stringify({ commission_id: id }) });
    toast(rpc === 'approve_commission' ? 'Commission approved.' : 'Commission marked paid.');
    await refreshData();
}
catch (e) {
    toast(`Action failed: ${e.message}`, 'error');
} }
async function sendBroadcast(e) { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try {
    const now = new Date().toISOString(), suffix = (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`).replace(/-/g, '').slice(0, 12), id = `BC-${Date.now()}-${suffix}`;
    await request('rest/v1/broadcast_messages', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ id, message: String(f.message || '').trim(), target: String(f.target || 'all'), sender: state.profile?.full_name || state.profile?.name || state.session?.user?.email || 'Admin', timestamp: now, created_at: now }) });
    toast('Announcement sent.');
    e.target.reset();
    await refreshData();
}
catch (err) {
    toast(`Could not send: ${err.message}`, 'error');
} }
function exportAudit() { const rows = state.data.audits || []; const csv = ['Time,Action,Actor,Details', ...rows.map(x => [x.timestamp, x.action, x.actor, x.details].map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','))].join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `dex-audit-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href); }
function legacy_openShipment_1(track) { const p = (state.data.packages || []).find(x => x.tracking_number === track); if (p)
    toast(`${track}: ${p.status} · ${money(p.amount_due)}`); }
function addStaff() { toast('Use the mobile admin workflow to create staff accounts; this keeps account provisioning behind the existing protected endpoint.', 'error'); }
function renderLogin() {
    app.innerHTML = `<div class="login"><div class="login-art"><div class="orb"></div><div class="login-brand"><img style="width:240px;border-radius:12px" src="assets/dex-logo.png" alt="DEX Logistics"></div><h1>Move faster.<br><em>See everything.</em></h1><p>A focused operations workspace for the people keeping DEX Logistics cargo moving.</p><div class="feature-list"><span>◉ Live backend data</span><span>◈ Role-protected actions</span><span>◷ Secure local session</span></div></div><div class="login-card"><img style="width:96px;border-radius:10px;margin-bottom:18px" src="assets/dex-logo.png" alt="DEX Logistics"><p class="eyebrow">DEX ADMIN</p><h2>Welcome back</h2><p>Sign in with your active DEX administrator account.</p><form id="login-form"><label>Email<input required type="email" name="email" placeholder="admin@dexcargo.com"></label><label>Password<div class="password-field"><input required type="password" name="password" placeholder="••••••••" autocomplete="current-password"><button class="password-toggle" type="button" aria-label="Show password" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="2.5"></circle></svg></button></div></label><button class="primary wide">Sign in to console →</button></form></div></div>`;
    const password = document.querySelector('#login-form input[name="password"]');
    const passwordToggle = document.querySelector('#login-form .password-toggle');
    passwordToggle?.addEventListener('click', () => {
        const visible = password.type === 'text';
        password.type = visible ? 'password' : 'text';
        passwordToggle.setAttribute('aria-label', visible ? 'Show password' : 'Hide password');
        passwordToggle.setAttribute('aria-pressed', String(!visible));
    });
    $('#login-form').addEventListener('submit', async (e) => { e.preventDefault(); const f = new FormData(e.target); try {
        await authenticate(f.get('email'), f.get('password'));
        await refreshData();
    }
    catch (err) {
        toast(err.message, 'error');
    } });
}
async function request(path, options = {}, retried = false) {
    const url = `${state.connection.url.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
    const headers = { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401 && !retried && state.session.refresh_token) {
        const refresh = await fetch(`${state.connection.url}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: state.connection.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: state.session.refresh_token }) });
        if (refresh.ok) {
            state.session = await refresh.json();
            await window.dexAdmin.saveSession(state.session);
            return request(path, options, true);
        }
    }
    if (!response.ok) {
        const body = await response.text();
        throw new Error(body || `Request failed (${response.status})`);
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
}
async function legacy_refreshData_2() {
    state.busy = true;
    render();
    const sources = { packages: 'rest/v1/cargo_packages?select=*&order=registered_at.desc&limit=250', notifications: 'rest/v1/payment_notifications?select=*&order=uploaded_at.desc&limit=100', commissions: 'rest/v1/commissions?select=*&order=created_at.desc&limit=150', audits: 'rest/v1/audit_logs?select=*&order=timestamp.desc&limit=100', broadcasts: 'rest/v1/broadcast_messages?select=*&order=timestamp.desc&limit=50', employees: 'api/public/admin/employees' };
    const results = await Promise.all(Object.entries(sources).map(async ([name, path]) => { try {
        const value = await request(path);
        return [name, name === 'employees' ? (value.employees || value || []) : (value || [])];
    }
    catch (error) {
        console.error(name, error);
        return [name, []];
    } }));
    state.data = Object.fromEntries(results);
    state.busy = false;
    render();
}
function legacy_shipmentTable_2(rows) { return rows.length ? `<div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Consignee</th><th>Route</th><th>Amount due</th><th>Status</th><th>Operation</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.id)}</b></td><td>${esc(x.consignee)}</td><td>${esc(x.origin)} <span class="muted">→</span> ${esc(x.dest)}</td><td>${money(x.cost)}</td><td>${status(x.status)}</td><td><button class="row-btn" data-track="${esc(x.id)}">Update status</button></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">No cargo records returned by the backend.</div>`; }
function legacy_overview_2() { const p = state.data.packages || [], n = state.data.notifications || [], c = state.data.commissions || []; const collected = p.filter(x => x.status === 'collected').length, revenue = p.reduce((a, x) => a + Number(x.cost || 0), 0), pending = n.filter(x => (x.status || '').toUpperCase() === 'PENDING').length; return `<section class="metrics">${metric('Total shipments', p.length, 'Live cargo records', 'blue')}${metric('Collected', collected, `${p.length ? Math.round(collected / p.length * 100) : 0}% completion rate`, 'green')}${metric('Cargo value', money(revenue), 'From live cargo records', 'amber')}${metric('Payment review', pending, pending ? 'Needs attention' : 'All caught up', 'red')}</section><section class="panel"><div class="panel-head"><div><h2>Recent cargo</h2><p>Synced from cargo_packages</p></div></div>${shipmentTable(p.slice(0, 12))}</section>`; }
async function commission(id, rpc) { try {
    const body = rpc === 'approve_commission' ? { _id: id } : { _id: id, _reference: prompt('M-Pesa/payment reference') || '' };
    if (rpc !== 'approve_commission' && !body._reference)
        return;
    await request(`rest/v1/rpc/${rpc}`, { method: 'POST', body: JSON.stringify(body) });
    toast(rpc === 'approve_commission' ? 'Commission approved.' : 'Commission marked paid.');
    await refreshData();
}
catch (e) {
    toast(`Action failed: ${e.message}`, 'error');
} }
async function legacy_openShipment_2(id) { const cargo = (state.data.packages || []).find(x => x.id === id); const next = prompt(`Update ${id}: registered, paid, or collected`, cargo?.status || 'registered'); if (!next || !['registered', 'paid', 'collected'].includes(next.toLowerCase()))
    return toast('Choose registered, paid, or collected.', 'error'); const patch = { status: next.toLowerCase() }; if (patch.status === 'paid')
    patch.paid_at = new Date().toISOString(); if (patch.status === 'collected')
    patch.collected_at = new Date().toISOString(); try {
    await request(`rest/v1/cargo_packages?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch) });
    toast(`Cargo ${id} updated.`);
    await refreshData();
}
catch (e) {
    toast(`Status update failed: ${e.message}`, 'error');
} }
async function legacy_refreshData_3() {
    const showInitialLoading = Object.keys(state.data || {}).length === 0;
    state.busy = showInitialLoading;
    if (showInitialLoading)
        render();
    const get = async (path) => { try {
        return await request(path);
    }
    catch (e) {
        console.warn(path, e);
        return [];
    } };
    const [packages, notifications, commissions, audits, broadcasts, directEmployees] = await Promise.all([
        get('rest/v1/cargo_packages?select=*&order=registered_at.desc&limit=500'), get('rest/v1/payment_notifications?select=*&order=uploaded_at.desc&limit=200'),
        get('rest/v1/commissions?select=*&order=created_at.desc&limit=300'), get('rest/v1/audit_logs?select=*&order=timestamp.desc&limit=150'),
        get('rest/v1/broadcast_messages?select=*&order=timestamp.desc&limit=50'), get('rest/v1/employees?select=*&order=full_name.asc')
    ]);
    let employees = directEmployees;
    if (!employees.length) {
        try {
            const api = await request('api/public/admin/employees');
            employees = api.employees || api || [];
        }
        catch { }
    }
    state.data = { packages, notifications, commissions, audits, broadcasts, employees };
    state.busy = false;
    render();
}
function legacy_shipmentTable_3(rows) { return rows.length ? `<div class="table-wrap"><table><thead><tr><th>Photo</th><th>Tracking</th><th>Consignee</th><th>Route</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => `<tr><td>${x.package_photo_url ? `<button class="photo-btn" data-photo="${esc(x.package_photo_url)}">View</button>` : '<span class="muted">No photo</span>'}</td><td><b>${esc(x.id)}</b></td><td>${esc(x.consignee)}<br><small>${esc(x.phone)}</small></td><td>${esc(x.origin)} → ${esc(x.dest)}</td><td>${money(x.cost)}</td><td>${status(x.status)}</td><td><button class="row-btn" data-track="${esc(x.id)}">Update</button> <button class="row-btn" data-reminder="${esc(x.id)}">Reminder</button></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">No cargo records returned by the backend.</div>`; }
function legacy_overview_3() { const p = state.data.packages || [], people = new Set(p.map(x => x.phone).filter(Boolean)).size, paid = p.filter(x => x.status === 'paid').length, collected = p.filter(x => x.status === 'collected').length, registered = p.filter(x => x.status === 'registered').length; const max = Math.max(1, registered, paid, collected); return `<section class="metrics">${metric('Packages registered', p.length, 'Live cargo records', 'blue')}${metric('Clients served', people, 'Unique consignee phones', 'green')}${metric('Ready for collection', paid, 'Paid packages in warehouse', 'amber')}${metric('Collected', collected, 'Completed handovers', 'red')}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>Cargo lifecycle</h2><p>Live distribution from cargo_packages</p></div></div><div class="flow">${[['registered', registered], ['paid', paid], ['collected', collected]].map(([name, count]) => `<div><b>${count}</b><span>${name}</span><i style="width:${Math.max(8, count / max * 100)}%"></i></div>`).join('')}</div></article><article class="panel"><div class="panel-head"><div><h2>Revenue view</h2><p>Registered cargo value</p></div></div><div class="metric green"><span>Total cargo value</span><strong>${money(p.reduce((sum, x) => sum + Number(x.cost || 0), 0))}</strong><small>${state.data.commissions?.length || 0} commission records · ${(state.data.employees || []).length} staff</small></div></article></section><section class="panel"><div class="panel-head"><div><h2>Latest packages</h2><p>Photo, status and reminder actions</p></div></div>${shipmentTable(p.slice(0, 10))}</section>`; }
async function legacy_viewPhoto_1(path) { try {
    const url = `${state.connection.url}/storage/v1/object/${path.replace(/^\//, '')}`;
    const response = await fetch(url, { headers: { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}` } });
    if (!response.ok)
        throw new Error('Photo unavailable');
    const objectUrl = URL.createObjectURL(await response.blob());
    const w = window.open();
    w.document.write(`<title>DEX package photo</title><img src="${objectUrl}" style="max-width:100%;height:auto">`);
}
catch (e) {
    toast(e.message, 'error');
} }
async function legacy_copyReminder_1(id) { const pkg = (state.data.packages || []).find(x => x.id === id); if (!pkg)
    return; const language = prompt('Type EN for English or ZH for Chinese', 'EN'); const name = pkg.consignee || 'Customer'; const english = `Hello ${name}, this is DEX Cargo. This is a reminder that your package (${pkg.id}) is currently in our warehouse in Nairobi. Please come and pick it up. Thank you.`; const chinese = `您好，${name}。这里是 DEX Cargo。提醒您：您的包裹（${pkg.id}）目前在我们内罗毕的仓库。请您前来领取。谢谢。`; await navigator.clipboard.writeText(String(language).toUpperCase() === 'ZH' ? chinese : english); toast('Client reminder copied to clipboard.'); }
function legacy_bind_2() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#shipment-search')?.addEventListener('input', e => { const q = e.target.value.toLowerCase(); document.querySelectorAll('tbody tr').forEach(row => row.hidden = !row.textContent.toLowerCase().includes(q)); }); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => viewPhoto(b.dataset.photo))); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); }
function legacy_overview_4() { const p = state.data.packages || [], staff = state.data.employees || [], commissions = state.data.commissions || [], people = new Set(p.map(x => x.phone).filter(Boolean)).size, paid = p.filter(x => x.status === 'paid').length, collected = p.filter(x => x.status === 'collected').length, registered = p.filter(x => x.status === 'registered').length, max = Math.max(1, registered, paid, collected); return `<section class="metrics">${metric('Packages registered', p.length, 'Live cargo records', 'blue')}${metric('Clients served', people, 'Unique consignee phones', 'green')}${metric('Active staff', staff.filter(x => x.is_active).length, `${staff.length} employee records from backend`, 'amber')}${metric('Commissions', commissions.length, commissions.length ? 'Live commission records' : 'No commission records in backend', 'red')}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>Cargo lifecycle</h2><p>Live distribution from cargo_packages</p></div></div><div class="flow">${[['registered', registered], ['paid', paid], ['collected', collected]].map(([name, count]) => `<div><b>${count}</b><span>${name}</span><i style="width:${Math.max(8, count / max * 100)}%"></i></div>`).join('')}</div></article><article class="panel"><div class="panel-head"><div><h2>Live employee roster</h2><p>Directly from employees table</p></div><button class="text-btn" data-goto="staff">Open staff →</button></div>${staff.length ? staff.slice(0, 5).map(x => `<div class="action"><span>◉</span><div><b>${esc(x.full_name)} · ${esc(x.employee_code)}</b><small>${esc(x.role)} · ${x.is_active ? 'Active' : 'Inactive'}</small></div></div>`).join('') : '<div class="empty">No employee rows returned.</div>'}</article></section><section class="panel"><div class="panel-head"><div><h2>Latest packages</h2><p>Photo, status and reminder actions</p></div></div>${shipmentTable(p.slice(0, 10))}</section>`; }
const ADMIN_BACKEND = window.__DEX_ADMIN_BACKEND__ || 'https://project--5e9b81ad-6c63-4331-af7a-01008019e17f.lovable.app';
async function legacy_adminRequest_1(path, options = {}) { const response = await fetch(`${ADMIN_BACKEND}${path}`, { ...options, headers: { Authorization: `Bearer ${state.session.access_token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) } }); if (!response.ok)
    throw new Error(readableError(await response.text() || `Admin request failed (${response.status})`)); const text = await response.text(); return text ? JSON.parse(text) : null; }
async function legacy_refreshData_4() { state.busy = true; render(); const get = async (p) => { try {
    return await request(p);
}
catch (e) {
    console.warn(e);
    return [];
} }; const [packages, notifications, commissions, audits, broadcasts, employees] = await Promise.all([get('rest/v1/cargo_packages?select=*&order=registered_at.desc&limit=500'), get('rest/v1/payment_notifications?select=*&order=uploaded_at.desc&limit=200'), get('rest/v1/commissions?select=*&order=created_at.desc&limit=300'), get('rest/v1/audit_logs?select=*&order=timestamp.desc&limit=150'), get('rest/v1/broadcast_messages?select=*&order=timestamp.desc&limit=50'), adminRequest('/api/public/admin/employees').then(x => x.employees || []).catch(() => get('rest/v1/employees?select=*&order=full_name.asc'))]); state.data = { packages, notifications, commissions, audits, broadcasts, employees }; state.busy = false; render(); }
function legacy_staff_2() { const rows = state.data.employees || []; return `<section class="toolbar"><p class="muted">Manage staff through the secured DEX administrator backend.</p><button class="primary" id="add-staff">+ Add team member</button></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Code</th><th>Role</th><th>Contact</th><th>Commission</th><th>Access</th><th>Actions</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.full_name)}</b><br><small>${esc(x.email)}</small></td><td>${esc(x.employee_code)}</td><td>${status(x.role)}</td><td>${esc(x.phone)}</td><td>${x.commission_percentage ?? 0}%</td><td><button class="toggle ${x.is_active ? 'on' : ''}" data-employee="${x.id}" data-active="${x.is_active}"><i></i>${x.is_active ? 'Active' : 'Inactive'}</button></td><td><button class="row-btn" data-edit-employee="${esc(x.id)}">Edit information</button> ${x.role === 'admin' ? '' : `<button class="row-btn" data-delete-employee="${x.id}">Delete</button>`}</td></tr>`).join('')}</tbody></table></div></section>`; }
function legacy_payments_2() { const rows = state.data.notifications || []; return `<section class="grid broadcast-grid"><article class="panel compose"><h2>Upload payment evidence</h2><p>Admin uploads an image or text; staff can link it to cargo.</p><form id="payment-upload"><label>Evidence type<select name="evidence_type"><option value="IMAGE">Screenshot / image</option><option value="TEXT">Text / M-Pesa message</option></select></label><label>Screenshot<input name="image" type="file" accept="image/*"></label><label>Payment text<textarea name="text_content" placeholder="Paste M-Pesa or payment message"></textarea></label><label>Amount (KES)<input name="amount" type="number" min="1"></label><label>Sender phone<input name="sender_phone" placeholder="07…"></label><button class="primary" type="submit">Upload payment evidence</button></form></article><article class="panel"><div class="panel-head"><div><h2>Payment queue</h2><p>Link a payment to its package.</p></div></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Amount</th><th>Phone</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${money(x.amount)}</td><td>${esc(x.sender_phone)}</td><td>${status(x.status)}</td><td>${(x.status || '').toUpperCase() === 'LINKED' ? 'Linked' : `<button class="row-btn" data-link-payment="${x.id}">Link package</button>`}</td></tr>`).join('')}</tbody></table></div></article></section>`; }
async function legacy_createEmployee_1() { const full_name = prompt('Full name'); if (!full_name)
    return; const email = prompt('Email'); const password = prompt('Temporary password (8+ characters)'); const phone = prompt('Phone (optional)') || null; const role = prompt('Role: sales_rep, logistics_manager, sales_manager, or admin', 'sales_rep'); const commission_percentage = Number(prompt('Commission percentage', '0')); try {
    await adminRequest('/api/public/admin/employees', { method: 'POST', body: JSON.stringify({ full_name, email, password, phone, role, commission_percentage }) });
    toast('Team member created.');
    await refreshData();
}
catch (e) {
    toast(e.message, 'error');
} }
async function legacy_editEmployee_1(id) { const employee = (state.data.employees || []).find(x => String(x.id) === String(id)); if (!employee)
    return toast('Employee was not found. Refresh and try again.', 'error'); const full_name = prompt('Full name', employee.full_name || ''); if (full_name === null)
    return; const email = prompt('Email', employee.email || ''); if (email === null)
    return; const phone = prompt('Phone (optional)', employee.phone || ''); if (phone === null)
    return; const role = prompt('Role: sales_rep, sales_manager, logistics_manager, finance_manager, or admin', employee.role || 'sales_rep'); if (role === null)
    return; try {
    await adminRequest('/api/public/admin/employees', { method: 'PATCH', body: JSON.stringify({ employee_id: id, is_active: Boolean(employee.is_active), full_name: full_name.trim(), email: email.trim(), phone: phone.trim() || null, role: role.trim() }) });
    toast('Employee information updated.');
    await refreshData();
}
catch (e) {
    toast(`Employee details were not saved: ${e.message}`, 'error');
} }
async function deleteEmployee(id) { if (!confirm('Permanently delete this employee and their login?'))
    return; try {
    await adminRequest('/api/public/admin/delete-user', { method: 'POST', body: JSON.stringify({ employee_id: id }) });
    toast('Employee deleted.');
    await refreshData();
}
catch (e) {
    toast(e.message, 'error');
} }
async function legacy_uploadPayment_1(form) { const f = new FormData(form), type = f.get('evidence_type'), file = f.get('image'); if (type === 'IMAGE' && (!file || !file.size))
    return toast('Choose a screenshot.', 'error'); if (type === 'TEXT' && !f.get('text_content').trim())
    return toast('Enter payment text.', 'error'); let image_url = null; try {
    if (type === 'IMAGE') {
        const filename = `payment_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const r = await fetch(`${state.connection.url}/storage/v1/object/proofs/${filename}`, { method: 'POST', headers: { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}`, 'Content-Type': file.type }, body: file });
        if (!r.ok)
            throw new Error(await r.text());
        image_url = `proofs/${filename}`;
    }
    const id = `PN-${Date.now()}`, notification_number = `PAY-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Date.now().toString().slice(-4)}`;
    await request('rest/v1/payment_notifications', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ id, notification_number, evidence_type: type, image_url, text_content: f.get('text_content') || null, uploaded_by: state.profile?.name || 'Admin', uploaded_at: new Date().toISOString(), status: 'PENDING', amount: Number(f.get('amount')) || null, sender_phone: f.get('sender_phone') || null, timestamp: new Date().toISOString() }) });
    toast('Payment evidence uploaded.');
    await refreshData();
}
catch (e) {
    toast(`Upload failed: ${e.message}`, 'error');
} }
async function legacy_linkPayment_1(id) { const pkgId = prompt('Tracking number to link'); if (!pkgId)
    return; const n = (state.data.notifications || []).find(x => x.id === id); try {
    await request('rest/v1/payment_allocations', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ id: `PA-${Date.now()}`, payment_notification_id: id, order_id: pkgId, tracking_number: pkgId, allocated_amount: Number(n?.amount) || 0, linked_by: state.profile?.name || 'Admin', linked_at: new Date().toISOString(), notification_number: n?.notification_number || null }) });
    toast('Payment linked to package.');
    await refreshData();
}
catch (e) {
    toast(`Link failed: ${e.message}`, 'error');
} }
function legacy_bind_3() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); document.querySelectorAll('[data-edit-employee]').forEach(b => b.addEventListener('click', () => editEmployee(b.dataset.editEmployee))); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => viewPhoto(b.dataset.photo))); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); }
async function setEmployee(id, is_active) { try {
    await adminRequest('/api/public/admin/employees', { method: 'PATCH', body: JSON.stringify({ employee_id: id, is_active }) });
    toast(`Account ${is_active ? 'activated' : 'deactivated'}.`);
    await refreshData();
}
catch (e) {
    toast(`Access update failed: ${e.message}`, 'error');
} }
function legacy_commissions_2() { const rows = state.data.commissions || [], staff = state.data.employees || []; const byEmployee = staff.map(e => ({ ...e, total: rows.filter(c => c.employee_id === e.id || c.employee_id === e.employee_code).reduce((sum, c) => sum + Number(c.amount || 0), 0), pending: rows.filter(c => (c.employee_id === e.id || c.employee_id === e.employee_code) && c.status !== 'paid').reduce((sum, c) => sum + Number(c.amount || 0), 0) })); return `<section class="panel"><div class="panel-head"><div><h2>Commission accumulation by employee</h2><p>Totals from live commission records.</p></div><span class="count">${rows.length} records</span></div><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Role</th><th>Accumulated</th><th>Outstanding</th></tr></thead><tbody>${byEmployee.map(e => `<tr><td><b>${esc(e.full_name)}</b><br><small>${esc(e.employee_code)}</small></td><td>${esc(e.role)}</td><td>${money(e.total)}</td><td>${money(e.pending)}</td></tr>`).join('') || '<tr><td colspan="4">No employees returned.</td></tr>'}</tbody></table></div></section><section class="panel"><div class="panel-head"><div><h2>Commission ledger</h2><p>Approve or mark payment against each backend record.</p></div></div>${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Reference</th><th>Employee</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(c => `<tr><td>${esc(c.reference || c.order_id)}</td><td>${esc(c.employee_id)}</td><td>${money(c.amount)}</td><td>${status(c.status)}</td><td>${c.status === 'pending' ? `<button class="row-btn" data-commission="${c.id}">Approve</button>` : c.status === 'approved' ? `<button class="row-btn" data-paid="${c.id}">Mark paid</button>` : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No commission rows exist yet. The backend creates them when paid cargo has an eligible assigned sales representative and active commission rule.</div>'}</section>`; }
function broadcasts() { const rows = state.data.broadcasts || [], roles = [['all', 'All employees'], ['sales_rep', 'Sales representatives'], ['sales_manager', 'Sales managers'], ['logistics_manager', 'Logistics managers'], ['admin', 'Administrators']]; return `<section class="grid broadcast-grid"><article class="panel compose"><h2>Send announcement</h2><p>Send a role-specific operational update.</p><form id="broadcast-form"><label>Department / audience<select name="target">${roles.map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label><label>Message<textarea name="message" maxlength="500" placeholder="Write an operational update…" required></textarea></label><button class="primary" type="submit">Send announcement →</button></form></article><article class="panel"><div class="panel-head"><div><h2>Recent announcements</h2><p>Distributed through the backend</p></div></div><div class="timeline">${rows.map(x => `<div><i></i><b>${esc(x.message)}</b><small>${esc(x.target)} · ${date(x.created_at || x.timestamp)}</small></div>`).join('') || '<div class="empty">No announcements yet.</div>'}</div></article></section>`; }
function legacy_createEmployee_2() { const modal = document.createElement('div'); modal.style.cssText = 'position:fixed;inset:0;background:#020a11c9;z-index:30;display:grid;place-items:center;padding:20px'; modal.innerHTML = `<div style="position:relative;width:min(520px,100%);background:#0d1e2b;border:1px solid #34536a;border-radius:16px;padding:28px"><button class="modal-close" style="position:absolute;right:15px;top:10px;border:0;background:transparent;color:white;font-size:24px">×</button><p class="eyebrow">DEX LOGISTICS · STAFF ACCESS</p><h2>Add team member</h2><form id="employee-form"><label>Full name<input name="full_name" required></label><label>Email<input name="email" type="email" required></label><label>Phone (optional)<input name="phone" type="tel"></label><label>Temporary password<input name="password" type="password" minlength="8" required></label><label>Phone<input name="phone" placeholder="+254…"></label><label>Company role<select name="role"><option value="sales_rep">Sales representative</option><option value="sales_manager">Sales manager</option><option value="logistics_manager">Logistics manager</option><option value="admin">Administrator</option></select></label><label>Commission percentage<input name="commission_percentage" type="number" min="0" max="100" value="0" step="0.1"></label><button class="primary wide">Create team member</button></form></div>`; document.body.append(modal); modal.querySelector('.modal-close').onclick = () => modal.remove(); modal.querySelector('#employee-form').onsubmit = async (e) => { e.preventDefault(); const form = e.target, body = Object.fromEntries(new FormData(form)); body.commission_percentage = Number(body.commission_percentage); body.phone = body.phone || null; try {
    await adminRequest('/api/public/admin/employees', { method: 'POST', body: JSON.stringify(body) });
    modal.remove();
    toast('Team member created successfully.');
    await refreshData();
}
catch (err) {
    toast(`Create user failed: ${err.message}`, 'error');
} }; }
function legacy_bind_4() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => viewPhoto(b.dataset.photo))); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); }
async function adminRequest(path, options = {}, retried = false) { const call = () => fetch(`${ADMIN_BACKEND}${path}`, { ...options, headers: { Authorization: `Bearer ${state.session.access_token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) } }); let response = await call(); if (response.status === 401 && !retried && state.session.refresh_token) {
    const refresh = await fetch(`${state.connection.url}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: state.connection.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: state.session.refresh_token }) });
    if (refresh.ok) {
        state.session = await refresh.json();
        await window.dexAdmin.saveSession(state.session);
        return adminRequest(path, options, true);
    }
} if (!response.ok)
    throw new Error(readableError(await response.text() || `Admin request failed (${response.status})`)); const text = await response.text(); return text ? JSON.parse(text) : null; }
function legacy_shipments_2() { const rows = state.data.packages || []; return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search package, client or phone"></div></section><section class="panel"><div class="panel-head"><div><h2>Packages</h2><p>Package records and condition images</p></div></div>${shipmentTable(rows)}</section>`; }
function legacy_payments_3() { const rows = state.data.notifications || []; return `<section class="panel compose"><div class="panel-head"><div><h2>New payment evidence</h2><p>Upload a screenshot or paste a customer payment message.</p></div></div><form id="payment-upload"><label>Evidence type<select name="evidence_type"><option value="IMAGE">Payment screenshot</option><option value="TEXT">Payment text</option></select></label><label>Screenshot<input name="image" type="file" accept="image/*"></label><label>Payment message<textarea name="text_content" placeholder="Paste the M-Pesa message here"></textarea></label><label>Amount (KES)<input name="amount" type="number" min="1"></label><label>Customer phone<input name="sender_phone" placeholder="07…"></label><button class="primary" type="submit">Save payment evidence</button></form></section><section class="panel"><div class="panel-head"><div><h2>Unlinked payments</h2><p>Link evidence to the correct package.</p></div></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Amount</th><th>Customer</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td>${esc(x.notification_number || x.id)}</td><td>${money(x.amount)}</td><td>${esc(x.sender_phone)}</td><td>${status(x.status)}</td><td>${(x.status || '').toUpperCase() === 'LINKED' ? 'Linked' : `<button class="row-btn" data-link-payment="${x.id}">Link package</button>`}</td></tr>`).join('')}</tbody></table></div></section>`; }
function legacy_createEmployee_3() { const modal = document.createElement('div'); modal.style.cssText = 'position:fixed;inset:0;background:#020a11c9;z-index:30;display:grid;place-items:center;padding:20px'; modal.innerHTML = `<div style="position:relative;width:min(480px,100%);background:#0d1e2b;border:1px solid #34536a;border-radius:16px;padding:28px"><button class="modal-close" style="position:absolute;right:15px;top:10px;border:0;background:transparent;color:white;font-size:24px">×</button><p class="eyebrow">DEX LOGISTICS · STAFF ACCESS</p><h2>Add team member</h2><form id="employee-form"><label>Full name<input name="full_name" required></label><label>Email<input name="email" type="email" required></label><label>Phone (optional)<input name="phone" type="tel"></label><label>Temporary password<input name="password" type="password" minlength="8" required></label><label>Company role<select name="role"><option value="sales_rep">Sales representative</option><option value="sales_manager">Sales manager</option><option value="logistics_manager">Logistics manager</option><option value="finance_manager">Finance manager</option><option value="admin">Administrator</option></select></label><button class="primary wide">Create team member</button></form></div>`; document.body.append(modal); modal.querySelector('.modal-close').onclick = () => modal.remove(); modal.querySelector('#employee-form').onsubmit = async (e) => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.target)); try {
    await adminRequest('/api/public/admin/employees', { method: 'POST', body: JSON.stringify({ ...body, phone: body.phone?.trim() || null, commission_percentage: 0 }) });
    modal.remove();
    toast('Team member created.');
    await refreshData();
}
catch (err) {
    toast(`Create user failed: ${err.message}`, 'error');
} }; }
function legacy_render_2() { if (!state.session)
    return renderLogin(); const view = state.busy ? loading() : ({ overview, shipments, payments, staff, commissions, broadcasts, audit })[state.page](); app.innerHTML = shell(view).replaceAll('Shipments', 'Packages').replaceAll('Shipment control', 'Package control'); bind(); }
function legacy_packageTable_1(rows, title) { return `<section class="panel"><div class="panel-head"><div><h2>${title}</h2><p>${rows.length} package${rows.length === 1 ? '' : 's'}</p></div></div><div class="table-wrap"><table><thead><tr><th>Package image</th><th>Tracking</th><th>Client</th><th>Route / freight</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => `<tr><td>${x.package_photo_url ? `<button class="package-thumb" data-photo="${esc(x.package_photo_url)}"><img alt="Package image"><span>View</span></button>` : '<div class="package-thumb empty-thumb">No image</div>'}</td><td><b>${esc(x.id)}</b></td><td>${esc(x.consignee)}<br><small>${esc(x.phone)}</small></td><td>${esc(x.origin)} → ${esc(x.dest)}<br><small>${esc(x.mode || 'Freight mode not set')}</small></td><td>${money(x.cost)}</td><td>${status(x.status)}</td><td><button class="row-btn" data-reminder="${x.id}">Copy reminder</button> <button class="row-btn" data-track="${x.id}">Update</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No packages in this group.</td></tr>'}</tbody></table></div></section>`; }
function legacy_shipments_3() { const rows = state.data.packages || [], paid = rows.filter(x => ['paid', 'collected'].includes((x.status || '').toLowerCase())), unpaid = rows.filter(x => !['paid', 'collected'].includes((x.status || '').toLowerCase())); return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search package, client or phone"></div></section>${packageTable(unpaid, 'Unpaid / awaiting payment packages')}${packageTable(paid, 'Paid packages')}`; }
async function legacy_loadPackagePhoto_1(button) { try {
    const path = button.dataset.photo;
    const response = await fetch(`${state.connection.url}/storage/v1/object/${path.replace(/^\//, '')}`, { headers: { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}` } });
    if (!response.ok)
        throw new Error();
    const url = URL.createObjectURL(await response.blob());
    button.dataset.imageUrl = url;
    button.querySelector('img').src = url;
}
catch {
    button.innerHTML = '<span>Photo unavailable</span>';
} }
function viewPhoto(path) { const source = [...document.querySelectorAll('[data-photo]')].find(x => x.dataset.photo === path)?.dataset.imageUrl; if (!source)
    return toast('Package image is loading or unavailable.', 'error'); const modal = document.createElement('div'); modal.style.cssText = 'position:fixed;inset:0;z-index:40;background:#020a11e8;display:grid;place-items:center;padding:30px'; modal.innerHTML = `<div style="position:relative;max-width:90vw;max-height:90vh"><button style="position:absolute;right:8px;top:8px;border:0;border-radius:50%;background:#fff;color:#000;width:34px;height:34px;font-size:22px">×</button><img src="${source}" style="display:block;max-width:90vw;max-height:90vh;border-radius:12px"></div>`; document.body.append(modal); modal.querySelector('button').onclick = () => modal.remove(); }
async function legacy_copyReminder_2(id) { const pkg = (state.data.packages || []).find(x => x.id === id); if (!pkg)
    return; const message = `Hello ${pkg.consignee || 'Customer'}, this is DEX Cargo. This is a reminder that your package (${pkg.id}) is currently in our warehouse in Nairobi. Please come and pick it up. Thank you.`; try {
    await navigator.clipboard.writeText(message);
    toast('Customer reminder copied — paste it into WhatsApp.');
}
catch {
    toast(message);
} }
function legacy_bind_5() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-photo]').forEach(b => { loadPackagePhoto(b); b.addEventListener('click', () => viewPhoto(b.dataset.photo)); }); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); }
function legacy_staff_3() { const rows = state.data.employees || [], commissions = state.data.commissions || [], totals = rows.map(e => ({ ...e, earned: commissions.filter(c => c.employee_id === e.id || c.employee_id === e.employee_code).reduce((s, c) => s + Number(c.amount || 0), 0) })), max = Math.max(1, ...totals.map(x => x.earned)); return `<section class="panel"><div class="panel-head"><div><h2>Employee earnings</h2><p>Live commission totals from the backend.</p></div></div>${totals.map(e => `<div style="display:grid;grid-template-columns:170px 1fr 100px;gap:12px;align-items:center;margin:13px 0"><b>${esc(e.full_name)}</b><div style="height:11px;background:#173044;border-radius:20px;overflow:hidden"><i style="display:block;height:100%;width:${e.earned / max * 100}%;background:linear-gradient(90deg,#3ea8fa,#49d4a5)"></i></div><span>${money(e.earned)}</span></div>`).join('') || '<div class="empty">No employee rows returned.</div>'}</section><section class="toolbar"><p class="muted">Manage staff through the secured DEX administrator backend.</p><button class="primary" id="add-staff">+ Add team member</button></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Code</th><th>Role</th><th>Access</th><th></th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.full_name)}</b><br><small>${esc(x.email)}</small></td><td>${esc(x.employee_code)}</td><td>${status(x.role)}</td><td><button class="toggle ${x.is_active ? 'on' : ''}" data-employee="${x.id}" data-active="${x.is_active}"><i></i>${x.is_active ? 'Active' : 'Inactive'}</button></td><td>${x.role === 'admin' ? '—' : `<button class="row-btn" data-delete-employee="${x.id}">Delete</button>`}</td></tr>`).join('')}</tbody></table></div></section>`; }
async function loadPackagePhoto(button) { try {
    let path = button.dataset.photo;
    if (/^https?:/i.test(path)) {
        const marker = '/object/';
        path = path.includes(marker) ? path.split(marker)[1] : path;
    }
    if (!path.startsWith('package-photos/'))
        path = `package-photos/${path.replace(/^\//, '')}`;
    const response = await fetch(`${state.connection.url}/storage/v1/object/${path}`, { headers: { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}` } });
    if (!response.ok)
        throw new Error();
    const url = URL.createObjectURL(await response.blob());
    button.dataset.imageUrl = url;
    button.querySelector('img').src = url;
}
catch {
    button.innerHTML = '<span>Photo unavailable</span>';
} }
function shipmentTable(rows) { return packageTable(rows, 'Latest packages'); }
function legacy_payments_4() { const rows = state.data.notifications || []; return `<section class="panel compose"><div class="panel-head"><div><h2>Upload payment evidence</h2><p>Image evidence may include an optional internal note. Text evidence is a payment message without an image.</p></div></div><form id="payment-upload"><label>Evidence type<select id="evidence-type" name="evidence_type"><option value="IMAGE">Payment screenshot</option><option value="TEXT">Text payment message</option></select></label><label id="image-field">Screenshot<input name="image" type="file" accept="image/*"></label><label id="note-field">Note attached to image (optional)<textarea name="image_note" placeholder="Optional note about this screenshot"></textarea></label><label id="text-field" style="display:none">Payment message<textarea name="text_content" placeholder="Paste the M-Pesa / payment message"></textarea></label><button class="primary" type="submit">Save</button></form></section><section class="panel"><div class="panel-head"><div><h2>Payment evidence queue</h2><p>Evidence below is loaded from the shared backend database.</p></div><span class="count">${rows.length} records</span></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence</th><th>Note / message</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${esc(x.evidence_type)}</td><td>${esc(x.text_content)}</td><td>${status(x.status)}</td><td>${(x.status || '').toUpperCase() === 'LINKED' ? 'Linked' : `<button class="row-btn" data-link-payment="${x.id}">Link package</button>`}</td></tr>`).join('')}</tbody></table></div></section>`; }
async function uploadPayment(form) { const f = new FormData(form), type = String(f.get('evidence_type') || ''), file = f.get('image'); const rawText = String(f.get('text_content') || '').trim(), imageNote = String(f.get('image_note') || '').trim(); if (type === 'IMAGE' && (!file || !file.size))
    return toast('Choose a payment screenshot.', 'error'); if (type === 'TEXT' && !rawText)
    return toast('Enter the payment message.', 'error'); try {
    let image_url = null;
    const text_content = type === 'IMAGE' ? (imageNote || null) : rawText;
    if (type === 'IMAGE') {
        const filename = `proof_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const upload = await fetch(`${state.connection.url}/storage/v1/object/proofs/${filename}`, { method: 'POST', headers: { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}`, 'Content-Type': file.type || 'image/jpeg', 'x-upsert': 'false' }, body: file });
        if (!upload.ok)
            throw new Error(`Image upload failed: ${await upload.text()}`);
        image_url = `proofs/${filename}`;
    }
    const now = new Date().toISOString(), id = `PN-${Date.now()}`, notification_number = `PAY-${now.slice(0, 10).replaceAll('-', '')}-${Date.now().toString().slice(-5)}`, amount = type === 'TEXT' ? extractPaymentAmount(rawText) : null;
    const inserted = await request('rest/v1/payment_notifications', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ id, notification_number, evidence_type: type, image_url, text_content, uploaded_by: state.profile?.name || state.session?.user?.email || 'Admin', uploaded_at: now, status: 'PENDING', amount, sender_phone: null, timestamp: now }) });
    if (!Array.isArray(inserted) || !inserted.length)
        throw new Error('Backend did not confirm the payment record.');
    try {
        await request('rest/v1/audit_logs', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ id: `AL-${Date.now()}`, action: 'UPLOAD_PAYMENT_EVIDENCE', actor: state.profile?.name || 'Admin', timestamp: now, details: `Uploaded ${type} payment evidence: ${notification_number}; amount ${amount ?? 0}` }) });
    }
    catch { }
    toast(amount ? `Payment evidence saved: ${money(amount)}.` : 'Payment evidence saved to the shared backend.');
    form.reset();
    await refreshData();
}
catch (e) {
    toast(`Payment was not saved: ${e.message}`, 'error');
} }
function legacy_bind_6() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); $('#evidence-type')?.addEventListener('change', e => { const image = e.target.value === 'IMAGE'; $('#image-field').style.display = image ? '' : 'none'; $('#note-field').style.display = image ? '' : 'none'; $('#text-field').style.display = image ? 'none' : ''; }); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-photo]').forEach(b => { loadPackagePhoto(b); b.addEventListener('click', () => viewPhoto(b.dataset.photo)); }); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); }
function legacy_payments_5() { const rows = state.data.notifications || []; return `<section class="panel compose"><div class="panel-head"><div><h2>Upload payment evidence</h2><p>Image evidence may include an optional internal note. Text evidence is a payment message without an image.</p></div></div><form id="payment-upload"><label>Evidence type<select id="evidence-type" name="evidence_type"><option value="IMAGE">Payment screenshot</option><option value="TEXT">Text payment message</option></select></label><label id="image-field">Screenshot<input name="image" type="file" accept="image/*"></label><label id="note-field">Note attached to image (optional)<textarea name="image_note" placeholder="Optional note about this screenshot"></textarea></label><label id="text-field" style="display:none">Payment message<textarea name="text_content" placeholder="Paste the M-Pesa / payment message"></textarea></label><button class="primary" type="submit">Save</button></form></section><section class="panel"><div class="panel-head"><div><h2>Payment evidence queue</h2><p>Open screenshots or read the complete payment message before linking it.</p></div><span class="count">${rows.length} records</span></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence</th><th>Details</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${x.image_url ? `<button class="evidence-preview" data-evidence-image="${esc(x.image_url)}" title="Open payment screenshot"><img data-evidence-thumb="${esc(x.image_url)}" alt="Payment evidence"><span>View image</span></button>` : `<button class="row-btn" data-evidence-text="${esc(x.text_content || 'No payment message was attached.')}">View text</button>`}</td><td><div class="evidence-note">${esc(x.text_content || 'No note attached')}</div></td><td>${status(x.status)}</td><td>${(x.status || '').toUpperCase() === 'LINKED' ? 'Linked' : `<button class="row-btn" data-link-payment="${x.id}">Link package</button>`}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No payment evidence has been uploaded yet.</td></tr>'}</tbody></table></div></section>`; }
async function viewEvidenceImage(rawPath) { try {
    let path = rawPath;
    if (/^https?:/i.test(path)) {
        const marker = '/object/';
        path = path.includes(marker) ? path.split(marker)[1] : path;
    }
    if (!path.startsWith('proofs/'))
        path = `proofs/${path.replace(/^\//, '')}`;
    const response = await fetch(`${state.connection.url}/storage/v1/object/${path}`, { headers: { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}` } });
    if (!response.ok)
        throw new Error(await response.text());
    const url = URL.createObjectURL(await response.blob());
    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;z-index:50;background:#020a11e8;display:grid;place-items:center;padding:30px';
    modal.innerHTML = `<div style="position:relative;max-width:90vw;max-height:90vh"><button style="position:absolute;right:8px;top:8px;border:0;border-radius:50%;background:#fff;color:#000;width:34px;height:34px;font-size:22px">×</button><img src="${url}" style="display:block;max-width:90vw;max-height:90vh;border-radius:12px"></div>`;
    document.body.append(modal);
    modal.querySelector('button').onclick = () => { URL.revokeObjectURL(url); modal.remove(); };
}
catch (e) {
    toast(`Evidence image unavailable: ${e.message}`, 'error');
} }
async function loadEvidenceThumbnail(image) { try {
    let path = image.dataset.evidenceThumb;
    if (/^https?:/i.test(path)) {
        const marker = '/object/';
        path = path.includes(marker) ? path.split(marker)[1] : path;
    }
    if (!path.startsWith('proofs/'))
        path = `proofs/${path.replace(/^\//, '')}`;
    const response = await fetch(`${state.connection.url}/storage/v1/object/${path}`, { headers: { apikey: state.connection.key, Authorization: `Bearer ${state.session.access_token}` } });
    if (!response.ok)
        throw new Error();
    image.src = URL.createObjectURL(await response.blob());
}
catch {
    image.closest('.evidence-preview')?.classList.add('unavailable');
} }
function viewEvidenceText(message) { const modal = document.createElement('div'); modal.style.cssText = 'position:fixed;inset:0;z-index:50;background:#020a11e8;display:grid;place-items:center;padding:30px'; modal.innerHTML = `<div style="position:relative;width:min(620px,92vw);max-height:80vh;overflow:auto;background:#fff;color:#17243a;border-radius:14px;padding:30px"><button style="position:absolute;right:10px;top:10px;border:0;border-radius:50%;background:#17243a;color:#fff;width:34px;height:34px;font-size:22px">×</button><h2 style="margin-top:0">Payment message</h2><div style="white-space:pre-wrap;line-height:1.65">${esc(message)}</div></div>`; document.body.append(modal); modal.querySelector('button').onclick = () => modal.remove(); }
function legacy_bind_7() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); $('#evidence-type')?.addEventListener('change', e => { const image = e.target.value === 'IMAGE'; $('#image-field').style.display = image ? '' : 'none'; $('#note-field').style.display = image ? '' : 'none'; $('#text-field').style.display = image ? 'none' : ''; }); document.querySelectorAll('[data-evidence-image]').forEach(b => b.addEventListener('click', () => viewEvidenceImage(b.dataset.evidenceImage))); document.querySelectorAll('[data-evidence-thumb]').forEach(loadEvidenceThumbnail); document.querySelectorAll('[data-evidence-text]').forEach(b => b.addEventListener('click', () => viewEvidenceText(b.dataset.evidenceText))); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-photo]').forEach(b => { loadPackagePhoto(b); b.addEventListener('click', () => viewPhoto(b.dataset.photo)); }); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); }
// Final money-flow parity with Android: the backend owns the clearing, revenue and commission rules.
async function legacy_refreshData_5() { state.busy = true; render(); const get = async (p) => { try {
    return await request(p);
}
catch (e) {
    console.warn(e);
    return [];
} }; const [packages, notifications, commissions, audits, broadcasts, employees, revenue] = await Promise.all([get('rest/v1/cargo_packages?select=*&order=registered_at.desc&limit=500'), get('rest/v1/payment_notifications?select=*&order=uploaded_at.desc&limit=200'), get('rest/v1/commissions?select=*&order=created_at.desc&limit=300'), get('rest/v1/audit_logs?select=*&order=timestamp.desc&limit=150'), get('rest/v1/broadcast_messages?select=*&order=timestamp.desc&limit=50'), adminRequest('/api/public/admin/employees').then(x => x.employees || []).catch(() => get('rest/v1/employees?select=*&order=full_name.asc')), adminRequest('/api/public/revenue-summary').catch(e => { console.warn('Revenue summary unavailable', e); return null; })]); state.data = { packages, notifications, commissions, audits, broadcasts, employees, revenue }; state.busy = false; render(); }
async function legacy_linkPayment_2(id) { const pkgId = prompt('Enter the package tracking number to clear'); if (!pkgId)
    return; const pkg = (state.data.packages || []).find(x => String(x.id).toLowerCase() === pkgId.trim().toLowerCase()); if (!pkg)
    return toast('That package was not found in the live backend list. Refresh and try again.', 'error'); try {
    const result = await adminRequest('/api/public/link-payment', { method: 'POST', body: JSON.stringify({ payment_notification_id: id, allocations: [{ package_id: pkg.id, amount: Number(pkg.cost || 0) }] }) });
    if (result && result.ok === false)
        throw new Error(result.error || 'The backend did not confirm the payment link.');
    toast(`Payment linked. ${pkg.id} is now cleared and included in company revenue.`);
    await refreshData();
}
catch (e) {
    toast(`Payment link failed: ${e.message}`, 'error');
} }
// Mobile parity: operational treasury and backend-driven commission ledger.
// These are read directly from the same cargo, payment and commissions tables used by the Android app.
function legacy_overview_5() { const p = state.data.packages || [], n = state.data.notifications || [], staff = state.data.employees || [], summary = state.data.revenue || {}; const cleared = p.filter(x => ['cleared', 'collected', 'released'].includes((x.status || '').toLowerCase())), unpaid = p.filter(x => ['registered', 'awaiting_payment', 'received'].includes((x.status || '').toLowerCase())), pendingEvidence = n.filter(x => (x.status || '').toUpperCase() === 'PENDING').length, clients = new Set(p.map(x => x.phone).filter(Boolean)).size; const gross = Number(summary.gross_income ?? summary.revenue?.gross_income ?? summary.revenue?.grossIncome ?? summary.revenue?.total ?? cleared.reduce((s, x) => s + Number(x.cost || 0), 0)), totalRevenue = Number(summary.revenue?.total ?? summary.gross_income ?? gross), pendingValue = Number(summary.pending_release?.value ?? summary.packages?.pending_release_value ?? summary.packages?.outstanding_value ?? unpaid.reduce((s, x) => s + Number(x.cost || 0), 0)), net = Number(summary.net_retained ?? gross), max = Math.max(1, unpaid.length, cleared.length); return `<section class="metrics">${metric('Packages registered', p.length, 'Accurate live package count', 'blue')}${metric('Pending payments', pendingEvidence, `${unpaid.length} package${unpaid.length === 1 ? '' : 's'} still unpaid / pending release`, 'red')}${metric('Total company revenue', money(totalRevenue), 'Cleared package value only', 'amber')}${metric('Gross income', money(gross), `${cleared.length} cleared or released package${cleared.length === 1 ? '' : 's'}`, 'green')}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>Package money flow</h2><p>Cleared packages add to revenue; registered packages remain pending.</p></div></div><div class="flow">${[['still unpaid', unpaid.length], ['cleared / released', cleared.length]].map(([name, count]) => `<div><b>${count}</b><span>${name}</span><i style="width:${Math.max(8, count / max * 100)}%"></i></div>`).join('')}</div></article><article class="panel treasury"><div class="panel-head"><div><h2>Company treasury</h2><p>Values returned by the shared revenue-summary backend.</p></div><button class="text-btn" data-goto="commissions">Open ledger →</button></div><div class="treasury-grid"><div><small>Total revenue</small><b>${money(totalRevenue)}</b></div><div><small>Gross income</small><b>${money(gross)}</b></div><div><small>Net retained</small><b>${money(net)}</b></div><div><small>Still unpaid / pending release</small><b>${money(pendingValue)}</b></div></div></article></section><section class="grid two"><article class="panel attention"><div class="panel-head"><div><h2>Action center</h2><p>Items requiring administrator attention</p></div></div><button class="action" data-goto="payments"><span>◉</span><div><b>${pendingEvidence} payment evidence item${pendingEvidence === 1 ? '' : 's'} awaiting package link</b><small>Linking it clears the package and records its revenue.</small></div>›</button><button class="action" data-goto="shipments"><span>◈</span><div><b>${unpaid.length} package${unpaid.length === 1 ? '' : 's'} still unpaid / pending release</b><small>Review registered package value.</small></div>›</button></article><article class="panel"><div class="panel-head"><div><h2>Workforce snapshot</h2><p>Administrators do not earn commission.</p></div><button class="text-btn" data-goto="staff">Open staff →</button></div>${staff.length ? staff.filter(e => (e.role || '').toLowerCase() !== 'admin').slice(0, 5).map(e => `<div class="action"><span>◉</span><div><b>${esc(e.full_name || e.email)}</b><small>${esc(e.role || 'Employee')} · ${e.is_active ? 'Active' : 'Inactive'}</small></div></div>`).join('') : '<div class="empty">No employee rows returned from the backend.</div>'}</article></section><section class="panel"><div class="panel-head"><div><h2>Latest packages</h2><p>Photo, freight mode, status and customer reminder actions.</p></div><button class="text-btn" data-goto="shipments">View all →</button></div>${shipmentTable(p.slice(0, 10))}</section>`; }
function legacy_commissions_3() { const staff = (state.data.employees || []).filter(e => (e.role || '').toLowerCase() !== 'admin'), allowed = new Set(staff.flatMap(e => [e.id, e.employee_code]).filter(Boolean)), rows = (state.data.commissions || []).filter(x => !allowed.size || allowed.has(x.employee_id)), paid = rows.filter(x => ['paid', 'settled'].includes((x.status || '').toLowerCase())), approved = rows.filter(x => (x.status || '').toLowerCase() === 'approved'), pending = rows.filter(x => (x.status || '').toLowerCase() === 'pending'), sum = a => a.reduce((s, x) => s + Number(x.amount || 0), 0), byEmployee = staff.map(e => { const own = rows.filter(x => x.employee_id === e.id || x.employee_id === e.employee_code); return { ...e, total: sum(own), due: sum(own.filter(x => !['paid', 'settled'].includes((x.status || '').toLowerCase()))) }; }); return `<section class="metrics commission-metrics">${metric('Commission records', rows.length, 'Admin roles are excluded', 'blue')}${metric('Awaiting approval', money(sum(pending)), `${pending.length} record${pending.length === 1 ? '' : 's'}`, 'amber')}${metric('Approved to pay', money(sum(approved)), `${approved.length} record${approved.length === 1 ? '' : 's'}`, 'red')}${metric('Paid to staff', money(sum(paid)), `${paid.length} record${paid.length === 1 ? '' : 's'}`, 'green')}</section><section class="panel"><div class="panel-head"><div><h2>Employee commission accumulation</h2><p>Eligible roles only: sales rep, sales manager and logistics manager.</p></div></div><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Role</th><th>Accumulated</th><th>Outstanding</th></tr></thead><tbody>${byEmployee.map(e => `<tr><td><b>${esc(e.full_name || e.email)}</b><br><small>${esc(e.employee_code || e.id)}</small></td><td>${status(e.role || 'employee')}</td><td>${money(e.total)}</td><td>${money(e.due)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No eligible employee records returned.</td></tr>'}</tbody></table></div></section><section class="panel"><div class="panel-head"><div><h2>Commission payment ledger</h2><p>Automatically awarded for paid or cleared packages; administrators are excluded.</p></div><span class="count">${money(sum(rows.filter(x => !['paid', 'settled'].includes((x.status || '').toLowerCase()))))} outstanding</span></div>${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Package / reference</th><th>Employee</th><th>Type</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(c => { const stateName = (c.status || '').toLowerCase(); return `<tr><td><b>${esc(c.reference || c.order_id || c.package_id || '—')}</b></td><td>${esc(c.employee_id)}</td><td>${status(c.commission_type || c.type || 'package payment')}</td><td>${money(c.amount)}</td><td>${status(c.status)}</td><td>${stateName === 'pending' ? `<button class="row-btn approve" data-commission="${c.id}">Approve</button>` : stateName === 'approved' ? `<button class="row-btn paid" data-paid="${c.id}">Mark paid</button>` : '—'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">No eligible commission rows exist yet.</div>'}</section>`; }
// Package actions use the backend status vocabulary: registered -> paid -> cleared -> collected.
// A collected/released package is never allowed to move backwards from this console.
async function legacy_openShipment_3(id) { const pkg = (state.data.packages || []).find(x => x.id === id); if (!pkg)
    return toast('Package was not found. Refresh and try again.', 'error'); const current = (pkg.status || 'registered').toLowerCase(); const choice = prompt(`Update ${id}\n\n1 = Registered (unpaid)\n2 = Paid\n3 = Cleared (payment received / ready for release)\n4 = Collected (released to client)\n\nCurrent status: ${current}`, '3'); if (choice === null)
    return; const selected = { 1: 'registered', 2: 'paid', 3: 'cleared', 4: 'collected', registered: 'registered', paid: 'paid', cleared: 'cleared', collected: 'collected' }[String(choice).trim().toLowerCase()]; if (!selected)
    return toast('Choose Registered, Paid, Cleared or Collected.', 'error'); if (['collected', 'released'].includes(current) && selected !== current)
    return toast('A collected package cannot be downgraded.', 'error'); const now = new Date().toISOString(), patch = { status: selected }; if (['paid', 'cleared'].includes(selected))
    patch.paid_at = pkg.paid_at || now; if (selected === 'cleared')
    patch.cleared_at = pkg.cleared_at || now; if (selected === 'collected')
    patch.collected_at = pkg.collected_at || now; try {
    await request(`rest/v1/cargo_packages?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch) });
    toast(`Package ${id} updated to ${selected}.`);
    await refreshData();
}
catch (e) {
    toast(`Package update failed: ${e.message}`, 'error');
} }
async function legacy_copyReminder_3(id) { const pkg = (state.data.packages || []).find(x => x.id === id); if (!pkg)
    return; const language = prompt('Choose reminder language:\n1 = English\n2 = Chinese', '1'); if (language === null)
    return; const name = pkg.consignee || 'Customer', tracking = pkg.id; const english = `Hello ${name}, this is DEX Cargo. This is a reminder that your package (${tracking}) is currently in our Nairobi warehouse. Please come and pick it up. Thank you.`; const chinese = `您好，${name}。这里是 DEX Cargo。提醒您：您的包裹（${tracking}）目前在我们内罗毕的仓库。请您前来领取。谢谢。`; const message = ['2', 'zh', 'chinese'].includes(String(language).trim().toLowerCase()) ? chinese : english; try {
    await navigator.clipboard.writeText(message);
    toast('Customer reminder copied to clipboard.');
}
catch {
    toast(message);
} }
function legacy_shipments_4() { const rows = state.data.packages || [], pending = rows.filter(x => ['registered', 'awaiting_payment', 'received'].includes((x.status || '').toLowerCase())), settled = rows.filter(x => !['registered', 'awaiting_payment', 'received'].includes((x.status || '').toLowerCase())); return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search package, client or phone"></div></section>${packageTable(pending, 'Still unpaid / pending release')}${packageTable(settled, 'Paid, cleared and collected packages')}`; }
function legacy_commissions_4() { const staff = (state.data.employees || []).filter(e => (e.role || '').toLowerCase() !== 'admin'), allowed = new Set(staff.flatMap(e => [e.id, e.employee_code]).filter(Boolean)), rows = (state.data.commissions || []).filter(x => !allowed.size || allowed.has(x.employee_id)), paid = rows.filter(x => ['paid', 'settled'].includes((x.status || '').toLowerCase())), approved = rows.filter(x => (x.status || '').toLowerCase() === 'approved'), pending = rows.filter(x => (x.status || '').toLowerCase() === 'pending'), sum = a => a.reduce((s, x) => s + Number(x.amount || 0), 0), byEmployee = staff.map(e => { const own = rows.filter(x => x.employee_id === e.id || x.employee_id === e.employee_code); return { ...e, total: sum(own), due: sum(own.filter(x => !['paid', 'settled'].includes((x.status || '').toLowerCase()))) }; }); return `<section class="metrics commission-metrics">${metric('Commission records', rows.length, 'Admin roles are excluded', 'blue')}${metric('Awaiting approval', money(sum(pending)), `${pending.length} record${pending.length === 1 ? '' : 's'}`, 'amber')}${metric('Approved to pay', money(sum(approved)), `${approved.length} record${approved.length === 1 ? '' : 's'}`, 'red')}${metric('Paid to staff', money(sum(paid)), `${paid.length} record${paid.length === 1 ? '' : 's'}`, 'green')}</section><section class="panel"><div class="panel-head"><div><h2>Employee commission accumulation</h2><p>Eligible roles only: sales rep, sales manager and logistics manager.</p></div></div><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Role</th><th>Accumulated</th><th>Outstanding</th></tr></thead><tbody>${byEmployee.map(e => `<tr><td><b>${esc(e.full_name || e.email)}</b><br><small>${esc(e.employee_code || e.id)}</small></td><td>${status(e.role || 'employee')}</td><td>${money(e.total)}</td><td>${money(e.due)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No commission yet</td></tr>'}</tbody></table></div></section><section class="panel"><div class="panel-head"><div><h2>Commission payment ledger</h2><p>Automatically awarded for paid or cleared packages; administrators are excluded.</p></div><span class="count">${money(sum(rows.filter(x => !['paid', 'settled'].includes((x.status || '').toLowerCase()))))} outstanding</span></div>${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Package / reference</th><th>Employee</th><th>Type</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(c => { const stateName = (c.status || '').toLowerCase(); return `<tr><td><b>${esc(c.reference || c.order_id || c.package_id || '—')}</b></td><td>${esc(c.employee_id)}</td><td>${status(c.commission_type || c.type || 'package payment')}</td><td>${money(c.amount)}</td><td>${status(c.status)}</td><td>${stateName === 'pending' ? `<button class="row-btn approve" data-commission="${c.id}">Approve</button>` : stateName === 'approved' ? `<button class="row-btn paid" data-paid="${c.id}">Mark paid</button>` : '—'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">No commission yet</div>'}</section>`; }
function packageDialog(content) { const modal = document.createElement('div'); modal.className = 'package-dialog-backdrop'; modal.innerHTML = `<div class="package-dialog">${content}<button class="dialog-close" aria-label="Close">×</button></div>`; document.body.append(modal); modal.querySelector('.dialog-close').onclick = () => modal.remove(); modal.addEventListener('click', e => { if (e.target === modal)
    modal.remove(); }); return modal; }
async function copyText(text) { try {
    await navigator.clipboard.writeText(text);
    return true;
}
catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
} }
function legacy_copyReminder_4(id) { const pkg = (state.data.packages || []).find(x => String(x.id) === String(id)); if (!pkg)
    return toast('Package was not found. Refresh and try again.', 'error'); const name = pkg.consignee || 'Customer', tracking = pkg.id; const english = `Hello ${name}, this is DEX Cargo. This is a reminder that your package (${tracking}) is currently in our Nairobi warehouse. Please come and pick it up. Thank you.`; const chinese = `您好，${name}。这里是 DEX Cargo。提醒您：您的包裹（${tracking}）目前在我们内罗毕的仓库。请您前来领取。谢谢。`; const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · CLIENT REMINDER</p><h2>Copy package reminder</h2><p>Choose the message language for ${esc(name)}.</p><div class="dialog-actions"><button class="primary" data-copy-language="en">Copy English</button><button class="secondary" data-copy-language="zh">复制中文</button></div>`); modal.querySelectorAll('[data-copy-language]').forEach(button => button.onclick = async () => { const ok = await copyText(button.dataset.copyLanguage === 'zh' ? chinese : english); toast(ok ? 'Customer reminder copied to clipboard.' : 'Could not copy automatically; please try again.', 'error'); if (ok)
    modal.remove(); }); }
function legacy_openShipment_4(id) { const pkg = (state.data.packages || []).find(x => String(x.id) === String(id)); if (!pkg)
    return toast('Package was not found. Refresh and try again.', 'error'); const current = (pkg.status || 'registered').toLowerCase(), locked = ['collected', 'released'].includes(current); const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PACKAGE STATUS</p><h2>Update ${esc(pkg.id)}</h2><p>Current status: <b>${esc(current)}</b>${locked ? ' — collected packages cannot be moved backwards.' : ''}</p><div class="status-actions">${[['registered', 'Registered · unpaid'], ['paid', 'Paid'], ['cleared', 'Cleared · ready for release'], ['collected', 'Collected · released to client']].map(([value, label]) => `<button class="row-btn ${value === current ? 'selected-status' : ''}" data-package-status="${value}" ${locked && value !== current ? 'disabled' : ''}>${label}</button>`).join('')}</div>`); modal.querySelectorAll('[data-package-status]').forEach(button => button.onclick = async () => { const selected = button.dataset.packageStatus; if (locked && selected !== current)
    return; const now = new Date().toISOString(), patch = { status: selected }; if (['paid', 'cleared'].includes(selected))
    patch.paid_at = pkg.paid_at || now; if (selected === 'cleared')
    patch.cleared_at = pkg.cleared_at || now; if (selected === 'collected')
    patch.collected_at = pkg.collected_at || now; try {
    button.disabled = true;
    await request(`rest/v1/cargo_packages?id=eq.${encodeURIComponent(pkg.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch) });
    modal.remove();
    toast(`Package ${pkg.id} updated to ${selected}.`);
    await refreshData();
}
catch (e) {
    button.disabled = false;
    toast(`Package update failed: ${e.message}`, 'error');
} }); }
function legacy_bind_8() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); $('#evidence-type')?.addEventListener('change', e => { const image = e.target.value === 'IMAGE'; $('#image-field').style.display = image ? '' : 'none'; $('#note-field').style.display = image ? '' : 'none'; $('#text-field').style.display = image ? 'none' : ''; }); document.querySelectorAll('[data-evidence-image]').forEach(b => b.addEventListener('click', () => viewEvidenceImage(b.dataset.evidenceImage))); document.querySelectorAll('[data-evidence-thumb]').forEach(loadEvidenceThumbnail); document.querySelectorAll('[data-evidence-text]').forEach(b => b.addEventListener('click', () => viewEvidenceText(b.dataset.evidenceText))); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); document.querySelectorAll('[data-photo]').forEach(b => { loadPackagePhoto(b); b.addEventListener('click', () => viewPhoto(b.dataset.photo)); }); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); }
/* Department workspaces. These declarations deliberately sit last: this project
   keeps earlier compatibility implementations in the same renderer file. */
function normalizeRole(value) { const r = String(value || '').toLowerCase().trim().replace(/[ -]/g, '_'); return ({ admin: 'admin', administrator: 'admin', sales_rep: 'sales_rep', sales_representative: 'sales_rep', salesrepresentative: 'sales_rep', sr: 'sales_rep', sales_manager: 'sales_manager', salesmanager: 'sales_manager', sm: 'sales_manager', logistics_manager: 'logistics_manager', logisticsmanager: 'logistics_manager', lm: 'logistics_manager', logistics: 'logistics_manager', finance_manager: 'finance_manager', financemanager: 'finance_manager', finance: 'finance_manager', fm: 'finance_manager' })[r] || r; }
function roleLabel(role) { return ({ admin: 'DEX Admin', sales_rep: 'Sales Representative', sales_manager: 'Sales Manager', logistics_manager: 'Logistics Manager', finance_manager: 'Finance Manager' })[role] || 'Team member'; }
async function hydrateIdentity() { const uid = state.session.user.id; const [profiles, roles] = await Promise.all([request(`rest/v1/profiles?id=eq.${encodeURIComponent(uid)}&select=*`).catch(() => []), request(`rest/v1/user_roles?user_id=eq.${encodeURIComponent(uid)}&select=*`).catch(() => [])]); state.profile = profiles?.[0] || { email: state.session.user.email, full_name: state.session.user.email }; state.role = normalizeRole(roles?.[0]?.role || state.profile?.role); if (!state.role)
    throw new Error('No dashboard role is assigned to this account. Ask an administrator to assign a company role.'); state.page = 'overview'; }
function legacy_navItems_1(role) { const admin = [['overview', 'Overview', '◫'], ['shipments', 'Packages', '▣'], ['payments', 'Payments', '◉'], ['staff', 'Staff', '♙'], ['commissions', 'Commissions', '◈'], ['announcements', 'Announcements', '◌'], ['audit', 'Audit log', '◷']]; const salesRep = [['overview', 'My overview', '◫'], ['my_packages', 'My packages', '▣'], ['reminders', 'Client reminders', '◌'], ['my_commissions', 'My commissions', '◈'], ['announcements', 'Announcements', '◌']]; const salesManager = [['overview', 'Sales overview', '◫'], ['sales_packages', 'Sales packages', '▣'], ['team_performance', 'Team performance', '◈'], ['commissions', 'Team commissions', '◈'], ['announcements', 'Announcements', '◌']]; const logistics = [['overview', 'Warehouse overview', '◫'], ['warehouse_packages', 'Warehouse packages', '▣'], ['payments', 'Payment evidence', '◉'], ['release_queue', 'Release queue', '✓'], ['announcements', 'Announcements', '◌']]; const finance = [['overview', 'Finance overview', '◫'], ['finance_invoices', 'Invoices & billing', '▣'], ['payments', 'Payment evidence', '◉'], ['finance_receivables', 'Receivables', '◈'], ['finance_expenses', 'Expenses', '◌'], ['finance_payables', 'Payables', '◌'], ['finance_profitability', 'Package profitability', '◫'], ['finance_tax', 'KRA & tax', '✓'], ['finance_reports', 'Reports', '◷']]; return role === 'admin' ? admin : role === 'sales_rep' ? salesRep : role === 'sales_manager' ? salesManager : role === 'logistics_manager' ? logistics : finance; }
function shell(content) { const role = state.role || 'admin', name = role === 'admin' ? 'DEX Admin' : (state.profile?.full_name || state.profile?.name || state.session?.user?.email || 'DEX team'); return `<div class="app-shell page-${esc(state.page)} role-${esc(role)}"><div class="mobile-nav-scrim" id="mobile-nav-scrim"></div><aside class="sidebar" id="desktop-navigation"><div class="brand"><img src="assets/dex-logo.png" onerror="this.style.display='none'"><div><b>DEX</b><span>logistics</span></div></div><div class="role-chip">${esc(roleLabel(role))}</div><nav>${navItems(role).map(([id, label, icon]) => `<button class="nav-item ${state.page === id ? 'active' : ''}" data-page="${id}" title="${esc(label)}" aria-label="${esc(label)}"><i>${icon}</i><span class="label">${esc(label)}</span></button>`).join('')}</nav><div class="sidebar-bottom"><button class="nav-item" id="signout" title="Sign out" aria-label="Sign out"><i>↪</i><span class="label">Sign out</span></button></div></aside><main><header class="topbar"><button class="mobile-menu-toggle" id="mobile-menu-toggle" type="button" aria-label="Open navigation menu" aria-controls="desktop-navigation">☰ <span>Menu</span></button><div><p class="eyebrow">DEX LOGISTICS · ${esc(roleLabel(role)).toUpperCase()}</p><h1>${esc(pageTitle())}</h1></div><div class="top-actions"><button class="refresh-btn" id="refresh">↻ Refresh data</button><div class="user"><span>${esc(String(name).slice(0, 1).toUpperCase())}</span><div><b>${esc(name)}</b><small>${role === 'admin' ? '' : esc(roleLabel(role))}</small></div></div></div></header><div id="toast"></div><div class="content">${content}</div></main></div>`; }
function legacy_pageTitle_1() { const labels = { overview: 'Overview', my_packages: 'My packages', reminders: 'Client reminders', my_commissions: 'My commissions', sales_packages: 'Sales packages', team_performance: 'Team performance', warehouse_packages: 'Warehouse packages', release_queue: 'Release queue', finance_invoices: 'Invoices & billing', finance_receivables: 'Receivables', finance_expenses: 'Expenses', finance_payables: 'Payables', finance_profitability: 'Package profitability', finance_tax: 'KRA & tax', finance_reports: 'Reports', shipments: 'Packages', payments: 'Payments', staff: 'Staff', commissions: 'Commissions', announcements: 'Announcements', audit: 'Audit log' }; return labels[state.page] || 'DEX Admin'; }
function packageValue(p) { return Number(p.cost ?? p.price ?? p.amount ?? p.total ?? 0) || 0; }
function clearedPackage(p) { return ['cleared', 'collected', 'released'].includes(String(p.status || '').toLowerCase()); }
function pendingPackage(p) { return ['registered', 'awaiting_payment', 'received', 'paid'].includes(String(p.status || '').toLowerCase()); }
function myPackages() { const rows = state.data.packages || [], me = [state.profile?.id, state.session?.user?.id, state.profile?.email, state.session?.user?.email, state.profile?.full_name, state.profile?.name].filter(Boolean).map(x => String(x).toLowerCase()); return rows.filter(p => ['sales_rep', 'sales_rep_id', 'sales_rep_email', 'employee_id', 'registered_by', 'assigned_to', 'created_by'].some(key => me.includes(String(p[key] || '').toLowerCase()))); }
function roleMetrics(rows) { const cleared = rows.filter(clearedPackage), pending = rows.filter(pendingPackage), value = cleared.reduce((n, p) => n + packageValue(p), 0), outstanding = pending.reduce((n, p) => n + packageValue(p), 0); return { cleared, pending, value, outstanding }; }
function departmentOverview() { const all = state.data.packages || [], role = state.role, rows = role === 'sales_rep' ? myPackages() : all, stats = roleMetrics(rows), notices = (state.data.notifications || []).filter(n => String(n.status || '').toUpperCase() === 'PENDING').length; let cards; if (role === 'sales_rep')
    cards = [metric('My packages', rows.length, 'Packages assigned to you', 'blue'), metric('Cleared value', money(stats.value), 'Cleared packages only', 'green'), metric('Pending client payments', stats.pending.length, 'Awaiting payment or release', 'amber'), metric('My commission', money((state.data.commissions || []).filter(c => String(c.employee_id || c.employee_email || '').toLowerCase().includes(String(state.session?.user?.id || '').toLowerCase())).reduce((n, c) => n + Number(c.amount || c.commission_amount || 0), 0)), 'Live commission records', 'blue')];
else if (role === 'logistics_manager')
    cards = [metric('Warehouse packages', all.length, 'Registered packages in the workflow', 'blue'), metric('Ready to release', stats.cleared.length, 'Cleared, collected or released', 'green'), metric('Pending evidence', notices, 'Evidence awaiting a package link', 'amber'), metric('Pending payment value', money(stats.outstanding), 'Registered / pending-release packages', 'red')];
else if (role === 'finance_manager')
    cards = [metric('Company revenue', money(stats.value), 'Cleared package value', 'green'), metric('Receivables', money(stats.outstanding), 'Packages still pending payment / release', 'amber'), metric('Evidence to reconcile', notices, 'Payment evidence awaiting link', 'blue'), metric('Cleared packages', stats.cleared.length, 'Revenue recognised packages', 'green')];
else
    cards = [metric('Sales packages', all.length, 'Company package portfolio', 'blue'), metric('Cleared value', money(stats.value), 'Cleared package value', 'green'), metric('Still unpaid', stats.pending.length, 'Pending payment / release', 'amber'), metric('Sales team', ((state.data.employees) || []).filter(e => String(e.role || '').toLowerCase().includes('sales')).length, 'Registered sales roles', 'blue')]; const intro = role === 'finance_manager' ? 'Finance data is calculated from current package and payment records. Expense, tax and invoice integrations can be connected when their backend tables are available.' : role === 'sales_rep' ? 'Follow up your assigned packages and send client reminders from one workspace.' : role === 'logistics_manager' ? 'Monitor warehouse flow and safely link payment evidence before release.' : 'See live commercial performance from the shared package database.'; return `<div class="role-banner"><div><span>${esc(roleLabel(role))} workspace</span><h2>${esc(intro)}</h2></div><button class="primary" data-goto="${role === 'logistics_manager' || role === 'finance_manager' ? 'payments' : role === 'sales_rep' ? 'my_packages' : 'sales_packages'}">Open work queue →</button></div><section class="metrics">${cards.join('')}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>Package money flow</h2><p>Package values reflect their backend status.</p></div></div><div class="flow"><div><b>${rows.length}</b><span>registered packages</span><i style="width:100%"></i></div><div><b>${stats.pending.length}</b><span>pending payment / release</span><i style="width:${Math.max(8, stats.pending.length / Math.max(1, rows.length) * 100)}%"></i></div><div><b>${stats.cleared.length}</b><span>cleared / released</span><i style="width:${Math.max(8, stats.cleared.length / Math.max(1, rows.length) * 100)}%"></i></div></div></article><article class="panel"><div class="panel-head"><div><h2>Quick actions</h2><p>Tools available to your department.</p></div></div><div class="quick-grid">${role === 'sales_rep' ? `<button data-goto="my_packages">View assigned packages</button><button data-goto="reminders">Copy client reminder</button><button data-goto="my_commissions">View commissions</button>` : role === 'logistics_manager' ? `<button data-goto="warehouse_packages">Review warehouse packages</button><button data-goto="payments">Link payment evidence</button><button data-goto="release_queue">Open release queue</button>` : role === 'finance_manager' ? `<button data-goto="finance_receivables">Review receivables</button><button data-goto="payments">Reconcile evidence</button><button data-goto="finance_reports">Open reports</button>` : `<button data-goto="sales_packages">Review packages</button><button data-goto="team_performance">View team performance</button><button data-goto="commissions">Review commissions</button>`}</div></article></section><section class="panel"><div class="panel-head"><div><h2>Latest packages</h2><p>Live records from the shared backend.</p></div></div>${packageTable(rows.slice(0, 8), '')}</section>`; }
function departmentPackages(title, rows, actions = true) { return `<section class="role-banner compact"><div><span>${esc(roleLabel(state.role))}</span><h2>${esc(title)}</h2></div><button class="text-btn" data-goto="overview">Back to overview →</button></section>${packageTable(rows, '')}`; }
function remindersView() { const rows = myPackages(); return `<section class="panel"><div class="panel-head"><div><h2>Client reminders</h2><p>Choose a package then copy its English or Chinese warehouse reminder.</p></div></div>${packageTable(rows, '')}</section>`; }
function performanceView() { const rows = state.data.packages || [], staff = (state.data.employees || []).filter(e => String(e.role || '').toLowerCase().includes('sales')); return `<section class="panel"><div class="panel-head"><div><h2>Sales team performance</h2><p>Current package flow by registered sales staff.</p></div></div>${staff.length ? staff.map(e => { const name = e.full_name || e.name || e.email; const assigned = rows.filter(p => String(p.sales_rep || p.assigned_to || p.registered_by || '').toLowerCase().includes(String(name).toLowerCase())); const total = assigned.reduce((n, p) => n + packageValue(p), 0); return `<div class="staff-performance"><div><b>${esc(name)}</b><small>${esc(e.role || 'Sales')}</small></div><div><b>${assigned.length}</b><small>packages</small></div><div><b>${money(total)}</b><small>package value</small></div></div>`; }).join('') : '<div class="empty">No registered sales staff returned from the backend.</div>'}</section>`; }
function releaseQueue() { const rows = (state.data.packages || []).filter(p => clearedPackage(p)); return departmentPackages('Cleared package release queue', rows); }
function financeModule(title, description, rows, emptyText) { return `<section class="role-banner compact"><div><span>FINANCE MANAGER</span><h2>${esc(title)}</h2><p>${esc(description)}</p></div></section>${rows?.length ? `<section class="panel">${packageTable(rows, '')}</section>` : `<section class="panel finance-empty"><h2>${esc(title)}</h2><p>${esc(emptyText || 'This workspace will become live when the corresponding finance backend table is connected.')}</p><span>Backend setup pending</span></section>`}`; }
function legacy_financeView_1(page) { const rows = state.data.packages || [], pending = rows.filter(pendingPackage), cleared = rows.filter(clearedPackage); if (page === 'finance_receivables')
    return financeModule('Receivables', 'Registered packages remain receivable until payment evidence is linked and the package is cleared.', pending, 'No outstanding package receivables are currently returned.'); if (page === 'finance_profitability')
    return financeModule('Package profitability', 'Cleared package values are available now; cost, expense and margin fields can be connected with finance backend data.', cleared, 'No cleared packages are available for profitability review.'); const config = { finance_invoices: ['Invoices & billing', 'Create and manage invoice records when the finance invoice backend is available.'], finance_expenses: ['Expenses', 'Expense capture, category approval and monthly reporting are ready for the finance backend connection.'], finance_payables: ['Payables', 'Supplier bills and payment approvals will appear here once supplier and expense tables are connected.'], finance_tax: ['KRA & tax', 'KRA/eTIMS readiness, invoice references and statutory reporting will be connected to the finance integration.'], finance_reports: ['Reports', 'Exportable revenue, receivables, expense and cash-flow reports will be supplied by the finance reporting backend.'] }[page] || ['Finance workspace', '']; return financeModule(config[0], config[1], null); }
function legacy_roleContent_1() { const role = state.role; if (role === 'admin') {
    const views = { overview, shipments, payments, staff, commissions, announcements, audit };
    return (views[state.page] || overview)();
} if (state.page === 'overview')
    return departmentOverview(); if (role === 'sales_rep') {
    if (state.page === 'my_packages')
        return departmentPackages('My assigned packages', myPackages());
    if (state.page === 'reminders')
        return remindersView();
    if (state.page === 'my_commissions')
        return commissions();
} if (role === 'sales_manager') {
    if (state.page === 'sales_packages')
        return departmentPackages('Sales packages', state.data.packages || []);
    if (state.page === 'team_performance')
        return performanceView();
    if (state.page === 'commissions')
        return commissions();
} if (role === 'logistics_manager') {
    if (state.page === 'warehouse_packages')
        return departmentPackages('Warehouse packages', state.data.packages || []);
    if (state.page === 'payments')
        return payments();
    if (state.page === 'release_queue')
        return releaseQueue();
} if (role === 'finance_manager') {
    if (state.page === 'payments')
        return payments();
    return financeView(state.page);
} return departmentOverview(); }
function announcements() { return broadcasts(); }
function render() { if (!state.session)
    return renderLogin(); $('#app').innerHTML = shell(state.busy ? loading() : roleContent()); bind(); }
window.addEventListener('error', event => { app.innerHTML = `<div class="empty">Unable to start DEX Admin Console: ${esc(event.error?.message || event.message)}<br>Please share this message with support.</div>`; });
// Responsive navigation is delegated once because the shell is re-rendered after every action.
document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const root = document.querySelector(".app-shell");
    if (!root)
        return;
    if (target?.closest("#mobile-menu-toggle")) {
        const open = !root.classList.contains("mobile-menu-open");
        root.classList.toggle("mobile-menu-open", open);
        document.querySelector("#mobile-menu-toggle")?.setAttribute("aria-expanded", String(open));
    }
    else if (target?.closest("#mobile-nav-scrim") || target?.closest(".nav-item[data-page]")) {
        root.classList.remove("mobile-menu-open");
        document.querySelector("#mobile-menu-toggle")?.setAttribute("aria-expanded", "false");
    }
});
document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape")
        return;
    const root = document.querySelector(".app-shell");
    root?.classList.remove("mobile-menu-open");
    document.querySelector("#mobile-menu-toggle")?.setAttribute("aria-expanded", "false");
});
(async () => { state.connection = { ...DEFAULT_CONNECTION, ...await window.dexAdmin.getConnection() }; state.session = await window.dexAdmin.getSession(); if (state.session && state.connection.url && state.connection.key) {
    try {
        await hydrateIdentity();
        await refreshData();
    }
    catch (e) {
        await window.dexAdmin.clearSession();
        state.session = null;
        toast(e.message, 'error');
        renderLogin();
    }
}
else
    renderLogin(); })();
/* Live Finance Workspace --------------------------------------------------
   Kept at the end of this legacy renderer so these production implementations
   override the earlier compatibility placeholders without changing DEX UI. */
async function financeRequest(path, options = {}) { return adminRequest(`/api/public/finance/${path}`, options); }
function financeRows() { return state.data.finance || { invoices: [], expenses: [], closes: [], approvals: [], packages: [], payment_notifications: [], settings: null }; }
function amount(value) { return Number(value || 0) || 0; }
function financeInvoiceTotal() { return financeRows().invoices.reduce((sum, x) => sum + amount(x.total), 0); }
function financeExpensesTotal() { return financeRows().expenses.filter(x => ['approved', 'paid'].includes(String(x.status).toLowerCase())).reduce((sum, x) => sum + amount(x.amount), 0); }
async function refreshData() {
    const previous = state.data || {};
    const errors = [];
    state.busy = Object.keys(previous).length === 0;
    render();
    const get = async (key, path) => {
        try {
            return await request(path);
        }
        catch (error) {
            errors.push({ key, error });
            console.warn(`Could not refresh ${key}`, error);
            return Array.isArray(previous[key]) ? previous[key] : [];
        }
    };
    const loadEmployees = async () => {
        try {
            const result = await adminRequest('/api/public/admin/employees');
            return result.employees || [];
        }
        catch (primaryError) {
            try {
                return await request('rest/v1/employees?select=*&order=full_name.asc') || [];
            }
            catch (error) {
                errors.push({ key: 'employees', error });
                console.warn('Could not refresh employees', error);
                return Array.isArray(previous.employees) ? previous.employees : [];
            }
        }
    };
    const canLoadRevenue = ['admin', 'finance_manager'].includes(String(state.role || '').toLowerCase());
    const [packages, notifications, commissions, audits, broadcasts, employees, revenue, finance] = await Promise.all([
        get('packages', 'rest/v1/cargo_packages?select=*&order=registered_at.desc&limit=500'),
        get('notifications', 'rest/v1/payment_notifications?select=*&order=uploaded_at.desc&limit=200'),
        get('commissions', 'rest/v1/commissions?select=*&order=created_at.desc&limit=300'),
        get('audits', 'rest/v1/audit_logs?select=*&order=timestamp.desc&limit=150'),
        get('broadcasts', 'rest/v1/broadcast_messages?select=*&order=timestamp.desc&limit=50'),
        loadEmployees(),
        canLoadRevenue ? adminRequest('/api/public/revenue-summary').catch(error => { errors.push({ key: 'revenue', error }); console.warn('Could not refresh revenue summary', error); return previous.revenue ?? null; }) : Promise.resolve(previous.revenue ?? null),
        (state.role === 'finance_manager' || state.role === 'admin') ? financeRequest('workspace').catch(error => { errors.push({ key: 'finance', error }); console.warn('Finance workspace unavailable', error); return previous.finance ?? null; }) : Promise.resolve(previous.finance ?? null)
    ]);
    state.data = { packages, notifications, commissions, audits, broadcasts, employees, revenue, finance };
    state.busy = false;
    render();
    if (errors.some(item => item.error?.status === 401)) {
        toast('Your session could not be refreshed. Existing data was kept; sign out and back in to reconnect.', 'error');
    }
    else if (errors.length) {
        toast('Some live data could not be refreshed. Previously loaded records were kept.', 'error');
    }
}
function financeModal(title, inner) { const modal = document.createElement('div'); modal.style.cssText = 'position:fixed;inset:0;background:#020a11d9;z-index:80;display:grid;place-items:center;padding:18px;overflow:auto'; modal.innerHTML = `<div style="position:relative;width:min(620px,100%);max-height:92vh;overflow:auto;background:#0d1e2b;border:1px solid #34536a;border-radius:16px;padding:28px"><button class="modal-close" style="position:absolute;right:15px;top:10px;border:0;background:transparent;color:#fff;font-size:24px">×</button><p class="eyebrow">DEX LOGISTICS · FINANCE</p><h2>${esc(title)}</h2>${inner}</div>`; document.body.append(modal); modal.querySelector('.modal-close').onclick = () => modal.remove(); return modal; }
function packageOptions(selected = '') { return (state.data.packages || []).map(p => `<option value="${esc(p.id)}" ${String(p.id) === String(selected) ? 'selected' : ''}>${esc(p.id)} · ${esc(p.consignee)} · ${money(packageValue(p))}</option>`).join(''); }
function newInvoice() { const modal = financeModal('Create package invoice', `<p class="muted">Create a draft invoice from a registered DEX package. It can be approved and submitted to Deitax afterwards.</p><form id="finance-invoice-form"><label>Package<select name="package_id" required><option value="">Choose package…</option>${packageOptions()}</select></label><label>Customer name<input name="customer_name" required placeholder="Client name"></label><label>Customer phone<input name="customer_phone" placeholder="07…"></label><label>Due date<input name="due_date" type="date"></label><label>Payment method<select name="payment_method"><option value="mpesa">M-Pesa</option><option value="bank">Bank transfer</option><option value="cash">Cash</option><option value="other">Other</option></select></label><label>VAT rate (%)<input name="tax_rate" type="number" min="0" step="0.01" value="0"></label><label>Notes<textarea name="notes" placeholder="Optional internal note"></textarea></label><button class="primary wide">Create draft invoice</button></form>`); modal.querySelector('#finance-invoice-form').onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), pkg = (state.data.packages || []).find(p => String(p.id) === String(f.package_id)); if (!pkg)
    return toast('Select a package.', 'error'); const customer = String(f.customer_name || pkg.consignee || '').trim(); try {
    await financeRequest('invoices', { method: 'POST', body: JSON.stringify({ customer_name: customer, customer_phone: f.customer_phone || pkg.phone || null, due_date: f.due_date || null, payment_method: f.payment_method, tax_rate: Number(f.tax_rate || 0), notes: f.notes || null, items: [{ description: `DEX cargo package ${pkg.tracking_number || pkg.id}`, quantity: 1, unit_price: packageValue(pkg), package_id: pkg.id }] }) });
    modal.remove();
    toast('Draft invoice created in the shared finance ledger.');
    await refreshData();
}
catch (err) {
    toast(`Invoice was not created: ${err.message}`, 'error');
} }; }
function newExpense() { const modal = financeModal('Record expense', `<form id="finance-expense-form"><label>Supplier<input name="supplier_name" required placeholder="Supplier or payee"></label><label>Category<select name="category"><option>Operations</option><option>Transport</option><option>Warehouse</option><option>Utilities</option><option>Payroll</option><option>Marketing</option><option>Professional services</option><option>Other</option></select></label><label>Amount (KES)<input name="amount" type="number" min="0" step="0.01" required></label><label>Expense date<input name="expense_date" type="date" value="${new Date().toISOString().slice(0, 10)}"></label><label>Payment method<select name="payment_method"><option value="mpesa">M-Pesa</option><option value="bank">Bank transfer</option><option value="cash">Cash</option><option value="credit">Credit</option></select></label><label>Package (optional)<select name="package_id"><option value="">Not package-specific</option>${packageOptions()}</select></label><label>Receipt URL (optional)<input name="receipt_url" placeholder="https://…"></label><label>Description<textarea name="description" placeholder="What was purchased and why?"></textarea></label><button class="primary wide">Submit expense</button></form>`); modal.querySelector('#finance-expense-form').onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try {
    await financeRequest('expenses', { method: 'POST', body: JSON.stringify({ ...f, amount: Number(f.amount) }) });
    modal.remove();
    toast('Expense submitted to the shared finance ledger.');
    await refreshData();
}
catch (err) {
    toast(`Expense was not saved: ${err.message}`, 'error');
} }; }
async function financeInvoiceAction(id, action) { try {
    await financeRequest('invoices', { method: 'PATCH', body: JSON.stringify({ invoice_id: id, action }) });
    toast(`Invoice ${action}d.`);
    await refreshData();
}
catch (e) {
    toast(`Invoice action failed: ${e.message}`, 'error');
} }
async function financeExpenseAction(id, action) { try {
    await financeRequest('expenses', { method: 'PATCH', body: JSON.stringify({ expense_id: id, action }) });
    toast(`Expense marked ${action}.`);
    await refreshData();
}
catch (e) {
    toast(`Expense action failed: ${e.message}`, 'error');
} }
async function submitEtims(id) { try {
    const result = await financeRequest('submit-etims', { method: 'POST', body: JSON.stringify({ invoice_id: id }) });
    toast(result.ok ? `eTIMS receipt accepted${result.control_code ? ` · ${result.control_code}` : ''}.` : 'Invoice submitted to Deitax and is awaiting confirmation.');
    await refreshData();
}
catch (e) {
    toast(`eTIMS submission failed: ${e.message}`, 'error');
} }
function financeInvoiceTable(invoices) { return `<div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Client</th><th>Total</th><th>Due</th><th>Status</th><th>eTIMS / action</th></tr></thead><tbody>${invoices.map(x => { const state = String(x.status || 'draft').toLowerCase(); const etims = x.etims_control_code || x.etims_invoice_number || x.etims_submission_id; return `<tr><td><b>${esc(x.invoice_number)}</b><br><small>${date(x.created_at)}</small></td><td>${esc(x.customer_name)}<br><small>${esc(x.customer_phone)}</small></td><td>${money(x.total)}</td><td>${x.due_date ? esc(x.due_date) : '—'}</td><td>${status(state)}</td><td>${etims ? `<b>${esc(etims)}</b>` : state === 'draft' ? `<button class="row-btn" data-finance-invoice="${x.id}" data-finance-action="approve">Approve</button> <button class="row-btn" data-finance-etims="${x.id}">Send eTIMS</button>` : state === 'approved' || state === 'submitted' ? `<button class="row-btn" data-finance-etims="${x.id}">Send / retry eTIMS</button>` : '—'}</td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">No invoices have been created yet.</td></tr>'}</tbody></table></div>`; }
function financeExpensesTable(expenses) { return `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Supplier</th><th>Category</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>${expenses.map(x => { const s = String(x.status || 'draft').toLowerCase(); return `<tr><td>${esc(x.expense_date)}</td><td><b>${esc(x.supplier_name)}</b><br><small>${esc(x.description)}</small></td><td>${esc(x.category)}</td><td>${money(x.amount)}</td><td>${status(s)}</td><td>${s === 'submitted' ? `<button class="row-btn" data-finance-expense="${x.id}" data-finance-expense-action="approve">Approve</button>` : s === 'approved' ? `<button class="row-btn" data-finance-expense="${x.id}" data-finance-expense-action="paid">Mark paid</button>` : '—'}</td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">No expenses have been recorded yet.</td></tr>'}</tbody></table></div>`; }
function financeView(page) { const f = financeRows(), packages = f.packages?.length ? f.packages : (state.data.packages || []), pending = packages.filter(pendingPackage), cleared = packages.filter(clearedPackage), invoices = f.invoices || [], expenses = f.expenses || []; const revenue = cleared.reduce((n, p) => n + packageValue(p), 0), expensesPaid = financeExpensesTotal(), invoiced = financeInvoiceTotal(), etims = f.settings?.etims_status || 'not connected'; if (!state.data.finance)
    return `<section class="panel finance-empty"><h2>Finance backend not available</h2><p>The desktop app is ready, but the hosted backend has not yet been deployed with the finance API or the finance SQL migrations have not been applied.</p><span>Run the finance migrations and deploy the latest backend.</span></section>`; if (page === 'finance_invoices')
    return `<section class="role-banner compact"><div><span>LIVE FINANCE LEDGER</span><h2>Invoices & billing</h2><p>Create package invoices, approve them and submit to eTIMS from one queue.</p></div><button class="primary" data-finance-new-invoice>+ New invoice</button></section><section class="metrics">${metric('Invoice value', money(invoiced), 'All ledger invoices', 'blue')}${metric('Outstanding invoices', money(invoices.filter(x => !['accepted', 'cancelled', 'credited'].includes(String(x.status).toLowerCase())).reduce((n, x) => n + amount(x.total), 0)), 'Draft, approved or submitted', 'amber')}${metric('Accepted eTIMS', invoices.filter(x => String(x.status).toLowerCase() === 'accepted').length, 'KRA receipt accepted', 'green')}</section><section class="panel">${financeInvoiceTable(invoices)}</section>`; if (page === 'finance_expenses')
    return `<section class="role-banner compact"><div><span>LIVE FINANCE LEDGER</span><h2>Expenses</h2><p>Capture, approve and mark operating costs paid.</p></div><button class="primary" data-finance-new-expense>+ Record expense</button></section><section class="metrics">${metric('Approved / paid', money(expensesPaid), 'Included in profit view', 'red')}${metric('Awaiting approval', expenses.filter(x => String(x.status).toLowerCase() === 'submitted').length, 'Submitted expenses', 'amber')}${metric('Expense records', expenses.length, 'Shared ledger entries', 'blue')}</section><section class="panel">${financeExpensesTable(expenses)}</section>`; if (page === 'finance_receivables')
    return `<section class="role-banner compact"><div><span>LIVE PACKAGE RECEIVABLES</span><h2>Receivables</h2><p>Packages remain receivable until payment evidence is linked and cleared.</p></div><button class="primary" data-goto="payments">Reconcile evidence →</button></section><section class="metrics">${metric('Outstanding value', money(pending.reduce((n, p) => n + packageValue(p), 0)), 'Pending payment / release', 'amber')}${metric('Outstanding packages', pending.length, 'Needs follow-up', 'red')}${metric('Payment evidence', f.payment_notifications.filter(n => String(n.status).toUpperCase() !== 'LINKED').length, 'Awaiting package link', 'blue')}</section>${packageTable(pending, 'Open receivables')}`; if (page === 'finance_payables')
    return `<section class="role-banner compact"><div><span>LIVE PAYABLES</span><h2>Payables</h2><p>Approved supplier expenses waiting for settlement.</p></div><button class="primary" data-finance-new-expense>+ Record payable</button></section><section class="metrics">${metric('Due to suppliers', money(expenses.filter(x => ['submitted', 'approved'].includes(String(x.status).toLowerCase())).reduce((n, x) => n + amount(x.amount), 0)), 'Submitted or approved expenses', 'amber')}${metric('Paid expenses', money(expenses.filter(x => String(x.status).toLowerCase() === 'paid').reduce((n, x) => n + amount(x.amount), 0)), 'Settled costs', 'green')}</section><section class="panel">${financeExpensesTable(expenses.filter(x => ['submitted', 'approved', 'paid'].includes(String(x.status).toLowerCase())))}</section>`; if (page === 'finance_profitability')
    return `<section class="role-banner compact"><div><span>LIVE PROFITABILITY</span><h2>Package profitability</h2><p>Revenue is recognised from cleared package values; approved and paid operating expenses reduce the result.</p></div></section><section class="metrics">${metric('Cleared revenue', money(revenue), 'Cleared packages only', 'green')}${metric('Operating expenses', money(expensesPaid), 'Approved / paid ledger costs', 'red')}${metric('Operating margin', money(revenue - expensesPaid), 'Before commissions and tax', 'blue')}</section>${packageTable(cleared, 'Revenue-recognised packages')}`; if (page === 'finance_tax')
    return `<section class="role-banner compact"><div><span>DEITAX · KRA eTIMS</span><h2>KRA & tax</h2><p>Monitor eTIMS readiness and submit approved invoices. Provider credentials stay only on the backend.</p></div></section><section class="metrics">${metric('eTIMS status', String(etims).replaceAll('_', ' '), 'From finance settings', 'blue')}${metric('KRA PIN', f.settings?.kra_pin || 'Not configured', 'Legal entity setting', 'amber')}${metric('Submission queue', invoices.filter(x => !['accepted', 'cancelled', 'credited'].includes(String(x.status).toLowerCase())).length, 'Invoice action required', 'red')}</section><section class="panel"><div class="panel-head"><div><h2>eTIMS submissions</h2><p>Accepted invoices show their returned control code.</p></div></div>${financeInvoiceTable(invoices)}</section>`; if (page === 'finance_reports')
    return `<section class="role-banner compact"><div><span>LIVE REPORTING</span><h2>Finance reports</h2><p>Export current ledger data for daily operations and management review.</p></div><button class="primary" data-finance-export>Export finance CSV</button></section><section class="metrics">${metric('Recognised revenue', money(revenue), 'Cleared packages', 'green')}${metric('Invoiced', money(invoiced), 'Finance invoice ledger', 'blue')}${metric('Expenses', money(expensesPaid), 'Approved / paid', 'red')}${metric('Operating result', money(revenue - expensesPaid), 'Before commissions and tax', 'amber')}</section><section class="panel"><div class="panel-head"><div><h2>Month-end closes</h2><p>Close records are retained in the backend audit trail.</p></div></div><div class="table-wrap"><table><thead><tr><th>Period</th><th>Revenue</th><th>Expenses</th><th>Commissions</th><th>Net profit</th><th>Status</th></tr></thead><tbody>${(f.closes || []).map(x => `<tr><td>${esc(x.period)}</td><td>${money(x.revenue)}</td><td>${money(x.expenses)}</td><td>${money(x.commissions)}</td><td>${money(x.net_profit)}</td><td>${status(x.status)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No closed accounting periods yet.</td></tr>'}</tbody></table></div></section>`; return departmentOverview(); }
function exportFinance() { const f = financeRows(), lines = ['Type,Reference,Date,Counterparty,Amount,Status', ...(f.invoices || []).map(x => ['Invoice', x.invoice_number, x.issue_date, x.customer_name, x.total, x.status]), ...(f.expenses || []).map(x => ['Expense', x.id, x.expense_date, x.supplier_name, -amount(x.amount), x.status])].map(row => row.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines], { type: 'text/csv' })); a.download = `dex-finance-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href); }
function legacy_bind_9() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); $('#evidence-type')?.addEventListener('change', e => { const image = e.target.value === 'IMAGE'; $('#image-field').style.display = image ? '' : 'none'; $('#note-field').style.display = image ? '' : 'none'; $('#text-field').style.display = image ? 'none' : ''; }); document.querySelectorAll('[data-evidence-image]').forEach(b => b.addEventListener('click', () => viewEvidenceImage(b.dataset.evidenceImage))); document.querySelectorAll('[data-evidence-thumb]').forEach(loadEvidenceThumbnail); document.querySelectorAll('[data-evidence-text]').forEach(b => b.addEventListener('click', () => viewEvidenceText(b.dataset.evidenceText))); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); document.querySelectorAll('[data-photo]').forEach(b => { loadPackagePhoto(b); b.addEventListener('click', () => viewPhoto(b.dataset.photo)); }); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); document.querySelector('[data-finance-new-invoice]')?.addEventListener('click', newInvoice); document.querySelector('[data-finance-new-expense]')?.addEventListener('click', newExpense); document.querySelector('[data-finance-export]')?.addEventListener('click', exportFinance); document.querySelectorAll('[data-finance-invoice]').forEach(b => b.addEventListener('click', () => financeInvoiceAction(b.dataset.financeInvoice, b.dataset.financeAction))); document.querySelectorAll('[data-finance-expense]').forEach(b => b.addEventListener('click', () => financeExpenseAction(b.dataset.financeExpense, b.dataset.financeExpenseAction))); document.querySelectorAll('[data-finance-etims]').forEach(b => b.addEventListener('click', () => submitEtims(b.dataset.financeEtims))); }
/* Manifest import is available to both company administrators and Sales
   Managers. The server previews the spreadsheet before it registers packages. */
function legacy_navItems_2(role) { const admin = [['overview', 'Overview', '◫'], ['shipments', 'Packages', '▣'], ['manifests', 'Import manifest', '⇧'], ['payments', 'Payments', '◉'], ['staff', 'Staff', '♙'], ['commissions', 'Commissions', '◈'], ['announcements', 'Announcements', '◌'], ['audit', 'Audit log', '◷']]; const salesRep = [['overview', 'My overview', '◫'], ['my_packages', 'My packages', '▣'], ['reminders', 'Client reminders', '◌'], ['my_commissions', 'My commissions', '◈'], ['announcements', 'Announcements', '◌']]; const salesManager = [['overview', 'Sales overview', '◫'], ['sales_packages', 'Sales packages', '▣'], ['manifests', 'Import manifest', '⇧'], ['team_performance', 'Team performance', '◈'], ['commissions', 'Team commissions', '◈'], ['announcements', 'Announcements', '◌']]; const logistics = [['overview', 'Warehouse overview', '◫'], ['warehouse_packages', 'Warehouse packages', '▣'], ['payments', 'Payment evidence', '◉'], ['release_queue', 'Release queue', '✓'], ['announcements', 'Announcements', '◌']]; const finance = [['overview', 'Finance overview', '◫'], ['finance_invoices', 'Invoices & billing', '▣'], ['payments', 'Payment evidence', '◉'], ['finance_receivables', 'Receivables', '◈'], ['finance_expenses', 'Expenses', '◌'], ['finance_payables', 'Payables', '◌'], ['finance_profitability', 'Package profitability', '◫'], ['finance_tax', 'KRA & tax', '✓'], ['finance_reports', 'Reports', '◷']]; return role === 'admin' ? admin : role === 'sales_rep' ? salesRep : role === 'sales_manager' ? salesManager : role === 'logistics_manager' ? logistics : finance; }
function legacy_pageTitle_2() { const labels = { overview: 'Overview', manifests: 'Manifest import', my_packages: 'My packages', reminders: 'Client reminders', my_commissions: 'My commissions', sales_packages: 'Sales packages', team_performance: 'Team performance', warehouse_packages: 'Warehouse packages', release_queue: 'Release queue', finance_invoices: 'Invoices & billing', finance_receivables: 'Receivables', finance_expenses: 'Expenses', finance_payables: 'Payables', finance_profitability: 'Package profitability', finance_tax: 'KRA & tax', finance_reports: 'Reports', shipments: 'Packages', payments: 'Payments', staff: 'Staff', commissions: 'Commissions', announcements: 'Announcements', audit: 'Audit log' }; return labels[state.page] || 'DEX Admin'; }
function legacy_manifestView_1() { const rows = state.data.packages || [], groups = [['general', 'General cargo · air'], ['special', 'Special cargo · air'], ['sea', 'Sea cargo']]; return `<section class="role-banner compact"><div><span>EXCEL BULK REGISTRATION</span><h2>Import cargo manifest</h2><p>Upload General Cargo, Special Cargo, or Sea Cargo Excel files. Review extracted rows before they become shared package records.</p></div></section><section class="grid two"><article class="panel compose"><div class="panel-head"><div><h2>1. Preview Excel manifest</h2><p>Only .xlsx files. Nothing is saved until confirmation.</p></div></div><form id="manifest-form"><label>Cargo category<select name="category"><option value="general">General cargo · Air</option><option value="special">Special cargo · Air</option><option value="sea">Sea cargo</option></select></label><label>Manifest Excel file<input name="file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required></label><button class="primary wide">Read and preview manifest</button></form></article><article class="panel"><div class="panel-head"><div><h2>Current package categories</h2><p>Imported records appear immediately across dashboard package views.</p></div></div><div class="flow">${groups.map(([key, label]) => { const r = rows.filter(p => String(p.cargo_category || 'general').toLowerCase() === key); return `<div><b>${r.length}</b><span>${esc(label)}</span><i style="width:${Math.max(8, r.length / Math.max(1, rows.length) * 100)}%"></i></div>`; }).join('')}</div><p class="muted" style="margin-top:18px">The importer extracts tracking number, client, pieces, weight, CBM where present, package charge and item description, then saves each valid row as a package.</p></article></section><div id="manifest-preview"></div>`; }
async function legacy_previewManifest_1(form, commit = false) { const file = form.querySelector('input[type="file"]')?.files?.[0]; if (!file)
    throw new Error('Choose an Excel .xlsx manifest.'); if (!file.name.toLowerCase().endsWith('.xlsx'))
    throw new Error('Upload an Excel .xlsx manifest.'); if (file.size > 10 * 1024 * 1024)
    throw new Error('Manifest must be 10 MB or smaller.'); const data = new FormData(form); data.set('commit', String(commit)); let response; try {
    response = await fetch(`${ADMIN_BACKEND}/api/public/import-manifest`, { method: 'POST', headers: { Authorization: `Bearer ${state.session.access_token}` }, body: data, signal: commit ? undefined : AbortSignal.timeout(75000) });
}
catch (error) {
    if (!commit && error?.name === 'TimeoutError')
        throw new Error('Manifest preview timed out. Try a smaller workbook or retry later.');
    throw error;
} const json = await response.json().catch(() => ({ error: 'The manifest service returned an unreadable response.' })); if (!response.ok)
    throw new Error(json.error || 'Manifest import failed.'); return json; }
function legacy_renderManifestPreview_1(preview, form) { const target = $('#manifest-preview'); if (!target)
    return; const rows = Array.isArray(preview.ready) ? preview.ready.slice(0, 50) : []; const sampleNote = Number(preview.ready_rows) > rows.length ? `<p class="muted">Showing the first ${rows.length} of ${preview.ready_rows} ready packages; the full valid set will be registered.</p>` : ''; target.innerHTML = `<section class="metrics" style="margin-top:18px">${metric('Rows found', preview.total_rows, 'Excel rows read', 'blue')}${metric('Ready to register', preview.ready_rows, 'Valid new packages', 'green')}${metric('Already registered', preview.duplicate_rows, 'Skipped duplicates', 'amber')}${metric('Needs attention', preview.invalid_rows, 'Not imported', 'red')}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>2. Review extracted packages</h2><p>Only valid, non-duplicate package rows are registered.</p>${sampleNote}</div></div><div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Client</th><th>Pieces</th><th>Weight</th><th>CBM</th><th>Charge</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.tracking_number)}</b></td><td>${esc(r.consignee)}</td><td>${esc(r.pcs)}</td><td>${esc(r.weight)}</td><td>${esc(r.volume_cbm)}</td><td>${r.cost == null ? '—' : money(r.cost)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No new valid package rows to register.</td></tr>'}</tbody></table></div></article><article class="panel attention"><div class="panel-head"><div><h2>3. Confirm bulk registration</h2><p>Packages are saved into the shared cargo_packages backend table and shown on all dashboards.</p></div></div><button class="primary wide" id="manifest-commit" ${preview.ready_rows ? '' : 'disabled'}>Register ${preview.ready_rows || 0} package(s)</button><p class="muted" style="margin-top:14px">Existing tracking IDs are safely skipped. The selected cargo category is stored with every imported package.</p></article></section>`; $('#manifest-commit')?.addEventListener('click', async () => { try {
    const result = await previewManifest(form, true);
    toast(result.warning ? `${result.imported_rows || 0} packages were registered. ${result.warning}` : `${result.imported_rows || 0} packages were registered and are now available on dashboards.`, result.warning ? 'error' : undefined);
    await refreshData();
}
catch (e) {
    toast(`Manifest was not registered: ${e.message}`, 'error');
} }); }
function legacy_shipments_5() { const rows = state.data.packages || [], groups = [['general', 'General cargo · Air'], ['special', 'Special cargo · Air'], ['sea', 'Sea cargo']]; return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search package, client or phone"></div>${state.role === "admin" ? '<button class="primary" data-goto="manifests">⇧ Import manifest</button>' : ""}</section>${groups.map(([key, title]) => packageTable(rows.filter(p => String(p.cargo_category || 'general').toLowerCase() === key), title)).join('')}`; }
function legacy_roleContent_2() { const role = state.role; if (role === 'admin') {
    const views = { overview, shipments, manifests: manifestView, payments, staff, commissions, announcements, audit };
    return (views[state.page] || overview)();
} if (state.page === 'overview')
    return departmentOverview(); if (role === 'sales_rep') {
    if (state.page === 'my_packages')
        return departmentPackages('My assigned packages', myPackages());
    if (state.page === 'reminders')
        return remindersView();
    if (state.page === 'my_commissions')
        return commissions();
} if (role === 'sales_manager') {
    if (state.page === 'manifests')
        return manifestView();
    if (state.page === 'sales_packages')
        return departmentPackages('Sales packages', state.data.packages || []);
    if (state.page === 'team_performance')
        return performanceView();
    if (state.page === 'commissions')
        return commissions();
} if (role === 'logistics_manager') {
    if (state.page === 'warehouse_packages')
        return departmentPackages('Warehouse packages', state.data.packages || []);
    if (state.page === 'payments')
        return payments();
    if (state.page === 'release_queue')
        return releaseQueue();
} if (role === 'finance_manager') {
    if (state.page === 'payments')
        return payments();
    return financeView(state.page);
} return departmentOverview(); }
function legacy_bind_10() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); $('#evidence-type')?.addEventListener('change', e => { const image = e.target.value === 'IMAGE'; $('#image-field').style.display = image ? '' : 'none'; $('#note-field').style.display = image ? '' : 'none'; $('#text-field').style.display = image ? 'none' : ''; }); $('#manifest-form')?.addEventListener('submit', async (e) => { e.preventDefault(); const button = e.target.querySelector('button'); try {
    button.disabled = true;
    button.textContent = 'Reading manifest…';
    renderManifestPreview(await previewManifest(e.target, false), e.target);
}
catch (err) {
    toast(`Manifest preview failed: ${err.message}`, 'error');
}
finally {
    button.disabled = false;
    button.textContent = 'Read and preview manifest';
} }); document.querySelectorAll('[data-evidence-image]').forEach(b => b.addEventListener('click', () => viewEvidenceImage(b.dataset.evidenceImage))); document.querySelectorAll('[data-evidence-thumb]').forEach(loadEvidenceThumbnail); document.querySelectorAll('[data-evidence-text]').forEach(b => b.addEventListener('click', () => viewEvidenceText(b.dataset.evidenceText))); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); document.querySelectorAll('[data-photo]').forEach(b => { loadPackagePhoto(b); b.addEventListener('click', () => viewPhoto(b.dataset.photo)); }); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); document.querySelector('[data-finance-new-invoice]')?.addEventListener('click', newInvoice); document.querySelector('[data-finance-new-expense]')?.addEventListener('click', newExpense); document.querySelector('[data-finance-export]')?.addEventListener('click', exportFinance); document.querySelectorAll('[data-finance-invoice]').forEach(b => b.addEventListener('click', () => financeInvoiceAction(b.dataset.financeInvoice, b.dataset.financeAction))); document.querySelectorAll('[data-finance-expense]').forEach(b => b.addEventListener('click', () => financeExpenseAction(b.dataset.financeExpense, b.dataset.financeExpenseAction))); document.querySelectorAll('[data-finance-etims]').forEach(b => b.addEventListener('click', () => submitEtims(b.dataset.financeEtims))); }
/* External carrier lookup. Results are deliberately opened in the user's
   default browser: tracking providers block embedded/automated scraping. */
function trackingNumber(pkg) { return String(pkg?.tracking_number || pkg?.id || '').trim(); }
function openTrackingProvider(provider, number) { const code = encodeURIComponent(number); const url = provider === '17track' ? `https://t.17track.net/en#nums=${code}` : `https://parcelsapp.com/en/tracking/${code}`; window.dexAdmin.openExternal(url).then(ok => { if (!ok)
    toast('Could not open the tracking provider.', 'error'); }); }
function legacy_trackPackage_1(id) { const pkg = (state.data.packages || []).find(p => String(p.id) === String(id) || String(p.tracking_number) === String(id)); const number = trackingNumber(pkg); if (!number)
    return toast('This package has no tracking number.', 'error'); const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · EXTERNAL TRACKING</p><h2>Track ${esc(number)}</h2><p>17TRACK is the primary lookup. If it does not return an event, use ParcelsApp as the fallback.</p><div class="status-actions"><button class="row-btn selected-status" data-open-tracker="17track">Open 17TRACK</button><button class="row-btn" data-open-tracker="parcels">Open ParcelsApp fallback</button></div><p class="muted" style="margin-top:14px">The tracking number is passed to the chosen provider. DEX does not save or scrape their tracking results.</p>`); modal.querySelectorAll('[data-open-tracker]').forEach(button => button.onclick = () => { openTrackingProvider(button.dataset.openTracker, number); modal.remove(); }); }
function legacy_packageTable_2(rows, title = 'Packages') { return `<section class="panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} package${rows.length === 1 ? '' : 's'}</p></div></div><div class="table-wrap"><table><thead><tr><th>Package image</th><th>Tracking</th><th>Client</th><th>Route / freight</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => `<tr><td>${x.package_photo_url ? `<button class="package-thumb" data-photo="${esc(x.package_photo_url)}"><img alt="Package image"><span>View</span></button>` : '<div class="package-thumb empty-thumb">No image</div>'}</td><td><b>${esc(x.tracking_number || x.id)}</b></td><td>${esc(x.consignee)}<br><small>${esc(x.phone)}</small></td><td>${esc(x.origin)} → ${esc(x.dest)}<br><small>${esc(x.mode || x.cargo_category || 'Freight mode not set')}</small></td><td>${money(packageValue(x))}</td><td>${status(x.status)}</td><td><button class="row-btn" data-external-track="${esc(x.id || x.tracking_number)}">Track</button> <button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button> <button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No packages in this group.</td></tr>'}</tbody></table></div></section>`; }
function legacy_bind_11() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); $('#evidence-type')?.addEventListener('change', e => { const image = e.target.value === 'IMAGE'; $('#image-field').style.display = image ? '' : 'none'; $('#note-field').style.display = image ? '' : 'none'; $('#text-field').style.display = image ? 'none' : ''; }); $('#manifest-form')?.addEventListener('submit', async (e) => { e.preventDefault(); const button = e.target.querySelector('button'); try {
    button.disabled = true;
    button.textContent = 'Reading manifest…';
    renderManifestPreview(await previewManifest(e.target, false), e.target);
}
catch (err) {
    toast(`Manifest preview failed: ${err.message}`, 'error');
}
finally {
    button.disabled = false;
    button.textContent = 'Read and preview manifest';
} }); document.querySelectorAll('[data-external-track]').forEach(b => b.addEventListener('click', () => trackPackage(b.dataset.externalTrack))); document.querySelectorAll('[data-evidence-image]').forEach(b => b.addEventListener('click', () => viewEvidenceImage(b.dataset.evidenceImage))); document.querySelectorAll('[data-evidence-thumb]').forEach(loadEvidenceThumbnail); document.querySelectorAll('[data-evidence-text]').forEach(b => b.addEventListener('click', () => viewEvidenceText(b.dataset.evidenceText))); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); document.querySelectorAll('[data-photo]').forEach(b => { loadPackagePhoto(b); b.addEventListener('click', () => viewPhoto(b.dataset.photo)); }); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); document.querySelector('[data-finance-new-invoice]')?.addEventListener('click', newInvoice); document.querySelector('[data-finance-new-expense]')?.addEventListener('click', newExpense); document.querySelector('[data-finance-export]')?.addEventListener('click', exportFinance); document.querySelectorAll('[data-finance-invoice]').forEach(b => b.addEventListener('click', () => financeInvoiceAction(b.dataset.financeInvoice, b.dataset.financeAction))); document.querySelectorAll('[data-finance-expense]').forEach(b => b.addEventListener('click', () => financeExpenseAction(b.dataset.financeExpense, b.dataset.financeExpenseAction))); document.querySelectorAll('[data-finance-etims]').forEach(b => b.addEventListener('click', () => submitEtims(b.dataset.financeEtims))); }
// External public tracking is a sales follow-up tool. Administrators and the
// warehouse/finance teams keep their operational package view uncluttered.
function legacy_packageTable_3(rows, title = 'Packages') { const canTrack = ['sales_rep', 'sales_manager'].includes(state.role); return `<section class="panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} package${rows.length === 1 ? '' : 's'}</p></div></div><div class="table-wrap"><table><thead><tr><th>Package image</th><th>Tracking</th><th>Client</th><th>Route / freight</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => `<tr><td>${x.package_photo_url ? `<button class="package-thumb" data-photo="${esc(x.package_photo_url)}"><img alt="Package image"><span>View</span></button>` : '<div class="package-thumb empty-thumb">No image</div>'}</td><td><b>${esc(x.tracking_number || x.id)}</b></td><td>${esc(x.consignee)}<br><small>${esc(x.phone)}</small></td><td>${esc(x.origin)} → ${esc(x.dest)}<br><small>${esc(x.mode || x.cargo_category || 'Freight mode not set')}</small></td><td>${money(packageValue(x))}</td><td>${status(x.status)}</td><td>${canTrack ? `<button class="row-btn" data-external-track="${esc(x.id || x.tracking_number)}">Track</button> ` : ''}<button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button> <button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No packages in this group.</td></tr>'}</tbody></table></div></section>`; }
// DEX current operational overrides.
function reminderMessage(pkg, language) { const name = pkg.consignee || 'Customer', tracking = pkg.tracking_number || pkg.id; return language === 'zh' ? `${tracking} ${name}\n您好，以上空运货物已完成清关，今天可以提货。\n提货地址：Kivi Milimani Hotel & apartment。\nMilimani Road, Nairobi, Kenya\n联系人 1：Thomas 0790821517（中文）\n联系人 2：John 0720329499（本地）` : `${tracking} ${name}\nHello, the above air freight has cleared customs and can be picked up today.\nPickup address: Kivi Milimani Hotel & apartment.\nMilimani Road, Nairobi, Kenya\nContact person 1: Thomas 0790821517 (Chinese)\nContact person 2: John 0720329499 (Local)`; }
function copyReminder(id) { const pkg = (state.data.packages || []).find(x => String(x.id) === String(id)); if (!pkg)
    return toast('Package was not found. Refresh and try again.', 'error'); const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · CLIENT REMINDER</p><h2>Copy package reminder</h2><p>Choose the message language for ${esc(pkg.consignee || 'Customer')}.</p><div class="dialog-actions"><button class="primary" data-copy-language="en">Copy English</button><button class="secondary" data-copy-language="zh">复制中文</button></div>`); modal.querySelectorAll('[data-copy-language]').forEach(button => button.onclick = async () => { const ok = await copyText(reminderMessage(pkg, button.dataset.copyLanguage)); toast(ok ? 'Customer reminder copied to clipboard.' : 'Could not copy automatically; please try again.', 'error'); if (ok)
    modal.remove(); }); }
function commissionEligibleEmployees() { return (state.data.employees || []).filter(e => !['admin', 'finance_manager'].includes(String(e.role || '').toLowerCase())); }
function commissions() { const staff = commissionEligibleEmployees(), allowed = new Set(staff.flatMap(e => [e.id, e.employee_code]).filter(Boolean)), rows = (state.data.commissions || []).filter(x => !allowed.size || allowed.has(x.employee_id)), sum = a => a.reduce((s, x) => s + Number(x.amount || x.commission_amount || 0), 0), byEmployee = staff.map(e => { const own = rows.filter(x => x.employee_id === e.id || x.employee_id === e.employee_code); return { ...e, total: sum(own), outstanding: sum(own.filter(x => !['paid', 'settled'].includes(String(x.status || '').toLowerCase()))) }; }); return `<section class="panel"><div class="panel-head"><div><h2>Employee commissions</h2><p>Finance Managers and Administrators do not receive commission.</p></div><span class="count">${money(sum(rows.filter(x => !['paid', 'settled'].includes(String(x.status || '').toLowerCase()))))} outstanding</span></div><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Role</th><th>Commission earned</th><th>Outstanding</th></tr></thead><tbody>${byEmployee.map(e => `<tr><td><b>${esc(e.full_name || e.email)}</b><br><small>${esc(e.employee_code || '—')}</small></td><td>${esc(e.role)}</td><td>${money(e.total)}</td><td>${money(e.outstanding)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No commission yet</td></tr>'}</tbody></table></div></section><section class="panel"><div class="panel-head"><div><h2>Commission ledger</h2><p>Package-payment commissions from the backend.</p></div></div>${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Package / reference</th><th>Employee</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(c => { const s = String(c.status || '').toLowerCase(); return `<tr><td>${esc(c.reference || c.order_id || c.package_id || '—')}</td><td>${esc(c.employee_id)}</td><td>${money(c.amount || c.commission_amount)}</td><td>${status(c.status)}</td><td>${s === 'pending' ? `<button class="row-btn approve" data-commission="${c.id}">Approve</button>` : s === 'approved' ? `<button class="row-btn paid" data-paid="${c.id}">Mark paid</button>` : '—'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">No commission yet</div>'}</section>`; }
function staff() { const rows = state.data.employees || [], eligible = commissionEligibleEmployees(), commissions = state.data.commissions || [], totals = eligible.map(e => ({ ...e, earned: commissions.filter(c => c.employee_id === e.id || c.employee_id === e.employee_code).reduce((s, c) => s + Number(c.amount || c.commission_amount || 0), 0) })), max = Math.max(1, ...totals.map(x => x.earned)); return `<section class="panel"><div class="panel-head"><div><h2>Employee commissions</h2><p>Live commission totals. Administrators and Finance Managers are excluded.</p></div></div>${totals.map(e => `<div style="display:grid;grid-template-columns:170px 1fr 100px;gap:12px;align-items:center;margin:13px 0"><b>${esc(e.full_name)}</b><div style="height:11px;background:#173044;border-radius:20px;overflow:hidden"><i style="display:block;height:100%;width:${e.earned / max * 100}%;background:linear-gradient(90deg,#3ea8fa,#49d4a5)"></i></div><span>${money(e.earned)}</span></div>`).join('') || '<div class="empty">No commission yet</div>'}</section><section class="toolbar"><p class="muted">Manage staff through the secured DEX administrator backend.</p><button class="primary" id="add-staff">+ Add team member</button></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Code</th><th>Role</th><th>Access</th><th></th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.full_name)}</b><br><small>${esc(x.email)}</small></td><td>${esc(x.employee_code)}</td><td>${status(x.role)}</td><td><button class="toggle ${x.is_active ? 'on' : ''}" data-employee="${x.id}" data-active="${x.is_active}"><i></i>${x.is_active ? 'Active' : 'Inactive'}</button></td><td>${x.role === 'admin' ? '—' : `<button class="row-btn" data-delete-employee="${x.id}">Delete</button>`}</td></tr>`).join('')}</tbody></table></div></section>`; }
function overview() { const p = state.data.packages || [], summary = state.data.revenue || {}, now = new Date(), inMonth = x => { const d = new Date(x.cleared_at || x.paid_at || x.registered_at || x.imported_at || x.created_at || 0); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); }, cleared = p.filter(x => ['cleared', 'collected', 'released'].includes(String(x.status || '').toLowerCase())), unpaid = p.filter(x => ['registered', 'awaiting_payment', 'received'].includes(String(x.status || '').toLowerCase())), monthly = p.filter(inMonth), monthCleared = monthly.filter(x => ['cleared', 'collected', 'released'].includes(String(x.status || '').toLowerCase())), value = xs => xs.reduce((s, x) => s + packageValue(x), 0), totalRevenue = Number(summary.revenue?.total ?? summary.gross_income ?? value(cleared)), pendingValue = Number(summary.pending_release?.value ?? summary.packages?.pending_release_value ?? value(unpaid)), monthRevenue = value(monthCleared), max = Math.max(1, monthly.length, unpaid.length, cleared.length); return `<section class="role-banner compact"><div><span>DEX ADMIN · ${esc(now.toLocaleString('en-KE', { month: 'long', year: 'numeric' }).toUpperCase())}</span><h2>Monthly operations snapshot</h2><p>Live package, payment and revenue figures from the shared backend.</p></div></section><section class="metrics">${metric('This month: packages', monthly.length, 'Registered this calendar month', 'blue')}${metric('This month: cleared', monthCleared.length, money(monthRevenue) + ' recognised revenue', 'green')}${metric('Pending payments', unpaid.length, money(pendingValue) + ' pending release', 'red')}${metric('Total company revenue', money(totalRevenue), 'Cleared package value', 'amber')}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>Monthly package flow</h2><p>Current package status from the backend.</p></div></div><div class="flow">${[['this month registered', monthly.length], ['still unpaid', unpaid.length], ['cleared / released', cleared.length]].map(([n, c]) => `<div><b>${c}</b><span>${n}</span><i style="width:${Math.max(8, c / max * 100)}%"></i></div>`).join('')}</div></article><article class="panel treasury"><div class="panel-head"><div><h2>Monthly money flow</h2><p>Only cleared or released packages are revenue.</p></div></div><div class="treasury-grid"><div><small>This-month revenue</small><b>${money(monthRevenue)}</b></div><div><small>Total revenue</small><b>${money(totalRevenue)}</b></div><div><small>Pending value</small><b>${money(pendingValue)}</b></div><div><small>Cleared packages</small><b>${cleared.length}</b></div></div></article></section><section class="panel"><div class="panel-head"><div><h2>Latest packages</h2><p>Live package records, including imported manifests.</p></div><button class="text-btn" data-goto="shipments">View all →</button></div>${packageTable(p.slice(0, 10), '')}</section>`; }
// Packages are always a live operational list. Monthly grouping is used only
// for overview metrics; never filter package records by month.
function livePackageRows() { return state.data.packages || []; }
function legacy_packageTable_4(rows, title = 'Packages') { const canTrack = String(state.role || '').toLowerCase() !== 'finance_manager'; return `<section class="panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} live package${rows.length === 1 ? '' : 's'}</p></div></div><div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Client</th><th>Category</th><th>Route / freight</th><th>Pieces</th><th>Weight</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.tracking_number || x.id)}</b></td><td>${esc(x.consignee)}${x.phone ? `<br><small>${esc(x.phone)}</small>` : ''}</td><td>${status(x.cargo_category || 'general')}</td><td>${esc(x.origin || '—')} → ${esc(x.dest || '—')}<br><small>${esc(x.mode || '—')}</small></td><td>${esc(x.pcs ?? '—')}</td><td>${esc(x.weight ?? '—')}</td><td>${money(packageValue(x))}</td><td>${status(x.status)}</td><td>${canTrack ? `<button class="row-btn" data-external-track="${esc(x.id || x.tracking_number)}">Track</button> ` : ''}<button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button> <button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`).join('') || '<tr><td colspan="9" class="muted">No packages in this category.</td></tr>'}</tbody></table></div></section>`; }
function legacy_shipments_6() { return ""; }
// Use the backend tracking agent first; retain provider links when an optional
// carrier API is unavailable or the endpoint has not yet been deployed.
async function trackPackage(id) { const pkg = (state.data.packages || []).find(p => String(p.id) === String(id) || String(p.tracking_number) === String(id)); const number = trackingNumber(pkg) || String(id || '').trim(); if (!number)
    return toast('This package has no tracking number.', 'error'); try {
    const result = await adminRequest(`/api/public/track?number=${encodeURIComponent(number)}`);
    const events = (result.events || []).slice(0, 8).map(e => `<div class="action"><span>◉</span><div><b>${esc(e.status || 'Update')}</b><small>${esc(e.location || '')} · ${esc(e.time ? date(e.time) : '')}</small></div></div>`).join('') || '<p class="muted">No carrier checkpoints yet.</p>';
    const links = result.manual_lookup || {};
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · LIVE TRACKING</p><h2>${esc(number)}</h2><p><b>${esc(result.latest_status || 'No external update')}</b> · ${result.found_in_system ? 'DEX package found' : 'Not in DEX packages'}</p>${events}<div class="status-actions"><button class="row-btn" data-open-tracker="17track">Open 17TRACK</button><button class="row-btn" data-open-tracker="parcels">Open ParcelsApp</button></div>`);
    modal.querySelectorAll('[data-open-tracker]').forEach(b => b.onclick = () => { openTrackingProvider(b.dataset.openTracker, number); modal.remove(); });
}
catch (e) {
    toast(`Tracking service unavailable: ${e.message}`, 'error');
    openTrackingProvider('17track', number);
} }
async function saveEtimsSettings(form) { const values = Object.fromEntries(new FormData(form)); try {
    const result = await financeRequest('etims-settings', { method: 'PUT', body: JSON.stringify({ ...values, vat_registered: values.vat_registered === 'on' }) });
    if (state.data.finance)
        state.data.finance.settings = result.settings;
    toast(`eTIMS profile saved · status: ${String(result.settings?.etims_status || 'not_connected').replaceAll('_', ' ')}`);
    render();
}
catch (e) {
    toast(`eTIMS profile could not be saved: ${e.message}`, 'error');
} }
function etimsFinanceView() { const f = financeRows(), s = f.settings || {}; return `<section class="role-banner compact"><div><span>DEITAX · KRA eTIMS</span><h2>KRA & tax profile</h2><p>Maintain the legal entity profile used for compliant invoices. Connection status is calculated by the backend from profile completeness and configured Deitax secrets.</p></div></section><section class="grid two"><article class="panel compose"><div class="panel-head"><div><h2>eTIMS business profile</h2><p>Finance Managers and Administrators can update these settings.</p></div></div><form id="etims-settings-form"><label>Legal business name<input name="legal_name" value="${esc(s.legal_name || '')}" required></label><label>KRA PIN<input name="kra_pin" value="${esc(s.kra_pin || '')}" placeholder="P051234567X" pattern="P[0-9]{9}[A-Za-z]" required></label><label>Branch name<input name="branch_name" value="${esc(s.branch_name || '')}" required></label><label>Invoice prefix<input name="invoice_prefix" value="${esc(s.invoice_prefix || 'DEX')}" maxlength="12" required></label><label>eTIMS provider<select name="etims_provider"><option value="deitax" ${s.etims_provider !== 'none' ? 'selected' : ''}>Deitax</option><option value="none" ${s.etims_provider === 'none' ? 'selected' : ''}>Not configured</option></select></label><label>Operating mode<select name="etims_mode"><option value="not_configured" ${s.etims_mode === 'not_configured' ? 'selected' : ''}>Not configured</option><option value="sandbox" ${s.etims_mode === 'sandbox' ? 'selected' : ''}>Sandbox</option><option value="production" ${s.etims_mode === 'production' ? 'selected' : ''}>Production</option></select></label><label>eTIMS business ID<input name="etims_business_id" value="${esc(s.etims_business_id || '')}" placeholder="Optional provider business ID"></label><label class="check-row"><input type="checkbox" name="vat_registered" ${s.vat_registered ? 'checked' : ''}> VAT registered</label><button class="primary wide">Save eTIMS profile</button></form></article><article class="panel"><div class="panel-head"><div><h2>Connection readiness</h2><p>The server never trusts a manually entered “connected” status.</p></div></div><div class="treasury-grid"><div><small>Derived status</small><b>${esc(String(s.etims_status || 'not_connected').replaceAll('_', ' '))}</b></div><div><small>Provider credentials</small><b>${f.provider_credentials_configured ? 'Configured' : 'Not configured'}</b></div><div><small>Last checked</small><b>${date(s.etims_last_checked_at)}</b></div><div><small>KRA PIN</small><b>${esc(s.kra_pin || 'Not configured')}</b></div></div><p class="muted" style="margin-top:18px">Add <code>DEITAX_API_URL</code> and <code>DEITAX_API_KEY</code> as backend secrets before production submissions can be accepted.</p></article></section><section class="panel"><div class="panel-head"><div><h2>Invoice submission queue</h2><p>Approved invoices can be submitted after the profile is ready.</p></div></div>${financeInvoiceTable(f.invoices || [])}</section>`; }
// Manifest intake: every active DEX employee can preview and register a workbook.
// The UI displays each normalized financial field while preserving every raw
// workbook column in manifest_data for the details dialog.
function legacy_navItems_3(role) { const manifest = ['manifests', 'Import manifest', '⇧']; const admin = [['overview', 'Overview', '◫'], ['shipments', 'Packages', '▣'], manifest, ['payments', 'Payments', '◉'], ['staff', 'Staff', '♙'], ['commissions', 'Commissions', '◈'], ['announcements', 'Announcements', '◌'], ['audit', 'Audit log', '◷']]; const salesRep = [['overview', 'My overview', '◫'], ['my_packages', 'My packages', '▣'], manifest, ['reminders', 'Client reminders', '◌'], ['my_commissions', 'My commissions', '◈'], ['announcements', 'Announcements', '◌']]; const salesManager = [['overview', 'Sales overview', '◫'], ['sales_packages', 'Sales packages', '▣'], manifest, ['team_performance', 'Team performance', '◈'], ['commissions', 'Team commissions', '◈'], ['announcements', 'Announcements', '◌']]; const logistics = [['overview', 'Warehouse overview', '◫'], ['warehouse_packages', 'Warehouse packages', '▣'], manifest, ['payments', 'Payment evidence', '◉'], ['release_queue', 'Release queue', '✓'], ['announcements', 'Announcements', '◌']]; const finance = [['overview', 'Finance overview', '◫'], ['finance_invoices', 'Invoices & billing', '▣'], ['payments', 'Payment evidence', '◉'], ['finance_receivables', 'Receivables', '◈'], ['finance_expenses', 'Expenses', '◌'], ['finance_payables', 'Payables', '◌'], ['finance_profitability', 'Package profitability', '◫'], ['finance_tax', 'KRA & tax', '✓'], ['finance_reports', 'Reports', '◷'], manifest]; return role === 'admin' ? admin : role === 'sales_rep' ? salesRep : role === 'sales_manager' ? salesManager : role === 'logistics_manager' ? logistics : finance; }
function legacy_roleContent_3() { const role = state.role; if (state.page === 'manifests')
    return manifestView(); if (role === 'admin') {
    const views = { overview, shipments, payments, staff, commissions, announcements, audit };
    return (views[state.page] || overview)();
} if (state.page === 'overview')
    return departmentOverview(); if (role === 'sales_rep') {
    if (state.page === 'my_packages')
        return departmentPackages('My assigned packages', myPackages());
    if (state.page === 'reminders')
        return remindersView();
    if (state.page === 'my_commissions')
        return commissions();
} if (role === 'sales_manager') {
    if (state.page === 'sales_packages')
        return departmentPackages('Sales packages', state.data.packages || []);
    if (state.page === 'team_performance')
        return performanceView();
    if (state.page === 'commissions')
        return commissions();
} if (role === 'logistics_manager') {
    if (state.page === 'warehouse_packages')
        return departmentPackages('Warehouse packages', state.data.packages || []);
    if (state.page === 'payments')
        return payments();
    if (state.page === 'release_queue')
        return releaseQueue();
} if (role === 'finance_manager') {
    if (state.page === 'payments')
        return payments();
    return financeView(state.page);
} return departmentOverview(); }
function manifestView() { const rows = livePackageRows(), groups = [['general', 'General cargo · air'], ['special', 'Special cargo · air'], ['sea', 'Sea cargo']]; return `<section class="role-banner compact"><div><span>EXCEL BULK REGISTRATION</span><h2>Import cargo manifest</h2><p>Any active DEX employee can upload General, Special, or Sea Cargo Excel files. Every source column is retained with the package.</p></div></section><section class="grid two"><article class="panel compose"><div class="panel-head"><div><h2>1. Preview Excel manifest</h2><p>Only .xlsx files. Nothing is saved until confirmation.</p></div></div><form id="manifest-form"><label>Cargo category<select name="category"><option value="general">General cargo · Air</option><option value="special">Special cargo · Air</option><option value="sea">Sea cargo</option></select></label><label>Manifest Excel file<input name="file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required></label><button class="primary wide">Read and preview manifest</button></form></article><article class="panel"><div class="panel-head"><div><h2>Shared package categories</h2><p>Imported records appear across every dashboard immediately.</p></div></div><div class="flow">${groups.map(([key, label]) => { const r = rows.filter(p => String(p.cargo_category || 'general').toLowerCase() === key); return `<div><b>${r.length}</b><span>${esc(label)}</span><i style="width:${Math.max(8, r.length / Math.max(1, rows.length) * 100)}%"></i></div>`; }).join('')}</div><p class="muted" style="margin-top:18px">Air cargo: tracking, contact, pieces, chargeable weight, unit price, totals in RMB/USD/KES, payment mode, date and signature. Sea cargo: receipt date/number, pieces, weight, CBM, item, client, container position and billing formula.</p></article></section><div id="manifest-preview"></div>`; }
function manifestMoney(value, currency) { const n = Number(value); return Number.isFinite(n) ? `${currency} ${n.toLocaleString('en-KE', { maximumFractionDigits: 2 })}` : '—'; }
function parseManifestData(x) { try {
    return typeof x?.manifest_data === 'string' ? JSON.parse(x.manifest_data) : x?.manifest_data || {};
}
catch {
    return {};
} }
// Supports both the new normalized backend columns and packages imported by
// earlier releases, where the Chinese 账单 value was retained only as JSON.
function seaBilling(x) { const data = parseManifestData(x), billing = data.billing || {}, raw = String(x.billing_formula ?? billing.raw ?? '').trim(), match = raw.match(/=\s*([\d,.]+)\s*(KES|RMB|USD|CNY|元|人民币)?/i) || raw.match(/([\d,.]+)\s*(KES|RMB|USD|CNY|元|人民币)/i), amount = x.billing_amount ?? billing.amount ?? (match ? Number(String(match[1]).replace(/,/g, '')) : null), rawCurrency = x.billing_currency ?? billing.currency ?? match?.[2] ?? '', currency = String(rawCurrency).toUpperCase().replace('CNY', 'RMB').replace('人民币', 'RMB').replace('元', 'RMB'); return { raw, amount: Number.isFinite(Number(amount)) ? Number(amount) : null, currency: currency || 'Calculated charge' }; }
function packagePrice(x) { const lines = []; if (x.total_price_kes != null)
    lines.push(manifestMoney(x.total_price_kes, 'KES')); if (x.total_price_usd != null)
    lines.push(manifestMoney(x.total_price_usd, 'USD')); if (x.total_price_rmb != null)
    lines.push(manifestMoney(x.total_price_rmb, 'RMB')); const bill = seaBilling(x); if (bill.amount != null)
    lines.push(manifestMoney(bill.amount, bill.currency)); if (!lines.length && x.cost != null)
    lines.push(money(packageValue(x))); return lines.join('<br>') || '—'; }
function manifestLabel(label) { const labels = { '序号': 'Manifest row', '入仓日期': 'Warehouse received date', '入仓单号': 'Warehouse receipt / tracking number', '件数': 'Pieces', '重量': 'Weight', '体积': 'Volume (CBM)', '入库品名': 'Item description', '客户名': 'Client name', '装柜位置': 'Container position', '账单': 'Calculated charge / billing formula' }; return labels[label] || label; }
function viewManifestDetails(id) { const pkg = livePackageRows().find(x => String(x.id) === String(id)); if (!pkg)
    return toast('Package was not found. Refresh and try again.', 'error'); const data = parseManifestData(pkg), columns = data.columns || {}, metadata = data.metadata || {}, bill = seaBilling(pkg), items = data.line_items || []; const section = (title, obj) => Object.keys(obj).length ? `<h3 style="margin:20px 0 8px">${esc(title)}</h3><div class="table-wrap"><table><tbody>${Object.entries(obj).map(([k, v]) => `<tr><th>${esc(manifestLabel(k))}</th><td>${esc(v ?? '—')}</td></tr>`).join('')}</tbody></table></div>` : ''; const lines = items.length ? `<h3 style="margin:20px 0 8px">Included warehouse receipt lines (${items.length})</h3><div class="table-wrap"><table><thead><tr><th>Receipt number</th><th>Pieces</th><th>Weight</th><th>CBM</th><th>Item</th></tr></thead><tbody>${items.map(item => `<tr><td><b>${esc(item.warehouse_receipt_number)}</b></td><td>${esc(item.pcs ?? '—')}</td><td>${esc(item.weight ?? '—')}</td><td>${esc(item.volume_cbm ?? '—')}</td><td>${esc(item.description ?? '—')}</td></tr>`).join('')}</tbody></table></div>` : ''; packageDialog(`<p class="eyebrow">DEX LOGISTICS · MANIFEST RECORD</p><h2>${esc(pkg.tracking_number || pkg.id)}</h2><p>${esc(pkg.consignee || 'Unassigned client')} · ${esc(String(pkg.cargo_category || 'general').toUpperCase())}</p>${bill.amount != null ? `<p><b>Calculated charge:</b> ${esc(manifestMoney(bill.amount, bill.currency))}${bill.raw ? ` · ${esc(bill.raw)}` : ''}</p>` : ''}${lines}${section('Manifest values', columns)}${section('Workbook details', metadata)}`); }
function legacy_packageTable_5(rows, title = 'Packages') { const canTrack = String(state.role || '').toLowerCase() !== 'finance_manager'; return `<section class="panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} live package${rows.length === 1 ? '' : 's'}</p></div></div><div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Client</th><th>Category</th><th>Route / freight</th><th>Pieces</th><th>Weight / CBM</th><th>Manifest price</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => { const group = parseManifestData(x).group || {}, lines = Number(group.line_count || 0); return `<tr><td><b>${esc(x.tracking_number || x.id)}</b>${lines > 1 ? `<br><small>${lines} cargo lines</small>` : ''}</td><td>${esc(x.consignee)}${x.phone ? `<br><small>${esc(x.phone)}</small>` : ''}</td><td>${status(x.cargo_category || 'general')}</td><td>${esc(x.origin || '—')} → ${esc(x.dest || '—')}<br><small>${esc(x.mode || '—')}${x.container_position ? ` · ${esc(x.container_position)}` : ''}</small></td><td>${esc(x.pcs ?? '—')}</td><td>${esc(x.chargeable_weight ?? x.weight ?? '—')}${x.volume_cbm != null ? ` kg<br><small>${esc(x.volume_cbm)} CBM</small>` : ' kg'}</td><td>${packagePrice(x)}${x.payment_mode ? `<br><small>${esc(x.payment_mode)}</small>` : ''}</td><td>${status(x.status)}</td><td>${canTrack ? `<button class="row-btn" data-external-track="${esc(x.id || x.tracking_number)}">Track</button> ` : ''}<button class="row-btn" onclick="viewManifestDetails('${String(x.id).replaceAll("'", "\\'")}')">${lines > 1 ? 'View cargo' : 'Details'}</button> <button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button> <button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="muted">No packages in this category.</td></tr>'}</tbody></table></div></section>`; }
function legacy_shipments_7() { const all = livePackageRows(), selected = state.packageCategory || 'all', rows = selected === 'cleared' ? all.filter(x => ['cleared', 'collected', 'released'].includes(String(x.status || '').toLowerCase())) : selected === 'all' ? all : all.filter(x => String(x.cargo_category || 'general').toLowerCase() === selected), tabs = [['all', 'All packages'], ['general', 'General'], ['special', 'Special'], ['sea', 'Sea'], ['cleared', 'Cleared packages']]; return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search all packages, clients or tracking numbers" oninput="const q=this.value.toLowerCase().trim();document.querySelectorAll('.table-wrap tbody tr').forEach(row=>row.hidden=!!q&&!row.textContent.toLowerCase().includes(q))"></div><div class="category-tabs">${tabs.map(([key, label]) => `<button class="${selected === key ? 'active' : ''}" onclick="state.packageCategory='${key}';render()">${label}</button>`).join('')}</div>${state.role === "admin" ? '<button class="primary" data-goto="manifests">⇧ Import manifest</button>' : ""}</section>${packageTable(rows, 'Live packages')}`; }
function renderManifestPreview(preview, form) { const target = $('#manifest-preview'); if (!target)
    return; const rows = Array.isArray(preview.ready) ? preview.ready.slice(0, 50) : []; const sampleNote = Number(preview.ready_rows) > rows.length ? `<p class="muted">Showing the first ${rows.length} of ${preview.ready_rows} ready packages; the full valid set will be registered.</p>` : ''; target.innerHTML = `<section class="metrics" style="margin-top:18px">${metric('Rows found', preview.total_rows, 'Excel rows read', 'blue')}${metric('Ready to register', preview.ready_rows, 'Valid new packages', 'green')}${metric('Already registered', preview.duplicate_rows, 'Skipped duplicates', 'amber')}${metric('Needs attention', preview.invalid_rows, 'Not imported', 'red')}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>2. Review extracted packages</h2><p>All workbook columns will be retained; key commercial values are shown below.</p></div></div><div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Client</th><th>PCS</th><th>Weight / CBM</th><th>Unit USD</th><th>RMB</th><th>USD</th><th>Calculated charge</th></tr></thead><tbody>${rows.map(r => { const bill = seaBilling(r); return `<tr><td><b>${esc(r.tracking_number)}</b></td><td>${esc(r.consignee)}</td><td>${esc(r.pcs ?? '—')}</td><td>${esc(r.weight ?? '—')}${r.volume_cbm != null ? ` / ${esc(r.volume_cbm)} CBM` : ''}</td><td>${r.unit_price_usd == null ? '—' : manifestMoney(r.unit_price_usd, 'USD')}</td><td>${r.total_price_rmb == null ? '—' : manifestMoney(r.total_price_rmb, 'RMB')}</td><td>${r.total_price_usd == null ? '—' : manifestMoney(r.total_price_usd, 'USD')}</td><td>${r.total_price_kes != null ? manifestMoney(r.total_price_kes, 'KES') : bill.amount != null ? manifestMoney(bill.amount, bill.currency) : '—'}${bill.raw ? `<br><small>${esc(bill.raw)}</small>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="8" class="muted">No new valid package rows to register.</td></tr>'}</tbody></table></div></article><article class="panel attention"><div class="panel-head"><div><h2>3. Confirm bulk registration</h2><p>Packages are saved in the shared backend and visible on all dashboards.</p></div></div><button class="primary wide" id="manifest-commit" ${preview.ready_rows ? '' : 'disabled'}>Register ${preview.ready_rows || 0} package(s)</button><p class="muted" style="margin-top:14px">Existing tracking IDs are safely skipped. KES amounts feed package value; RMB and USD remain exact source amounts.</p></article></section>`; $('#manifest-commit')?.addEventListener('click', async () => { try {
    const result = await previewManifest(form, true);
    toast(result.warning ? `${result.imported_rows || 0} packages were registered. ${result.warning}` : `${result.imported_rows || 0} packages were registered and are now available on dashboards.`, result.warning ? 'error' : undefined);
    await refreshData();
}
catch (e) {
    toast(`Manifest was not registered: ${e.message}`, 'error');
} }); }
// Manifest preview uses FormData, so it cannot use the JSON adminRequest helper.
// Refresh the staff token once when a long-running session expires instead of
// leaving the user with an unexplained Unauthorized message.
async function previewManifest(form, commit = false, retried = false) { const data = new FormData(form); data.set('commit', String(commit)); const call = () => fetch(`${ADMIN_BACKEND}/api/public/import-manifest`, { method: 'POST', headers: { Authorization: `Bearer ${state.session.access_token}` }, body: data }); let response = await call(); if (response.status === 401 && !retried && state.session?.refresh_token) {
    const refresh = await fetch(`${state.connection.url}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: state.connection.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: state.session.refresh_token }) });
    if (refresh.ok) {
        state.session = await refresh.json();
        await window.dexAdmin.saveSession(state.session);
        response = await call();
    }
} const json = await response.json().catch(() => ({ error: 'The manifest service returned an unreadable response.' })); if (!response.ok)
    throw new Error(json.error || 'Manifest import failed.'); return json; }
/* Final package, payment and tracking workspace.  These overrides sit last so
   they are the authoritative UI in the legacy single-file renderer. */
function isPaidPackage(pkg) { return ['paid', 'cleared', 'collected', 'released'].includes(String(pkg?.status || '').toLowerCase()); }
function packageState(pkg) { return status(isPaidPackage(pkg) ? 'paid' : 'unpaid'); }
function legacy_packageTable_6(rows, title = 'Packages') { return `<section class="panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} live package${rows.length === 1 ? '' : 's'}</p></div></div><div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Client</th><th>Category</th><th>Route / freight</th><th>Pieces</th><th>Weight / CBM</th><th>Manifest price</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => { const group = parseManifestData(x).group || {}, lines = Number(group.line_count || 0); return `<tr><td><b>${esc(x.tracking_number || x.id)}</b>${lines > 1 ? `<br><small>${lines} cargo lines</small>` : ''}</td><td>${esc(x.consignee)}${x.phone ? `<br><small>${esc(x.phone)}</small>` : ''}</td><td>${status(x.cargo_category || 'general')}</td><td>${esc(x.origin || '—')} → ${esc(x.dest || '—')}<br><small>${esc(x.mode || '—')}${x.container_position ? ` · ${esc(x.container_position)}` : ''}</small></td><td>${esc(x.pcs ?? '—')}</td><td>${esc(x.chargeable_weight ?? x.weight ?? '—')}${x.volume_cbm != null ? ` kg<br><small>${esc(x.volume_cbm)} CBM</small>` : ' kg'}</td><td>${packagePrice(x)}${x.payment_mode ? `<br><small>${esc(x.payment_mode)}</small>` : ''}</td><td>${packageState(x)}</td><td><button class="row-btn" onclick="viewManifestDetails('${String(x.id).replaceAll("'", "\\'")}')">${lines > 1 ? 'View cargo' : 'Details'}</button> <button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button> <button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="muted">No packages in this category.</td></tr>'}</tbody></table></div></section>`; }
function legacy_shipments_8() { const all = livePackageRows(), selected = state.packageCategory || 'all', rows = selected === 'paid' ? all.filter(isPaidPackage) : selected === 'unpaid' ? all.filter(x => !isPaidPackage(x)) : selected === 'all' ? all : all.filter(x => String(x.cargo_category || 'general').toLowerCase() === selected), tabs = [['all', 'All packages'], ['general', 'General air'], ['special', 'Special air'], ['sea', 'Sea cargo'], ['unpaid', 'Unpaid'], ['paid', 'Paid']]; return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search all packages, clients or tracking numbers" oninput="const q=this.value.toLowerCase().trim();document.querySelectorAll('.table-wrap tbody tr').forEach(row=>row.hidden=!!q&&!row.textContent.toLowerCase().includes(q))"></div><div class="category-tabs">${tabs.map(([key, label]) => `<button class="${selected === key ? 'active' : ''}" onclick="state.packageCategory='${key}';render()">${label}</button>`).join('')}</div>${state.role === "admin" ? '<button class="primary" data-goto="manifests">⇧ Import manifest</button>' : ""}</section>${packageTable(rows, 'Live packages')}`; }
function legacy_paymentLinkDialog_1(id) { const evidence = (state.data.notifications || []).find(x => String(x.id) === String(id)); const packages = livePackageRows().filter(x => !isPaidPackage(x)); if (!evidence)
    return toast('Payment evidence was not found. Refresh and try again.', 'error'); if (!packages.length)
    return toast('There are no unpaid packages available to link.', 'error'); const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RECONCILIATION</p><h2>Link payment evidence</h2><p>Select one or multiple unpaid packages. Every selected package will move to <b>Paid</b>.</p><div class="package-link-list">${packages.map(p => `<label class="check-row"><input type="checkbox" value="${esc(p.id)}" data-payment-package> <span><b>${esc(p.tracking_number || p.id)}</b><small>${esc(p.consignee || 'Unassigned client')} · ${packagePrice(p)}</small></span></label>`).join('')}</div><div class="dialog-actions"><button class="primary" data-confirm-payment-link>Link selected packages</button><button class="secondary" data-close-payment-link>Cancel</button></div>`); modal.querySelector('[data-close-payment-link]').onclick = () => modal.remove(); modal.querySelector('[data-confirm-payment-link]').onclick = async (button) => { const chosen = [...modal.querySelectorAll('[data-payment-package]:checked')].map(x => x.value); if (!chosen.length)
    return toast('Select at least one package.', 'error'); button.currentTarget.disabled = true; try {
    await adminRequest('/api/public/link-payment', { method: 'POST', body: JSON.stringify({ payment_notification_id: id, allocations: chosen.map(package_id => ({ package_id })) }) });
    modal.remove();
    toast(`${chosen.length} package${chosen.length === 1 ? '' : 's'} marked Paid.`);
    await refreshData();
}
catch (e) {
    button.currentTarget.disabled = false;
    toast(`Payment link failed: ${e.message}`, 'error');
} }; }
// DEX payment release override.  All status changes go through the secured
// backend, then the live package list is reloaded.  This prevents a package
// from appearing paid only on the desktop that performed the action.
function legacy_releasePackage_1(id) {
    const pkg = livePackageRows().find(x => String(x.id) === String(id));
    if (!pkg)
        return toast('Package was not found. Refresh and try again.', 'error');
    if (isPaidPackage(pkg))
        return toast('This package is already paid.', 'error');
    const group = parseManifestData(pkg).group || {};
    const lineCount = Number(group.line_count || group.line_items?.length || 0);
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RELEASE</p>
    <h2>Release ${esc(pkg.tracking_number || pkg.id)}</h2>
    <p>Confirm that payment has been collected. The backend will mark this package <b>Paid</b> and refresh company revenue.</p>
    <div class="release-summary"><div><small>Client</small><b>${esc(pkg.consignee || 'Not provided')}</b></div><div><small>Package value</small><b>${packagePrice(pkg)}</b></div>${lineCount > 1 ? `<div><small>Grouped cargo lines</small><b>${lineCount} lines released together</b></div>` : ''}</div>
    <form id="release-package-form" class="release-form">
      <label>Payment method<select name="payment_method" required><option value="cash">Cash</option><option value="mpesa">M-Pesa</option><option value="bank_transfer">Bank transfer</option><option value="other">Other</option></select></label>
      <label>Payment reference<input name="payment_reference" placeholder="Receipt, M-Pesa code, or bank reference"></label>
      <label>Collection note <textarea name="note" placeholder="Optional note for the audit log"></textarea></label>
      <p class="muted">For a payment screenshot or message, upload it under Payments and use “Link package(s)”.</p>
      <div class="dialog-actions"><button class="primary" type="submit">Confirm release and mark paid</button><button class="secondary" type="button" data-cancel-release>Cancel</button></div>
    </form>`);
    modal.querySelector('[data-cancel-release]').onclick = () => modal.remove();
    modal.querySelector('#release-package-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const button = event.currentTarget.querySelector('button[type="submit"]');
        button.disabled = true;
        button.textContent = 'Confirming payment…';
        try {
            const result = await adminRequest(`/api/public/packages/${encodeURIComponent(pkg.id)}/mark-paid`, { method: 'POST', body: JSON.stringify({ payment_method: form.get('payment_method'), payment_reference: form.get('payment_reference'), note: form.get('note') }) });
            if (result?.ok === false)
                throw new Error(result.error || 'The backend did not confirm payment.');
            modal.remove();
            toast(result?.already_paid ? 'Package was already paid.' : 'Package marked paid and cleared for release.');
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = 'Confirm release and mark paid';
            toast(`Package release failed: ${error.message}`, 'error');
        }
    });
}
function legacy_packageTable_7(rows, title = 'Packages') {
    const canRelease = ['admin', 'logistics_manager', 'sales_manager'].includes(String(state.role || '').toLowerCase());
    return `<section class="panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} live package${rows.length === 1 ? '' : 's'}</p></div></div><div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Client</th><th>Category</th><th>Route / freight</th><th>Pieces</th><th>Weight / CBM</th><th>Manifest price</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => { const group = parseManifestData(x).group || {}, lines = Number(group.line_count || group.line_items?.length || 0), paid = isPaidPackage(x); return `<tr><td><b>${esc(x.tracking_number || x.id)}</b>${lines > 1 ? `<br><small>${lines} cargo lines</small>` : ''}</td><td>${esc(x.consignee)}${x.phone ? `<br><small>${esc(x.phone)}</small>` : ''}</td><td>${status(x.cargo_category || 'general')}</td><td>${esc(x.origin || '—')} → ${esc(x.dest || '—')}<br><small>${esc(x.mode || '—')}${x.container_position ? ` · ${esc(x.container_position)}` : ''}</small></td><td>${esc(x.pcs ?? '—')}</td><td>${esc(x.chargeable_weight ?? x.weight ?? '—')}${x.volume_cbm != null ? ` kg<br><small>${esc(x.volume_cbm)} CBM</small>` : ' kg'}</td><td>${packagePrice(x)}${x.payment_mode ? `<br><small>${esc(x.payment_mode)}</small>` : ''}</td><td>${packageState(x)}</td><td><button class="row-btn" onclick="viewManifestDetails('${String(x.id).replaceAll("'", "\\'")}')">${lines > 1 ? 'View cargo' : 'Details'}</button> <button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button> ${canRelease && !paid ? `<button class="row-btn approve" onclick="releasePackage('${String(x.id).replaceAll("'", "\\'")}')">Release</button> ` : ''}<button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="muted">No packages in this category.</td></tr>'}</tbody></table></div></section>`;
}
// Authoritative staff/payment definitions.  This file contains historical
// release code above; keeping these final prevents old forms from superseding
// the current workflow.
function legacy_accountErrorMessage_1(value) { const raw = String(value?.message || value || 'Unable to create the account.'), match = raw.match(/\{[\s\S]*\}/); let message = raw; try {
    if (match)
        message = String(JSON.parse(match[0]).error || raw);
}
catch { } if (/weak|easy to guess|compromised password/i.test(message))
    return 'Choose a stronger temporary password: 12+ characters with uppercase, lowercase, a number, and a symbol. Do not use a common password.'; if (/already|registered|exists|duplicate/i.test(message))
    return 'That email address is already registered. Use a different email address.'; return readableError(message); }
function legacy_validTemporaryPassword_1(value) { return String(value || '').length >= 12 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value); }
function legacy_createEmployee_4() { const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · STAFF ACCESS</p><h2>Add team member</h2><p>Create an active account with the selected company role.</p><form id="employee-form"><label>Full name<input name="full_name" minlength="2" required></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Temporary password<input name="password" type="password" minlength="12" autocomplete="new-password" required></label><p class="muted">Use 12+ characters, including uppercase, lowercase, a number, and a symbol. Avoid common passwords.</p><label>Company role<select name="role"><option value="sales_rep">Sales representative</option><option value="sales_manager">Sales manager</option><option value="logistics_manager">Logistics manager</option><option value="finance_manager">Finance manager</option><option value="admin">Administrator</option></select></label><p class="form-progress" data-create-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Create team member</button><button class="secondary" type="button" data-cancel-create>Cancel</button></div></form>`); modal.querySelector('[data-cancel-create]').onclick = () => modal.remove(); const form = modal.querySelector('#employee-form'), password = form.querySelector('[name="password"]'), progress = modal.querySelector('[data-create-progress]'); password.addEventListener('input', () => { progress.textContent = password.value && !validTemporaryPassword(password.value) ? 'Password needs 12+ characters with uppercase, lowercase, a number, and a symbol.' : ''; }); form.addEventListener('submit', async (event) => { event.preventDefault(); if (!validTemporaryPassword(password.value)) {
    const message = 'Choose a stronger temporary password before creating the account.';
    progress.textContent = message;
    toast(message, 'error');
    password.focus();
    return;
} const button = form.querySelector('button[type="submit"]'), body = Object.fromEntries(new FormData(form)); button.disabled = true; button.textContent = 'Creating account…'; progress.textContent = 'Creating the staff account and assigning the selected role…'; try {
    await adminRequest('/api/public/admin/employees', { method: 'POST', body: JSON.stringify({ ...body, phone: body.phone?.trim() || null, commission_percentage: 0 }) });
    modal.remove();
    toast('Team member created successfully.');
    await refreshData();
}
catch (error) {
    const message = accountErrorMessage(error);
    button.disabled = false;
    button.textContent = 'Create team member';
    progress.textContent = message;
    toast(message, 'error');
} }); }
function legacy_payments_6() { const all = state.data.notifications || [], view = state.paymentEvidenceView || 'pending', pending = all.filter(x => String(x.status || '').toUpperCase() !== 'LINKED'), linked = all.filter(x => String(x.status || '').toUpperCase() === 'LINKED'), rows = view === 'linked' ? linked : pending; return `<section class="panel compose"><div class="panel-head"><div><h2>Upload payment evidence</h2><p>Upload an image with an optional note, or a text payment message.</p></div></div><form id="payment-upload"><label>Evidence type<select id="evidence-type" name="evidence_type"><option value="IMAGE">Payment screenshot</option><option value="TEXT">Text payment message</option></select></label><label id="image-field">Screenshot<input name="image" type="file" accept="image/*"></label><label id="note-field">Note attached to image (optional)<textarea name="image_note" placeholder="Optional internal note"></textarea></label><label id="text-field" style="display:none">Payment message<textarea name="text_content" placeholder="Paste the M-Pesa / payment message"></textarea></label><button class="primary" type="submit">Save</button></form></section><section class="panel"><div class="panel-head"><div><h2>${view === 'linked' ? 'Linked payment evidence' : 'Payment evidence awaiting link'}</h2><p>${view === 'linked' ? 'Archived evidence already allocated to paid packages.' : 'Link evidence to one or more unpaid packages.'}</p></div><span class="count">${rows.length} records</span></div><div class="category-tabs evidence-tabs"><button class="${view === 'pending' ? 'active' : ''}" onclick="state.paymentEvidenceView='pending';render()">Awaiting link <span>${pending.length}</span></button><button class="${view === 'linked' ? 'active' : ''}" onclick="state.paymentEvidenceView='linked';render()">Linked evidence <span>${linked.length}</span></button></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence</th><th>Details</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${x.image_url ? `<button class="evidence-preview" data-evidence-image="${esc(x.image_url)}"><img data-evidence-thumb="${esc(x.image_url)}" alt="Payment evidence"><span>View image</span></button>` : `<button class="row-btn" data-evidence-text="${esc(x.text_content || 'No payment message was attached.')}">View text</button>`}</td><td><div class="evidence-note">${esc(x.text_content || 'No note attached')}</div></td><td>${status(x.status || 'PENDING')}</td><td>${view === 'linked' ? '<span class="muted">Archived · linked</span>' : `<button class="row-btn" data-link-payment="${esc(x.id)}">Link package(s)</button> <button class="row-btn danger" data-delete-payment="${esc(x.id)}">Delete evidence</button>`} <button class="row-btn danger" data-delete-payment="${esc(x.id)}">Delete</button></td></tr>`).join('') || `<tr><td colspan="5" class="empty">${view === 'linked' ? 'No linked payment evidence yet.' : 'No payment evidence is awaiting a link.'}</td></tr>`}</tbody></table></div></section>`; }
function legacy_paymentLinkDialog_2(id) { const evidence = (state.data.notifications || []).find(x => String(x.id) === String(id)), packages = livePackageRows().filter(x => !isPaidPackage(x)); if (!evidence)
    return toast('Payment evidence was not found. Refresh and try again.', 'error'); if (!packages.length)
    return toast('There are no unpaid packages available to link.', 'error'); const option = p => `<label class="payment-package-row" data-payment-search-row><input type="checkbox" value="${esc(p.id)}" data-payment-package><span class="payment-package-main"><b>${esc(p.tracking_number || p.id)}</b><small>${esc(p.consignee || 'Unassigned client')}${p.phone ? ` · ${esc(p.phone)}` : ''}</small></span><span class="payment-package-meta">${status(p.cargo_category || 'general')}<small>${packagePrice(p)}</small></span></label>`; const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RECONCILIATION</p><h2>Link payment evidence</h2><p>Selected packages become Paid and this evidence moves to Linked evidence.</p><div class="payment-link-search"><span>⌕</span><input type="search" data-payment-search placeholder="Search client name, tracking number, or phone"></div><div class="payment-link-count"><span data-visible-count>${packages.length}</span> unpaid packages shown</div><div class="package-link-list payment-picker">${packages.map(option).join('')}</div><div class="dialog-actions"><button class="primary" data-confirm-payment-link>Link selected packages</button><button class="secondary" data-close-payment-link>Cancel</button></div>`); modal.querySelector('[data-close-payment-link]').onclick = () => modal.remove(); modal.querySelector('[data-payment-search]').addEventListener('input', event => { const query = String(event.target.value || '').toLocaleLowerCase().trim(); let visible = 0; modal.querySelectorAll('[data-payment-search-row]').forEach(row => { const match = !query || String(row.textContent || '').toLocaleLowerCase().includes(query); row.style.display = match ? 'grid' : 'none'; if (match)
    visible++; }); modal.querySelector('[data-visible-count]').textContent = visible; }); modal.querySelector('[data-confirm-payment-link]').onclick = async (event) => { const button = event.currentTarget, chosen = [...modal.querySelectorAll('[data-payment-package]:checked')].map(input => input.value); if (!chosen.length)
    return toast('Select at least one package.', 'error'); button.disabled = true; button.textContent = 'Linking packages…'; try {
    await adminRequest('/api/public/link-payment', { method: 'POST', body: JSON.stringify({ payment_notification_id: id, allocations: chosen.map(package_id => ({ package_id })) }) });
    modal.remove();
    state.paymentEvidenceView = 'linked';
    toast(`${chosen.length} package${chosen.length === 1 ? '' : 's'} marked Paid; evidence moved to Linked evidence.`);
    await refreshData();
}
catch (error) {
    button.disabled = false;
    button.textContent = 'Link selected packages';
    toast(`Payment link failed: ${error.message}`, 'error');
} }; }
// Final account and payment workspace overrides.  This renderer intentionally
// keeps the last definitions authoritative while older app releases remain in
// the same file.
function accountErrorMessage(value) {
    const raw = String(value?.message || value || 'Unable to create the account.');
    const json = raw.match(/\{[\s\S]*\}/);
    let parsed = '';
    try {
        parsed = json ? String(JSON.parse(json[0]).error || '') : '';
    }
    catch { }
    const message = (parsed || raw).replace(/^Create user failed:\s*/i, '').trim();
    if (/weak|easy to guess|compromised password/i.test(message))
        return 'Choose a stronger temporary password: 12 or more characters with uppercase, lowercase, a number, and a symbol. Do not use a common password.';
    if (/already|registered|exists|duplicate/i.test(message))
        return 'That email address is already registered. Use a different email address.';
    return readableError(message);
}
function validTemporaryPassword(value) { return String(value || '').length >= 12 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value); }
function legacy_createEmployee_5() {
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · STAFF ACCESS</p><h2>Add team member</h2><p>Create an active account with the exact company role selected below.</p><form id="employee-form"><label>Full name<input name="full_name" minlength="2" required></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Temporary password<input name="password" type="password" minlength="12" autocomplete="new-password" required aria-describedby="password-help"></label><p id="password-help" class="muted">Use 12+ characters, including uppercase, lowercase, a number, and a symbol. Avoid common passwords.</p><label>Company role<select name="role"><option value="sales_rep">Sales representative</option><option value="sales_manager">Sales manager</option><option value="logistics_manager">Logistics manager</option><option value="finance_manager">Finance manager</option><option value="admin">Administrator</option></select></label><p class="form-progress" data-create-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Create team member</button><button class="secondary" type="button" data-cancel-create>Cancel</button></div></form>`);
    modal.querySelector('[data-cancel-create]').onclick = () => modal.remove();
    const form = modal.querySelector('#employee-form'), password = form.querySelector('[name="password"]'), progress = modal.querySelector('[data-create-progress]');
    password.addEventListener('input', () => { progress.textContent = password.value && !validTemporaryPassword(password.value) ? 'Password needs 12+ characters with uppercase, lowercase, a number, and a symbol.' : ''; });
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!validTemporaryPassword(password.value)) {
            const message = 'Choose a stronger temporary password before creating the account.';
            progress.textContent = message;
            toast(message, 'error');
            password.focus();
            return;
        }
        const button = form.querySelector('button[type="submit"]'), body = Object.fromEntries(new FormData(form));
        button.disabled = true;
        button.textContent = 'Creating account…';
        progress.textContent = 'Creating the staff account and assigning the selected role…';
        try {
            await adminRequest('/api/public/admin/employees', { method: 'POST', body: JSON.stringify({ ...body, phone: body.phone?.trim() || null, commission_percentage: 0 }) });
            modal.remove();
            toast('Team member created successfully.');
            await refreshData();
        }
        catch (error) {
            const message = accountErrorMessage(error);
            button.disabled = false;
            button.textContent = 'Create team member';
            progress.textContent = message;
            toast(message, 'error');
        }
    });
}
function legacy_payments_7() {
    const all = state.data.notifications || [], view = state.paymentEvidenceView || 'pending', pending = all.filter(x => String(x.status || '').toUpperCase() !== 'LINKED'), linked = all.filter(x => String(x.status || '').toUpperCase() === 'LINKED'), rows = view === 'linked' ? linked : pending;
    return `<section class="panel compose"><div class="panel-head"><div><h2>Upload payment evidence</h2><p>Upload an image with an optional note, or a text payment message.</p></div></div><form id="payment-upload"><label>Evidence type<select id="evidence-type" name="evidence_type"><option value="IMAGE">Payment screenshot</option><option value="TEXT">Text payment message</option></select></label><label id="image-field">Screenshot<input name="image" type="file" accept="image/*"></label><label id="note-field">Note attached to image (optional)<textarea name="image_note" placeholder="Optional internal note"></textarea></label><label id="text-field" style="display:none">Payment message<textarea name="text_content" placeholder="Paste the M-Pesa / payment message"></textarea></label><button class="primary" type="submit">Save</button></form></section><section class="panel"><div class="panel-head"><div><h2>${view === 'linked' ? 'Linked payment evidence' : 'Payment evidence awaiting link'}</h2><p>${view === 'linked' ? 'Archived evidence already allocated to paid packages.' : 'Link evidence to one or more unpaid packages.'}</p></div><span class="count">${rows.length} records</span></div><div class="category-tabs evidence-tabs"><button class="${view === 'pending' ? 'active' : ''}" onclick="state.paymentEvidenceView='pending';render()">Awaiting link <span>${pending.length}</span></button><button class="${view === 'linked' ? 'active' : ''}" onclick="state.paymentEvidenceView='linked';render()">Linked evidence <span>${linked.length}</span></button></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence</th><th>Details</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${x.image_url ? `<button class="evidence-preview" data-evidence-image="${esc(x.image_url)}"><img data-evidence-thumb="${esc(x.image_url)}" alt="Payment evidence"><span>View image</span></button>` : `<button class="row-btn" data-evidence-text="${esc(x.text_content || 'No payment message was attached.')}">View text</button>`}</td><td><div class="evidence-note">${esc(x.text_content || 'No note attached')}</div></td><td>${status(x.status || 'PENDING')}</td><td>${view === 'linked' ? '<span class="muted">Archived · linked</span>' : `<button class="row-btn" data-link-payment="${esc(x.id)}">Link package(s)</button>${state.role === 'admin' ? ` <button class="row-btn danger" data-delete-payment="${esc(x.id)}">Delete evidence</button>` : ''}`}</td></tr>`).join('') || `<tr><td colspan="5" class="empty">${view === 'linked' ? 'No linked payment evidence yet.' : 'No payment evidence is awaiting a link.'}</td></tr>`}</tbody></table></div></section>`;
}
function legacy_paymentLinkDialog_3(id) {
    const evidence = (state.data.notifications || []).find(x => String(x.id) === String(id)), packages = livePackageRows().filter(x => !isPaidPackage(x));
    if (!evidence)
        return toast('Payment evidence was not found. Refresh and try again.', 'error');
    if (!packages.length)
        return toast('There are no unpaid packages available to link.', 'error');
    const option = p => `<label class="payment-package-row" data-payment-search-row><input type="checkbox" value="${esc(p.id)}" data-payment-package><span class="payment-package-main"><b>${esc(p.tracking_number || p.id)}</b><small>${esc(p.consignee || 'Unassigned client')}${p.phone ? ` · ${esc(p.phone)}` : ''}</small></span><span class="payment-package-meta">${status(p.cargo_category || 'general')}<small>${packagePrice(p)}</small></span></label>`;
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RECONCILIATION</p><h2>Link payment evidence</h2><p>Select one or more unpaid packages. The selected packages will become Paid and the evidence will move to Linked evidence.</p><div class="payment-link-search"><span>⌕</span><input type="search" data-payment-search placeholder="Search client name, tracking number, or phone"></div><div class="payment-link-count"><span data-visible-count>${packages.length}</span> unpaid packages shown</div><div class="package-link-list payment-picker">${packages.map(option).join('')}</div><div class="dialog-actions"><button class="primary" data-confirm-payment-link>Link selected packages</button><button class="secondary" data-close-payment-link>Cancel</button></div>`);
    modal.querySelector('[data-close-payment-link]').onclick = () => modal.remove();
    modal.querySelector('[data-payment-search]').addEventListener('input', event => { const query = String(event.target.value || '').toLocaleLowerCase().trim(); let visible = 0; modal.querySelectorAll('[data-payment-search-row]').forEach(row => { const match = !query || String(row.textContent || '').toLocaleLowerCase().includes(query); row.style.display = match ? 'grid' : 'none'; row.setAttribute('aria-hidden', String(!match)); if (match)
        visible++; }); modal.querySelector('[data-visible-count]').textContent = visible; });
    modal.querySelector('[data-confirm-payment-link]').onclick = async (event) => { const button = event.currentTarget, chosen = [...modal.querySelectorAll('[data-payment-package]:checked')].map(input => input.value); if (!chosen.length)
        return toast('Select at least one package.', 'error'); button.disabled = true; button.textContent = 'Linking packages…'; try {
        await adminRequest('/api/public/link-payment', { method: 'POST', body: JSON.stringify({ payment_notification_id: id, allocations: chosen.map(package_id => ({ package_id })) }) });
        modal.remove();
        state.paymentEvidenceView = 'linked';
        toast(`${chosen.length} package${chosen.length === 1 ? '' : 's'} marked Paid; evidence moved to Linked evidence.`);
        await refreshData();
    }
    catch (error) {
        button.disabled = false;
        button.textContent = 'Link selected packages';
        toast(`Payment link failed: ${error.message}`, 'error');
    } };
}
/* Payment archive, commission assignment and international-forwarding
   workspace.  These declarations are intentionally last in this legacy
   single-file renderer, making them the authoritative implementations. */
function commissionEmployeeOptions(selected = '', includeKeep = false) {
    const first = includeKeep ? '<option value="__keep">Use current package assignment</option>' : '<option value="">No commission employee assigned</option>';
    return first + commissionEligibleEmployees().map(employee => `<option value="${esc(employee.id)}" ${String(employee.id) === String(selected) ? 'selected' : ''}>${esc(employee.full_name || employee.email || employee.employee_code)} · ${esc(String(employee.role || '').replaceAll('_', ' '))}</option>`).join('');
}
function legacy_payments_8() {
    const all = state.data.notifications || [];
    const view = state.paymentEvidenceView || 'pending';
    const pending = all.filter(item => String(item.status || '').toUpperCase() !== 'LINKED');
    const linked = all.filter(item => String(item.status || '').toUpperCase() === 'LINKED');
    const rows = view === 'linked' ? linked : pending;
    return `<section class="panel compose"><div class="panel-head"><div><h2>Upload payment evidence</h2><p>Upload an image with an optional note, or a text payment message.</p></div></div><form id="payment-upload"><label>Evidence type<select id="evidence-type" name="evidence_type"><option value="IMAGE">Payment screenshot</option><option value="TEXT">Text payment message</option></select></label><label id="image-field">Screenshot<input name="image" type="file" accept="image/*"></label><label id="note-field">Note attached to image (optional)<textarea name="image_note" placeholder="Optional internal note"></textarea></label><label id="text-field" style="display:none">Payment message<textarea name="text_content" placeholder="Paste the M-Pesa / payment message"></textarea></label><button class="primary" type="submit">Save</button></form></section><section class="panel"><div class="panel-head"><div><h2>${view === 'linked' ? 'Linked payment evidence' : 'Payment evidence awaiting link'}</h2><p>${view === 'linked' ? 'Archived evidence already allocated to packages.' : 'Link one evidence record to one or multiple unpaid packages.'}</p></div><span class="count">${rows.length} records</span></div><div class="category-tabs evidence-tabs"><button class="${view === 'pending' ? 'active' : ''}" onclick="state.paymentEvidenceView='pending';render()">Awaiting link <span>${pending.length}</span></button><button class="${view === 'linked' ? 'active' : ''}" onclick="state.paymentEvidenceView='linked';render()">Linked evidence <span>${linked.length}</span></button></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence</th><th>Details</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${x.image_url ? `<button class="evidence-preview" data-evidence-image="${esc(x.image_url)}"><img data-evidence-thumb="${esc(x.image_url)}" alt="Payment evidence"><span>View image</span></button>` : `<button class="row-btn" data-evidence-text="${esc(x.text_content || 'No payment message was attached.')}">View text</button>`}</td><td><div class="evidence-note">${esc(x.text_content || 'No note attached')}</div></td><td>${status(x.status || 'PENDING')}</td><td>${view === 'linked' ? '<span class="muted">Archived · linked</span>' : `<button class="row-btn" data-link-payment="${esc(x.id)}">Link package(s)</button>`}</td></tr>`).join('') || `<tr><td colspan="5" class="empty">${view === 'linked' ? 'No payment evidence has been linked yet.' : 'No payment evidence is waiting to be linked.'}</td></tr>`}</tbody></table></div></section>`;
}
function legacy_paymentLinkDialog_4(id) {
    const evidence = (state.data.notifications || []).find(x => String(x.id) === String(id));
    const packages = livePackageRows().filter(x => !isPaidPackage(x));
    if (!evidence)
        return toast('Payment evidence was not found. Refresh and try again.', 'error');
    if (!packages.length)
        return toast('There are no unpaid packages available to link.', 'error');
    const option = p => `<label class="payment-package-row" data-payment-search-row><input type="checkbox" value="${esc(p.id)}" data-payment-package><span class="payment-package-main"><b>${esc(p.tracking_number || p.id)}</b><small>${esc(p.consignee || 'Unassigned client')}${p.phone ? ` · ${esc(p.phone)}` : ''}</small></span><span class="payment-package-meta">${status(p.cargo_category || 'general')}<small>${packagePrice(p)}</small></span></label>`;
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RECONCILIATION</p><h2>Link payment evidence</h2><p>Select one or multiple unpaid packages. The check box is on the same line as each matching package.</p><div class="payment-link-search"><span>⌕</span><input type="search" data-payment-search placeholder="Search client name, tracking number, or phone"></div><div class="payment-link-count"><span data-visible-count>${packages.length}</span> unpaid packages shown</div><div class="package-link-list payment-picker">${packages.map(option).join('')}</div><div class="dialog-actions"><button class="primary" data-confirm-payment-link>Link selected packages</button><button class="secondary" data-close-payment-link>Cancel</button></div>`);
    modal.querySelector('[data-close-payment-link]').onclick = () => modal.remove();
    modal.querySelector('[data-payment-search]').addEventListener('input', event => {
        const query = String(event.target.value || '').toLocaleLowerCase().trim();
        let visible = 0;
        modal.querySelectorAll('[data-payment-search-row]').forEach(row => {
            const match = !query || String(row.textContent || '').toLocaleLowerCase().includes(query);
            row.style.display = match ? 'grid' : 'none';
            row.setAttribute('aria-hidden', String(!match));
            if (match)
                visible++;
        });
        modal.querySelector('[data-visible-count]').textContent = visible;
    });
    modal.querySelector('[data-confirm-payment-link]').onclick = async (event) => {
        const button = event.currentTarget, chosen = [...modal.querySelectorAll('[data-payment-package]:checked')].map(input => input.value);
        if (!chosen.length)
            return toast('Select at least one package.', 'error');
        button.disabled = true;
        button.textContent = 'Linking packages…';
        try {
            await adminRequest('/api/public/link-payment', { method: 'POST', body: JSON.stringify({ payment_notification_id: id, allocations: chosen.map(package_id => ({ package_id })) }) });
            modal.remove();
            state.paymentEvidenceView = 'linked';
            toast(`${chosen.length} package${chosen.length === 1 ? '' : 's'} marked Paid and the evidence was archived.`);
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = 'Link selected packages';
            toast(`Payment link failed: ${error.message}`, 'error');
        }
    };
}
function legacy_openShipment_5(id) {
    const pkg = livePackageRows().find(x => String(x.id) === String(id));
    if (!pkg)
        return toast('Package was not found. Refresh and try again.', 'error');
    const destination = pkg.forward_destination_country || '';
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PACKAGE OPERATIONS</p><h2>Update ${esc(pkg.tracking_number || pkg.id)}</h2><p>Assign the employee who earns commission, and optionally mark this package for onward delivery from the Kenya warehouse to another country. Its original ${esc(pkg.cargo_category || 'cargo')} category is preserved.</p><form data-package-operations-form><label>Commission employee<select name="commission_employee_id">${commissionEmployeeOptions(pkg.commission_employee_id || '')}</select></label><label class="check-row forwarding-check"><input type="checkbox" name="is_international_forwarding" ${pkg.is_international_forwarding ? 'checked' : ''}> <span><b>International forwarding</b><small>Send this package to another country after Kenya warehouse arrival.</small></span></label><label data-forward-country>Destination country<input name="forward_destination_country" maxlength="80" value="${esc(destination)}" placeholder="e.g. Uganda"></label><p class="form-progress" data-operations-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Save package operations</button><button class="secondary" type="button" data-close-operations>Cancel</button></div></form>`);
    const form = modal.querySelector('[data-package-operations-form]'), country = form.querySelector('[data-forward-country]'), checkbox = form.querySelector('[name="is_international_forwarding"]');
    const syncCountry = () => { country.style.display = checkbox.checked ? 'block' : 'none'; };
    syncCountry();
    checkbox.onchange = syncCountry;
    modal.querySelector('[data-close-operations]').onclick = () => modal.remove();
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const values = new FormData(form), button = form.querySelector('button[type="submit"]'), progress = form.querySelector('[data-operations-progress]');
        button.disabled = true;
        button.textContent = 'Saving…';
        progress.textContent = 'Updating package operations in the shared backend…';
        try {
            await adminRequest(`/api/public/packages/${encodeURIComponent(pkg.id)}/operations`, { method: 'PUT', body: JSON.stringify({ commission_employee_id: values.get('commission_employee_id') || null, is_international_forwarding: checkbox.checked, forward_destination_country: values.get('forward_destination_country') || null }) });
            modal.remove();
            toast('Package operations saved.');
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = 'Save package operations';
            progress.textContent = 'Not saved. Please review the error below.';
            toast(`Package update failed: ${error.message}`, 'error');
        }
    });
}
function releasePackage(id) {
    const pkg = livePackageRows().find(x => String(x.id) === String(id));
    if (!pkg)
        return toast('Package was not found. Refresh and try again.', 'error');
    if (isPaidPackage(pkg))
        return toast('This package is already paid.', 'error');
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RELEASE</p><h2>Release ${esc(pkg.tracking_number || pkg.id)}</h2><p>Mark payment received. You can assign the eligible employee before the payment allocation creates their commission.</p><form id="release-package-form" class="release-form"><label>Commission employee<select name="commission_employee_id">${commissionEmployeeOptions(pkg.commission_employee_id || '', 'true')}</select></label><label>Payment method<select name="payment_method" required><option value="cash">Cash</option><option value="mpesa">M-Pesa</option><option value="bank_transfer">Bank transfer</option><option value="other">Other</option></select></label><label>Payment reference<input name="payment_reference" placeholder="Receipt, M-Pesa code, or bank reference"></label><label>Collection note<textarea name="note" placeholder="Optional note for the audit log"></textarea></label><p class="form-progress" data-release-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Confirm release and mark paid</button><button class="secondary" type="button" data-cancel-release>Cancel</button></div></form>`);
    modal.querySelector('[data-cancel-release]').onclick = () => modal.remove();
    modal.querySelector('#release-package-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget), button = event.currentTarget.querySelector('button[type="submit"]'), progress = event.currentTarget.querySelector('[data-release-progress]'), employeeId = String(form.get('commission_employee_id') || '');
        button.disabled = true;
        button.textContent = 'Confirming payment…';
        progress.textContent = 'Recording the payment and commission assignment…';
        try {
            const body = { payment_method: form.get('payment_method'), payment_reference: form.get('payment_reference'), note: form.get('note'), ...(employeeId && employeeId !== '__keep' ? { commission_employee_id: employeeId } : {}) };
            const result = await adminRequest(`/api/public/packages/${encodeURIComponent(pkg.id)}/mark-paid`, { method: 'POST', body: JSON.stringify(body) });
            if (result?.ok === false)
                throw new Error(result.error || 'The backend did not confirm payment.');
            modal.remove();
            toast(result?.already_paid ? 'Package was already paid.' : 'Package marked paid and commission processed.');
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = 'Confirm release and mark paid';
            progress.textContent = 'Payment was not recorded.';
            toast(`Package release failed: ${error.message}`, 'error');
        }
    });
}
function legacy_packageTable_8(rows, title = 'Packages') {
    const role = String(state.role || '').toLowerCase(), canRelease = ['admin', 'logistics_manager', 'sales_manager'].includes(role), canEditLocation = canRelease;
    return `<section class="panel package-list-panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} live package${rows.length === 1 ? '' : 's'} · scroll the list independently</p></div></div><div class="table-wrap package-table-wrap" tabindex="0" aria-label="Scrollable package list"><table><thead><tr><th>Tracking</th><th>Client</th><th>Category</th><th>Route / freight</th><th>Location</th><th>Pieces</th><th>Weight / CBM</th><th>Manifest price</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => { const group = parseManifestData(x).group || {}, lines = Number(group.line_count || group.line_items?.length || 0), paid = isPaidPackage(x), location = x.location || x.warehouse_location || '—', forwarding = Boolean(x.is_international_forwarding); return `<tr><td><b>${esc(x.tracking_number || x.id)}</b>${lines > 1 ? `<br><small>${lines} cargo lines</small>` : ''}</td><td>${esc(x.consignee)}${x.phone ? `<br><small>${esc(x.phone)}</small>` : ''}</td><td>${status(x.cargo_category || 'general')}${forwarding ? `<br><span class="forward-badge">Forwarding · ${esc(x.forward_destination_country || 'Destination pending')}</span>` : ''}</td><td>${esc(x.origin || '—')} → ${esc(x.dest || '—')}<br><small>${esc(x.mode || '—')}${x.container_position ? ` · ${esc(x.container_position)}` : ''}</small></td><td><span class="package-location">${esc(location)}</span>${canEditLocation ? `<button class="location-edit" onclick="editPackageLocation('${String(x.id).replaceAll("'", "\\'")}')">Edit</button>` : ''}</td><td>${esc(x.pcs ?? '—')}</td><td>${esc(x.chargeable_weight ?? x.weight ?? '—')}${x.volume_cbm != null ? ` kg<br><small>${esc(x.volume_cbm)} CBM</small>` : ' kg'}</td><td>${packagePrice(x)}${x.payment_mode ? `<br><small>${esc(x.payment_mode)}</small>` : ''}</td><td>${packageState(x)}</td><td class="package-actions"><button class="row-btn" onclick="viewManifestDetails('${String(x.id).replaceAll("'", "\\'")}')">${lines > 1 ? 'View cargo' : 'Details'}</button><button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button>${canRelease && !paid ? `<button class="row-btn approve" onclick="releasePackage('${String(x.id).replaceAll("'", "\\'")}')">Release</button>` : ''}<button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`; }).join('') || '<tr><td colspan="10" class="muted">No packages in this category.</td></tr>'}</tbody></table></div></section>`;
}
function legacy_shipments_9() {
    const all = livePackageRows(), selected = state.packageCategory || 'all';
    const rows = selected === 'paid' ? all.filter(isPaidPackage) : selected === 'unpaid' ? all.filter(x => !isPaidPackage(x)) : selected === 'forwarding' ? all.filter(x => Boolean(x.is_international_forwarding)) : selected === 'all' ? all : all.filter(x => String(x.cargo_category || 'general').toLowerCase() === selected);
    const tabs = [['all', 'All packages'], ['general', 'General air'], ['special', 'Special air'], ['sea', 'Sea cargo'], ['forwarding', 'International forwarding'], ['unpaid', 'Unpaid'], ['paid', 'Paid']];
    return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search all packages, clients or tracking numbers" oninput="const q=this.value.toLocaleLowerCase().trim();document.querySelectorAll('.package-table-wrap tbody tr').forEach(row=>row.hidden=!!q&&!row.textContent.toLocaleLowerCase().includes(q))"></div><div class="category-tabs">${tabs.map(([key, label]) => `<button class="${selected === key ? 'active' : ''}" onclick="state.packageCategory='${key}';render()">${label}</button>`).join('')}</div>${state.role === "admin" ? '<button class="primary" data-goto="manifests">⇧ Import manifest</button>' : ""}</section>${packageTable(rows, selected === 'forwarding' ? 'International forwarding packages' : 'Live packages')}`;
}
// Final staff dialog: disable the submit action and show a real in-form
// progress state while the secured administrator API creates the account.
function createEmployee() {
    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:#020a11c9;z-index:30;display:grid;place-items:center;padding:20px';
    modal.innerHTML = `<div style="position:relative;width:min(480px,100%);background:#0d1e2b;border:1px solid #34536a;border-radius:16px;padding:28px"><button class="modal-close" style="position:absolute;right:15px;top:10px;border:0;background:transparent;color:white;font-size:24px">×</button><p class="eyebrow">DEX LOGISTICS · STAFF ACCESS</p><h2>Add team member</h2><form id="employee-form"><label>Full name<input name="full_name" required></label><label>Email<input name="email" type="email" required></label><label>Phone (optional)<input name="phone" type="tel"></label><label>Temporary password<input name="password" type="password" minlength="8" required></label><label>Company role<select name="role"><option value="sales_rep">Sales representative</option><option value="sales_manager">Sales manager</option><option value="logistics_manager">Logistics manager</option><option value="finance_manager">Finance manager</option><option value="admin">Administrator</option></select></label><p class="form-progress" data-create-progress aria-live="polite"></p><button class="primary wide" type="submit">Create team member</button></form></div>`;
    document.body.append(modal);
    modal.querySelector('.modal-close').onclick = () => modal.remove();
    modal.querySelector('#employee-form').onsubmit = async (event) => {
        event.preventDefault();
        const form = event.currentTarget, button = form.querySelector('button[type="submit"]'), progress = modal.querySelector('[data-create-progress]');
        const body = Object.fromEntries(new FormData(form));
        button.disabled = true;
        button.textContent = 'Creating account…';
        progress.textContent = 'Creating the staff account and assigning the selected role…';
        try {
            await adminRequest('/api/public/admin/employees', { method: 'POST', body: JSON.stringify({ ...body, phone: body.phone?.trim() || null, commission_percentage: 0 }) });
            progress.textContent = 'Account created. Refreshing staff list…';
            modal.remove();
            toast('Team member created successfully.');
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = 'Create team member';
            progress.textContent = `Unable to create account: ${error.message}`;
            toast(`Create user failed: ${error.message}`, 'error');
        }
    };
}
async function linkPayment(id) { paymentLinkDialog(id); }
function legacy_payments_9() { const rows = state.data.notifications || []; return `<section class="panel compose"><div class="panel-head"><div><h2>Upload payment evidence</h2><p>Upload an image with an optional note, or a text payment message.</p></div></div><form id="payment-upload"><label>Evidence type<select id="evidence-type" name="evidence_type"><option value="IMAGE">Payment screenshot</option><option value="TEXT">Text payment message</option></select></label><label id="image-field">Screenshot<input name="image" type="file" accept="image/*"></label><label id="note-field">Note attached to image (optional)<textarea name="image_note" placeholder="Optional internal note"></textarea></label><label id="text-field" style="display:none">Payment message<textarea name="text_content" placeholder="Paste the M-Pesa / payment message"></textarea></label><button class="primary" type="submit">Save</button></form></section><section class="panel"><div class="panel-head"><div><h2>Payment evidence queue</h2><p>Link one evidence record to one or multiple unpaid packages.</p></div><span class="count">${rows.length} records</span></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence</th><th>Details</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${x.image_url ? `<button class="evidence-preview" data-evidence-image="${esc(x.image_url)}"><img data-evidence-thumb="${esc(x.image_url)}" alt="Payment evidence"><span>View image</span></button>` : `<button class="row-btn" data-evidence-text="${esc(x.text_content || 'No payment message was attached.')}">View text</button>`}</td><td><div class="evidence-note">${esc(x.text_content || 'No note attached')}</div></td><td>${status(x.status)}</td><td><button class="row-btn" data-link-payment="${esc(x.id)}">Link package(s)</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">No payment evidence has been uploaded yet.</td></tr>'}</tbody></table></div></section>`; }
function trackerView() { return `<section class="role-banner compact"><div><span>DEX LOGISTICS · TRACKING</span><h2>Package tracking service</h2><p>Enter any tracking number. DEX checks its internal timeline first and gives 17TRACK and ParcelsApp as reliable fallbacks.</p></div></section><section class="panel compose"><form id="standalone-tracker"><label>Tracking number<input name="number" required autocomplete="off" placeholder="e.g. 1260818949397"></label><button class="primary" type="submit">Track package</button></form><div id="standalone-tracking-result"></div></section>`; }
async function runStandaloneTracking(form) { const number = String(new FormData(form).get('number') || '').trim(), target = $('#standalone-tracking-result'); if (!number)
    return; target.innerHTML = '<p class="muted" style="margin-top:18px">Checking DEX and carrier sources…</p>'; try {
    const result = await adminRequest(`/api/public/track?number=${encodeURIComponent(number)}`), events = (result.events || []).slice(0, 12).map(e => `<div class="action"><span>◉</span><div><b>${esc(e.status || 'Update')}</b><small>${esc(e.location || '')} · ${esc(e.time ? date(e.time) : '')}</small></div></div>`).join('') || '<p class="muted">No carrier checkpoints have been returned yet.</p>';
    target.innerHTML = `<div class="panel" style="margin-top:18px"><h2>${esc(number)}</h2><p><b>${esc(result.latest_status || 'No external update')}</b></p>${events}<div class="dialog-actions"><button class="row-btn" data-tracker-provider="17track">Open 17TRACK</button><button class="row-btn" data-tracker-provider="parcels">Open ParcelsApp</button></div></div>`;
    target.querySelectorAll('[data-tracker-provider]').forEach(b => b.onclick = () => openTrackingProvider(b.dataset.trackerProvider, number));
}
catch (e) {
    target.innerHTML = `<p class="muted" style="margin-top:18px">DEX tracking could not be reached: ${esc(e.message)}.</p><button class="row-btn" data-tracker-provider="17track">Open 17TRACK</button> <button class="row-btn" data-tracker-provider="parcels">Open ParcelsApp</button>`;
    target.querySelectorAll('[data-tracker-provider]').forEach(b => b.onclick = () => openTrackingProvider(b.dataset.trackerProvider, number));
} }
function navItems(role) { const manifest = ['manifests', 'Import manifest', '⇧'], tracker = ['tracking', 'Track package', '⌕']; const admin = [['overview', 'Overview', '◫'], ['shipments', 'Packages', '▣'], manifest, tracker, ['payments', 'Payments', '◉'], ['staff', 'Staff', '♙'], ['commissions', 'Commissions', '◈'], ['announcements', 'Announcements', '◌'], ['audit', 'Audit log', '◷']]; const salesRep = [['overview', 'My overview', '◫'], ['my_packages', 'My packages', '▣'], tracker, manifest, ['reminders', 'Client reminders', '◌'], ['my_commissions', 'My commissions', '◈'], ['announcements', 'Announcements', '◌']]; const salesManager = [['overview', 'Sales overview', '◫'], ['sales_packages', 'Sales packages', '▣'], tracker, manifest, ['team_performance', 'Team performance', '◈'], ['commissions', 'Team commissions', '◈'], ['announcements', 'Announcements', '◌']]; const logistics = [['overview', 'Warehouse overview', '◫'], ['warehouse_packages', 'Warehouse packages', '▣'], tracker, manifest, ['payments', 'Payment evidence', '◉'], ['release_queue', 'Release queue', '✓'], ['announcements', 'Announcements', '◌']]; const finance = [['overview', 'Finance overview', '◫'], ['finance_invoices', 'Invoices & billing', '▣'], ['payments', 'Payment evidence', '◉'], ['finance_receivables', 'Receivables', '◈'], ['finance_expenses', 'Expenses', '◌'], ['finance_payables', 'Payables', '◌'], ['finance_profitability', 'Package profitability', '◫'], ['finance_tax', 'KRA & tax', '✓'], ['finance_reports', 'Reports', '◷'], manifest]; return role === 'admin' ? admin : role === 'sales_rep' ? salesRep : role === 'sales_manager' ? salesManager : role === 'logistics_manager' ? logistics : finance; }
function pageTitle() { const labels = { tracking: 'Track package', overview: 'Overview', manifests: 'Manifest import', my_packages: 'My packages', reminders: 'Client reminders', my_commissions: 'My commissions', sales_packages: 'Sales packages', team_performance: 'Team performance', warehouse_packages: 'Warehouse packages', release_queue: 'Release queue', finance_invoices: 'Invoices & billing', finance_receivables: 'Receivables', finance_expenses: 'Expenses', finance_payables: 'Payables', finance_profitability: 'Package profitability', finance_tax: 'KRA & tax', finance_reports: 'Reports', shipments: 'Packages', payments: 'Payments', staff: 'Staff', commissions: 'Commissions', announcements: 'Announcements', audit: 'Audit log' }; return labels[state.page] || 'DEX Admin'; }
function roleContent() { const role = state.role; if (state.page === 'tracking' && role !== 'finance_manager')
    return trackerView(); if (state.page === 'manifests')
    return manifestView(); if (state.page === 'announcements')
    return broadcasts(); if (role === 'admin') {
    const views = { overview, shipments, payments, staff, commissions, announcements, audit };
    return (views[state.page] || overview)();
} if (state.page === 'overview')
    return departmentOverview(); if (role === 'sales_rep') {
    if (state.page === 'my_packages')
        return departmentPackages('My assigned packages', myPackages());
    if (state.page === 'reminders')
        return remindersView();
    if (state.page === 'my_commissions')
        return commissions();
} if (role === 'sales_manager') {
    if (state.page === 'sales_packages')
        return departmentPackages('Sales packages', state.data.packages || []);
    if (state.page === 'team_performance')
        return performanceView();
    if (state.page === 'commissions')
        return commissions();
} if (role === 'logistics_manager') {
    if (state.page === 'warehouse_packages')
        return departmentPackages('Warehouse packages', state.data.packages || []);
    if (state.page === 'payments')
        return payments();
    if (state.page === 'release_queue')
        return releaseQueue();
} if (role === 'finance_manager') {
    if (state.page === 'payments')
        return payments();
    return financeView(state.page);
} return departmentOverview(); }
function legacy_openShipment_6(id) { const pkg = (state.data.packages || []).find(x => String(x.id) === String(id)); if (!pkg)
    return toast('Package was not found. Refresh and try again.', 'error'); const currentlyPaid = isPaidPackage(pkg), modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PACKAGE STATUS</p><h2>Update ${esc(pkg.tracking_number || pkg.id)}</h2><p>DEX uses two states only. Paid means cleared and ready for the customer.</p><div class="status-actions"><button class="row-btn ${!currentlyPaid ? 'selected-status' : ''}" data-package-state="unpaid">Unpaid</button><button class="row-btn ${currentlyPaid ? 'selected-status' : ''}" data-package-state="paid">Paid</button></div>`); modal.querySelectorAll('[data-package-state]').forEach(button => button.onclick = async () => { const selected = button.dataset.packageState, patch = { status: selected }; if (selected === 'paid')
    patch.paid_at = pkg.paid_at || new Date().toISOString(); try {
    button.disabled = true;
    await request(`rest/v1/cargo_packages?id=eq.${encodeURIComponent(pkg.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch) });
    modal.remove();
    toast(`Package marked ${selected}.`);
    await refreshData();
}
catch (e) {
    button.disabled = false;
    toast(`Package update failed: ${e.message}`, 'error');
} }); }
function bind() { document.querySelectorAll('[data-page],[data-goto]').forEach(b => b.addEventListener('click', () => { state.page = b.dataset.page || b.dataset.goto; render(); })); $('#refresh')?.addEventListener('click', refreshData); $('#signout')?.addEventListener('click', async () => { await window.dexAdmin.clearSession(); state.session = null; state.data = {}; renderLogin(); }); $('#add-staff')?.addEventListener('click', createEmployee); $('#payment-upload')?.addEventListener('submit', e => { e.preventDefault(); uploadPayment(e.target); }); $('#evidence-type')?.addEventListener('change', e => { const image = e.target.value === 'IMAGE'; $('#image-field').style.display = image ? '' : 'none'; $('#note-field').style.display = image ? '' : 'none'; $('#text-field').style.display = image ? 'none' : ''; }); $('#manifest-form')?.addEventListener('submit', async (e) => { e.preventDefault(); const button = e.target.querySelector('button'); try {
    button.disabled = true;
    button.textContent = 'Reading manifest…';
    renderManifestPreview(await previewManifest(e.target, false), e.target);
}
catch (err) {
    toast(`Manifest preview failed: ${err.message}`, 'error');
}
finally {
    button.disabled = false;
    button.textContent = 'Read and preview manifest';
} }); $('#standalone-tracker')?.addEventListener('submit', e => { e.preventDefault(); runStandaloneTracking(e.target); }); document.querySelectorAll('[data-evidence-image]').forEach(b => b.addEventListener('click', () => viewEvidenceImage(b.dataset.evidenceImage))); document.querySelectorAll('[data-evidence-thumb]').forEach(loadEvidenceThumbnail); document.querySelectorAll('[data-evidence-text]').forEach(b => b.addEventListener('click', () => viewEvidenceText(b.dataset.evidenceText))); document.querySelectorAll('[data-link-payment]').forEach(b => b.addEventListener('click', () => linkPayment(b.dataset.linkPayment))); document.querySelectorAll('[data-employee]').forEach(b => b.addEventListener('click', () => setEmployee(b.dataset.employee, b.dataset.active !== 'true'))); document.querySelectorAll('[data-commission]').forEach(b => b.addEventListener('click', () => commission(b.dataset.commission, 'approve_commission'))); document.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => commission(b.dataset.paid, 'mark_commission_paid'))); document.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => openShipment(b.dataset.track))); document.querySelectorAll('[data-reminder]').forEach(b => b.addEventListener('click', () => copyReminder(b.dataset.reminder))); $('#broadcast-form')?.addEventListener('submit', sendBroadcast); $('#export-audit')?.addEventListener('click', exportAudit); }
// Final operational overrides for the current installer build.
// Keep the package actions backed by the release endpoint rather than an
// optimistic direct Supabase PATCH.
function openShipment(id) {
    const pkg = livePackageRows().find(x => String(x.id) === String(id));
    if (!pkg)
        return toast('Package was not found. Refresh and try again.', 'error');
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PACKAGE STATUS</p><h2>Update ${esc(pkg.tracking_number || pkg.id)}</h2><p>Payment status is set through the Release action. Use this screen only to review the current backend state.</p><div class="status-actions"><span>${packageState(pkg)}</span></div><div class="dialog-actions"><button class="secondary" data-close-update>Close</button></div>`);
    modal.querySelector('[data-close-update]').onclick = () => modal.remove();
}
// Last definitions in this legacy renderer are authoritative.  The previous
// Update popup directly patched cargo_packages; this version never does.
function legacy_packageTable_9(rows, title = 'Packages') {
    const canRelease = ['admin', 'logistics_manager', 'sales_manager'].includes(String(state.role || '').toLowerCase());
    return `<section class="panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} live package${rows.length === 1 ? '' : 's'}</p></div></div><div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Client</th><th>Category</th><th>Route / freight</th><th>Pieces</th><th>Weight / CBM</th><th>Manifest price</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x => { const group = parseManifestData(x).group || {}, lines = Number(group.line_count || group.line_items?.length || 0), paid = isPaidPackage(x); return `<tr><td><b>${esc(x.tracking_number || x.id)}</b>${lines > 1 ? `<br><small>${lines} cargo lines</small>` : ''}</td><td>${esc(x.consignee)}${x.phone ? `<br><small>${esc(x.phone)}</small>` : ''}</td><td>${status(x.cargo_category || 'general')}</td><td>${esc(x.origin || '—')} → ${esc(x.dest || '—')}<br><small>${esc(x.mode || '—')}${x.container_position ? ` · ${esc(x.container_position)}` : ''}</small></td><td>${esc(x.pcs ?? '—')}</td><td>${esc(x.chargeable_weight ?? x.weight ?? '—')}${x.volume_cbm != null ? ` kg<br><small>${esc(x.volume_cbm)} CBM</small>` : ' kg'}</td><td>${packagePrice(x)}${x.payment_mode ? `<br><small>${esc(x.payment_mode)}</small>` : ''}</td><td>${packageState(x)}</td><td><button class="row-btn" onclick="viewManifestDetails('${String(x.id).replaceAll("'", "\\'")}')">${lines > 1 ? 'View cargo' : 'Details'}</button> <button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button> ${canRelease && !paid ? `<button class="row-btn approve" onclick="releasePackage('${String(x.id).replaceAll("'", "\\'")}')">Release</button> ` : ''}<button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="muted">No packages in this category.</td></tr>'}</tbody></table></div></section>`;
}
function legacy_shipments_10() {
    const all = livePackageRows(), selected = state.packageCategory || 'all';
    // Paid packages are an archive.  They deliberately never appear in the
    // operational list or in General/Special/Sea category results.
    const active = all.filter(x => !isPaidPackage(x));
    const rows = selected === 'paid' ? all.filter(isPaidPackage) : selected === 'all' ? active : active.filter(x => String(x.cargo_category || 'general').toLowerCase() === selected);
    const tabs = [['all', 'Active packages'], ['general', 'General'], ['special', 'Special'], ['sea', 'Sea'], ['paid', 'Paid archive']];
    return `<section class="toolbar"><div class="search"><span>⌕</span><input id="shipment-search" placeholder="Search all packages, clients or tracking numbers" oninput="const q=this.value.toLowerCase().trim();document.querySelectorAll('.table-wrap tbody tr').forEach(row=>row.hidden=!!q&&!row.textContent.toLowerCase().includes(q))"></div><div class="category-tabs">${tabs.map(([key, label]) => `<button class="${selected === key ? 'active' : ''}" onclick="state.packageCategory='${key}';render()">${label}</button>`).join('')}</div>${state.role === "admin" ? '<button class="primary" data-goto="manifests">⇧ Import manifest</button>' : ""}</section>${packageTable(rows, 'Live packages')}`;
}
// Final package-workspace controls.  Payment allocation is intentionally a
// searchable, row-aligned picker so high-volume manifests remain practical.
function paymentLinkDialog(id) {
    const evidence = (state.data.notifications || []).find(x => String(x.id) === String(id));
    const packages = livePackageRows().filter(x => !isPaidPackage(x));
    if (!evidence)
        return toast('Payment evidence was not found. Refresh and try again.', 'error');
    if (!packages.length)
        return toast('There are no unpaid packages available to link.', 'error');
    const option = p => `<label class="payment-package-row" data-link-row="${esc(`${p.tracking_number || p.id} ${p.consignee || ''} ${p.phone || ''}`.toLowerCase())}"><input type="checkbox" value="${esc(p.id)}" data-payment-package><span class="payment-package-check" aria-hidden="true"></span><span class="payment-package-main"><b>${esc(p.tracking_number || p.id)}</b><small>${esc(p.consignee || 'Unassigned client')}${p.phone ? ` · ${esc(p.phone)}` : ''}</small></span><span class="payment-package-meta">${status(p.cargo_category || 'general')}<small>${packagePrice(p)}</small></span></label>`;
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RECONCILIATION</p><h2>Link payment evidence</h2><p>Select one or more unpaid packages. Confirming moves every selected package to <b>Paid</b>.</p><div class="payment-link-search"><span>⌕</span><input type="search" data-payment-search placeholder="Search tracking number, client name, or phone"></div><div class="payment-link-count"><span data-visible-count>${packages.length}</span> unpaid packages available</div><div class="package-link-list payment-picker">${packages.map(option).join('')}</div><div class="dialog-actions"><button class="primary" data-confirm-payment-link>Link selected packages</button><button class="secondary" data-close-payment-link>Cancel</button></div>`);
    modal.querySelector('[data-close-payment-link]').onclick = () => modal.remove();
    modal.querySelector('[data-payment-search]').addEventListener('input', event => {
        const query = String(event.target.value || '').trim().toLowerCase();
        let visible = 0;
        modal.querySelectorAll('[data-link-row]').forEach(row => { const match = !query || row.dataset.linkRow.includes(query); row.hidden = !match; if (match)
            visible++; });
        modal.querySelector('[data-visible-count]').textContent = visible;
    });
    modal.querySelector('[data-confirm-payment-link]').onclick = async (event) => {
        const button = event.currentTarget;
        const chosen = [...modal.querySelectorAll('[data-payment-package]:checked')].map(input => input.value);
        if (!chosen.length)
            return toast('Select at least one package.', 'error');
        button.disabled = true;
        button.textContent = 'Linking packages…';
        try {
            await adminRequest('/api/public/link-payment', { method: 'POST', body: JSON.stringify({ payment_notification_id: id, allocations: chosen.map(package_id => ({ package_id })) }) });
            modal.remove();
            toast(`${chosen.length} package${chosen.length === 1 ? '' : 's'} marked Paid.`);
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = 'Link selected packages';
            toast(`Payment link failed: ${error.message}`, 'error');
        }
    };
}
async function editPackageLocation(id) {
    const pkg = livePackageRows().find(x => String(x.id) === String(id));
    if (!pkg)
        return toast('Package was not found. Refresh and try again.', 'error');
    const current = pkg.location || pkg.warehouse_location || '';
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · WAREHOUSE LOCATION</p><h2>Set location</h2><p>${esc(pkg.tracking_number || pkg.id)} · ${esc(pkg.consignee || 'Unassigned client')}</p><form data-location-form><label>Location<input name="location" maxlength="100" value="${esc(current)}" placeholder="e.g. Nairobi warehouse · Shelf A-04" autofocus></label><p class="muted">This is a manual warehouse location. Leave it blank to clear a previous value.</p><p class="form-progress" data-location-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Save location</button><button class="secondary" type="button" data-cancel-location>Cancel</button></div></form>`);
    modal.querySelector('[data-cancel-location]').onclick = () => modal.remove();
    modal.querySelector('[data-location-form]').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget), button = event.currentTarget.querySelector('button[type="submit"]');
        const progress = modal.querySelector('[data-location-progress]');
        button.disabled = true;
        button.textContent = 'Saving location…';
        progress.textContent = 'Saving the warehouse location to the shared backend…';
        try {
            const location = String(form.get('location') || '').trim();
            try {
                await adminRequest(`/api/public/packages/${encodeURIComponent(pkg.id)}/location`, { method: 'PUT', body: JSON.stringify({ location }) });
            }
            catch (error) {
                // The production backend may still be on the release before the
                // location route. In that case use the same RLS-protected data path
                // already used by the desktop package workspace; permission errors
                // still remain backend/Supabase enforced.
                if (!/404|not found|route/i.test(String(error.message || error)))
                    throw error;
                await request(`rest/v1/cargo_packages?id=eq.${encodeURIComponent(pkg.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ location: location || null }) });
            }
            progress.textContent = 'Saved. Refreshing the package list…';
            modal.remove();
            toast('Package location saved.');
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = 'Save location';
            const raw = String(error.message || error);
            const missingColumn = /PGRST204|Could not find the 'location' column|column.*location.*does not exist/i.test(raw);
            const message = missingColumn ? 'Location is not enabled in the database yet. Run the Location SQL migration, then retry.' : raw;
            progress.textContent = `Unable to save: ${message}`;
            toast(`Location was not saved: ${message}`, 'error');
        }
    });
}
// Centralised, operator-friendly feedback.  Backend errors are useful to the
// support team, but raw PostgREST/Supabase payloads are not useful to the
// person operating the dashboard.  Keep the technical detail in the console
// and give the user an actionable, styled explanation instead.
function readableError(value) {
    let raw = String(value?.message || value || 'Something went wrong.').replace(/^Error:\s*/i, '').trim();
    try {
        const parsed = JSON.parse(raw);
        raw = String(parsed.message || parsed.error || parsed.details || raw);
    }
    catch { }
    const lower = raw.toLowerCase();
    if (/pgrst204|could not find.*location.*column|column.*location.*does not exist/.test(lower)) {
        return 'Location is not enabled in the shared database yet. Run the Location SQL update, then try again.';
    }
    if (/jwt|access token|unauthorized|401/.test(lower)) {
        return 'Your sign-in session has expired. Please sign out, sign in again, and retry.';
    }
    if (/403|administrator access|required|permission|row-level security/.test(lower)) {
        return 'You do not have permission for this action. Confirm that you are signed in with the correct company role.';
    }
    if (/failed to fetch|networkerror|network request|load failed|timed out/.test(lower)) {
        return 'DEX could not reach the shared backend. Check your internet connection, then retry.';
    }
    if (/duplicate|unique constraint/.test(lower)) {
        return 'That record already exists. Refresh the page and check the current list before trying again.';
    }
    if (/check constraint.*status/.test(lower)) {
        return 'The package status is not accepted by the deployed database. Refresh the app after the latest backend migration is applied.';
    }
    if (/^internal server error\.?$/.test(lower)) {
        return 'The live employee service is running an older backend build. Deploy commit e6763bb from my-mobile-companion, then restart DEX Admin Console and retry.';
    }
    return raw.length > 220 ? `${raw.slice(0, 217)}…` : raw;
}
function toast(message, kind = 'ok') {
    const isError = kind === 'error';
    const node = document.createElement('div');
    node.className = `toast ${isError ? 'error' : 'ok'}`;
    node.setAttribute('role', isError ? 'alert' : 'status');
    node.innerHTML = `<span class="toast-symbol">${isError ? '!' : '✓'}</span><div class="toast-copy"><b>${isError ? 'Action needs attention' : 'Done'}</b><span>${esc(isError ? readableError(message) : message)}</span></div><button class="toast-close" type="button" aria-label="Dismiss notification">×</button>`;
    document.body.append(node);
    const close = () => { node.classList.add('leaving'); setTimeout(() => node.remove(), 180); };
    node.querySelector('.toast-close').onclick = close;
    setTimeout(close, isError ? 7200 : 4200);
}
function packageTable(rows, title = "Packages") {
    const role = String(state.role || "").toLowerCase();
    const canRelease = ["admin", "logistics_manager", "sales_manager"].includes(role);
    const canAssignSales = ["admin", "sales_manager", "sales_rep", "logistics_manager", "finance_manager"].includes(role);
    const canEditLocation = ["admin", "logistics_manager", "sales_manager"].includes(role);
    const staff = (state.data?.employees || []).filter((employee) => employee.is_active !== false && !["admin", "finance_manager"].includes(String(employee.role || "").toLowerCase()));
    const query = String(state.packageSearchTerm || "").toLocaleLowerCase().trim();
    const filteredRows = rows.filter((pkg) => {
        if (!query)
            return true;
        const owner = staff.find((employee) => String(employee.id) === String(pkg.commission_employee_id));
        return [pkg.tracking_number, pkg.id, pkg.consignee, pkg.phone, pkg.cargo_category, pkg.location,
            pkg.warehouse_location, pkg.status, pkg.payment_status, packagePaymentStatus(pkg), owner?.full_name]
            .join(" ").toLocaleLowerCase().includes(query);
    });
    const pageSize = Math.max(4, Math.min(8, Math.floor((window.innerHeight - 430) / 58)));
    const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    const currentPage = Math.min(Math.max(0, Number(state.packagePage) || 0), pageCount - 1);
    state.packagePage = currentPage;
    const pageRows = filteredRows.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
    const first = filteredRows.length ? currentPage * pageSize + 1 : 0;
    const last = Math.min((currentPage + 1) * pageSize, filteredRows.length);
    return `<section class="panel package-list-panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${filteredRows.length} package${filteredRows.length === 1 ? "" : "s"}${query ? " matching search" : ""} · 8 per page</p></div></div><div class="table-wrap package-table-wrap" aria-label="Package list"><table><thead><tr><th>Tracking</th><th>Customer</th><th>Cargo</th><th>Location</th><th>Payment</th><th>Assigned staff</th><th>Actions</th></tr></thead><tbody>${pageRows.map((pkg) => {
        const id = String(pkg.id || pkg.tracking_number || "");
        const owner = staff.find((employee) => String(employee.id) === String(pkg.commission_employee_id));
        const lines = Number(parseManifestData(pkg).group?.line_count || parseManifestData(pkg).group?.line_items?.length || 0);
        const paid = packagePaymentStatus(pkg) === "paid";
        const released = packageIsReleased(pkg);
        const location = pkg.location || pkg.warehouse_location || "—";
        const weight = pkg.chargeable_weight ?? pkg.weight ?? "—";
        return `<tr class="${packagePaymentRowClass(pkg)}"><td class="package-tracking"><b>${esc(pkg.tracking_number || pkg.id)}</b><small>${esc(pkg.cargo_category || "General")}${lines > 1 ? ` · ${lines} cargo lines` : ""}</small></td><td class="package-customer"><b>${esc(pkg.consignee || "Unassigned customer")}</b>${pkg.phone ? `<small>${esc(pkg.phone)}</small>` : ""}</td><td class="package-cargo"><b>${esc(pkg.pcs ?? "—")} pcs</b><small>${esc(weight)} kg${pkg.volume_cbm != null ? ` · ${esc(pkg.volume_cbm)} CBM` : ""}</small></td><td class="package-location-cell"><span class="package-location">${esc(location)}</span>${canEditLocation ? `<button class="location-edit" onclick="editPackageLocation('${esc(id)}')">Edit location</button>` : ""}</td><td class="package-payment-cell"><b>${packagePrice(pkg)}</b><div>${packageState(pkg)}</div></td><td class="package-assignee">${esc(owner?.full_name || "Unassigned")}</td><td class="package-actions"><div class="package-action-buttons"><button class="row-btn" data-package-details="${esc(id)}">Details</button><button class="row-btn" data-reminder="${esc(id)}">Reminder</button>${canAssignSales ? `<button class="row-btn approve" data-assign-sales="${esc(id)}">Link staff</button>` : ""}${canRelease && paid && !released ? `<button class="row-btn paid" data-release-cargo="${esc(id)}">Release</button>` : ""}<button class="row-btn" data-track="${esc(id)}">Payment</button></div></td></tr>`;
    }).join("") || `<tr><td colspan="7" class="muted package-empty">${query ? "No packages match this search." : "No packages in this category."}</td></tr>`}</tbody></table></div><div class="package-pagination"><span>Showing ${first}–${last} of ${filteredRows.length}</span><div><button class="secondary" type="button" data-package-page="${currentPage - 1}" ${currentPage === 0 ? "disabled" : ""}>Previous</button><span>Page ${currentPage + 1} of ${pageCount}</span><button class="secondary" type="button" data-package-page="${currentPage + 1}" ${currentPage >= pageCount - 1 ? "disabled" : ""}>Next</button></div></div></section>`;
}
const paginatedPackagesTable = packageTable;
// Runtime finalisation: legacy declarations above cannot override these final
// bindings.  This is the payment archive and staff-account UX used by builds.
createEmployee = function () { const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · STAFF ACCESS</p><h2>Add team member</h2><form id="employee-form"><label>Full name<input name="full_name" minlength="2" required></label><label>Email<input name="email" type="email" required></label><label>Phone (optional)<input name="phone" type="tel"></label><label>Temporary password<input name="password" type="password" minlength="8" required></label><p class="muted">Choose the temporary password for this team member.</p><label>Company role<select name="role"><option value="sales_rep">Sales representative</option><option value="sales_manager">Sales manager</option><option value="logistics_manager">Logistics manager</option><option value="finance_manager">Finance manager</option><option value="admin">Administrator</option></select></label><p class="form-progress" data-create-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Create team member</button><button class="secondary" type="button" data-cancel-create>Cancel</button></div></form>`); modal.querySelector('[data-cancel-create]').onclick = () => modal.remove(); const form = modal.querySelector('#employee-form'), progress = modal.querySelector('[data-create-progress]'); form.onsubmit = async (event) => { event.preventDefault(); const button = form.querySelector('button[type="submit"]'), body = Object.fromEntries(new FormData(form)); button.disabled = true; button.textContent = 'Creating account…'; progress.textContent = 'Creating the staff account…'; try {
    await adminRequest('/api/public/admin/employees', { method: 'POST', body: JSON.stringify({ ...body, phone: body.phone?.trim() || null, commission_percentage: 0 }) });
    modal.remove();
    toast('Team member created successfully.');
    await refreshData();
}
catch (error) {
    const message = accountErrorMessage(error);
    button.disabled = false;
    button.textContent = 'Create team member';
    progress.textContent = message;
    toast(message, 'error');
} }; };
function parseMoneyValue(value) {
    const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
    if (!cleaned)
        return null;
    const amount = Number(cleaned);
    return Number.isFinite(amount) && amount > 0 ? amount : null;
}
function extractPaymentAmount(text) {
    const value = String(text || '');
    const patterns = [
        /(?:Ksh|KES)\s*([0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i,
        /(?:amount|paid|sent|received|transferred|payment of)\s*(?:is|:|of)?\s*(?:Ksh|KES)?\s*([0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i,
    ];
    for (const pattern of patterns) {
        const match = value.match(pattern);
        if (match) {
            const amount = parseMoneyValue(match[1]);
            if (amount !== null)
                return amount;
        }
    }
    return null;
}
function paymentEvidenceText(payment) {
    const text = String(payment?.text_content || '').trim();
    if (text)
        return text;
    if (payment?.image_url)
        return 'Screenshot evidence uploaded (no text note).';
    return 'No payment message attached.';
}
function paymentAmount(payment) {
    const raw = payment?.amount;
    if (raw !== null && raw !== undefined && String(raw).trim() !== '') {
        const stored = Number(raw);
        if (Number.isFinite(stored) && stored >= 0)
            return stored;
    }
    return extractPaymentAmount(payment?.text_content) || 0;
}
payments = function () { const all = state.data.notifications || [], view = state.paymentEvidenceView || 'pending', pending = all.filter(x => String(x.status || '').toUpperCase() !== 'LINKED'), linked = all.filter(x => String(x.status || '').toUpperCase() === 'LINKED'), rows = view === 'linked' ? linked : pending; return `<section class="panel compose"><div class="panel-head"><div><h2>Upload payment evidence</h2><p>Choose an image from this device, paste a copied image, or paste payment text. M-PESA amounts are detected automatically from the payment message.</p></div></div><form id="payment-upload"><label>Evidence type<select id="evidence-type" name="evidence_type"><option value="IMAGE">Payment screenshot</option><option value="TEXT">Text payment message</option></select></label><div class="payment-paste-tools"><button class="secondary" type="button" data-paste-payment-text>Paste copied text</button><span class="muted">For text you can also focus the message box and press Ctrl+V. For an image, copy it and press Ctrl+V anywhere in this form, or choose a local image below.</span></div><label id="image-field">Choose image from this device<input name="image" type="file" accept="image/*"></label><label id="note-field">Note attached to image (optional)<textarea name="image_note" placeholder="Optional internal note"></textarea></label><label id="text-field" style="display:none">Payment message<textarea name="text_content" placeholder="Paste the M-Pesa / payment message"></textarea><small class="payment-amount-hint" data-payment-amount-preview>Detected amount: Ksh 0.00</small></label><button class="primary" type="submit">Save</button></form></section><section class="panel"><div class="panel-head"><div><h2>${view === 'linked' ? 'Linked payment evidence' : 'Payment evidence awaiting link'}</h2><p>${view === 'linked' ? 'Archived evidence allocated to paid packages.' : 'Link evidence to one or multiple unpaid packages.'}</p></div><span class="count">${rows.length} records</span></div><div class="category-tabs evidence-tabs"><button class="${view === 'pending' ? 'active' : ''}" onclick="state.paymentEvidenceView='pending';render()">Awaiting link <span>${pending.length}</span></button><button class="${view === 'linked' ? 'active' : ''}" onclick="state.paymentEvidenceView='linked';render()">Linked evidence <span>${linked.length}</span></button></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence</th><th>Details</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${x.image_url ? `<button class="evidence-preview" data-evidence-image="${esc(x.image_url)}" title="Click to view full payment screenshot"><img data-evidence-thumb="${esc(x.image_url)}" alt="Payment evidence thumbnail"><span>View image</span></button>` : `<button class="row-btn" data-evidence-text="${esc(x.text_content || 'No payment message was attached.')}">View text</button>`}</td><td><div class="evidence-note">${esc(paymentEvidenceText(x))}</div></td><td><b class="payment-amount">${money(paymentAmount(x))}</b></td><td>${status(x.status || 'PENDING')}</td><td>${view === 'linked' ? '<span class="muted">Archived · linked</span>' : `<button class="row-btn" data-link-payment="${esc(x.id)}">Link package(s)</button> <button class="row-btn danger" data-delete-payment="${esc(x.id)}">Delete evidence</button>`}</td></tr>`).join('') || `<tr><td colspan="6" class="empty">${view === 'linked' ? 'No linked payment evidence yet.' : 'No payment evidence is awaiting a link.'}</td></tr>`}</tbody></table></div></section>`; };
paymentLinkDialog = function (id) { const evidence = (state.data.notifications || []).find(x => String(x.id) === String(id)), packages = livePackageRows().filter(x => !isPaidPackage(x)); if (!evidence)
    return toast('Payment evidence was not found. Refresh and try again.', 'error'); if (!packages.length)
    return toast('There are no unpaid packages available to link.', 'error'); const rows = packages.map(p => `<label class="payment-package-row" data-payment-search-row><input type="checkbox" value="${esc(p.id)}" data-payment-package><span class="payment-package-main"><b>${esc(p.tracking_number || p.id)}</b><small>${esc(p.consignee || 'Unassigned client')}${p.phone ? ` · ${esc(p.phone)}` : ''}</small></span><span class="payment-package-meta">${status(p.cargo_category || 'general')}<small>${packagePrice(p)}</small></span></label>`).join(''); const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RECONCILIATION</p><h2>Link payment evidence</h2><p>Selected packages become Paid; the evidence moves to Linked evidence.</p><div class="payment-link-search"><span>⌕</span><input type="search" data-payment-search placeholder="Search client name, tracking number, or phone"></div><div class="payment-link-count"><span data-visible-count>${packages.length}</span> unpaid packages shown</div><div class="package-link-list payment-picker">${rows}</div><div class="dialog-actions"><button class="primary" data-confirm-payment-link>Link selected packages</button><button class="secondary" data-close-payment-link>Cancel</button></div>`); modal.querySelector('[data-close-payment-link]').onclick = () => modal.remove(); modal.querySelector('[data-payment-search]').oninput = event => { const query = String(event.target.value || '').toLocaleLowerCase().trim(); let shown = 0; modal.querySelectorAll('[data-payment-search-row]').forEach(row => { const match = !query || String(row.textContent || '').toLocaleLowerCase().includes(query); row.style.display = match ? 'grid' : 'none'; if (match)
    shown++; }); modal.querySelector('[data-visible-count]').textContent = shown; }; modal.querySelector('[data-confirm-payment-link]').onclick = async (event) => { const button = event.currentTarget, chosen = [...modal.querySelectorAll('[data-payment-package]:checked')].map(input => input.value); if (!chosen.length)
    return toast('Select at least one package.', 'error'); button.disabled = true; button.textContent = 'Linking packages…'; try {
    await adminRequest('/api/public/link-payment', { method: 'POST', body: JSON.stringify({ payment_notification_id: id, allocations: chosen.map(package_id => ({ package_id })) }) });
    modal.remove();
    state.paymentEvidenceView = 'linked';
    toast(`${chosen.length} package${chosen.length === 1 ? '' : 's'} marked Paid; evidence moved to Linked evidence.`);
    await refreshData();
}
catch (error) {
    button.disabled = false;
    button.textContent = 'Link selected packages';
    toast(`Payment link failed: ${error.message}`, 'error');
} }; };
// Admin operational modules: package sales assignment, payment correction,
// employee maintenance, paste-to-upload evidence, and printable PDF exports.
const originalNavItemsForAdmin = navItems;
navItems = function (role) { const items = originalNavItemsForAdmin(role); if (role === 'admin')
    items.splice(items.findIndex(x => x[0] === 'payments'), 0, ['payment_control', 'Payment control', '◉']); return items; };
const originalPageTitle = pageTitle;
pageTitle = function () { return state.page === 'payment_control' ? 'Payment control' : originalPageTitle(); };
const originalRoleContent = roleContent;
roleContent = function () { if (state.role === 'admin' && state.page === 'payment_control')
    return paymentControlView(); return originalRoleContent(); };
// Keep the screenshot-matching paginated table before later legacy overrides replace it.
const dexPaginatedPackagesTableSnapshot = packageTable;
packageTable = function (rows, title = 'Packages') {
    const role = String(state.role || '').toLowerCase(), canSales = ['admin', 'sales_manager', 'sales_rep'].includes(role), canEditLocation = ['admin', 'logistics_manager', 'sales_manager'].includes(role);
    return `<section class="panel package-list-panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} live package${rows.length === 1 ? '' : 's'} · scroll the list independently</p></div></div><div class="table-wrap package-table-wrap" tabindex="0" aria-label="Scrollable package list"><table><thead><tr><th>Status</th><th>Tracking</th><th>Client</th><th>Category</th><th>Route / freight</th><th>Location</th><th>Pieces</th><th>Weight / CBM</th><th>Manifest price</th><th>Actions</th></tr></thead><tbody>${rows.map(x => { const group = parseManifestData(x).group || {}, lines = Number(group.line_count || group.line_items?.length || 0), paid = isPaidPackage(x), location = x.location || x.warehouse_location || '—', id = String(x.id).replaceAll("'", "\\'"); return `<tr class="${packagePaymentRowClass(x)}"><td>${packageState(x)}</td><td><b>${esc(x.tracking_number || x.id)}</b>${lines > 1 ? `<br><small>${lines} cargo lines</small>` : ''}</td><td>${esc(x.consignee)}${x.phone ? `<br><small>${esc(x.phone)}</small>` : ''}</td><td>${status(x.cargo_category || 'general')}</td><td>${esc(x.origin || '—')} → ${esc(x.dest || '—')}<br><small>${esc(x.mode || '—')}${x.container_position ? ` · ${esc(x.container_position)}` : ''}</small></td><td><span class="package-location">${esc(location)}</span>${canEditLocation ? `<button class="location-edit" onclick="editPackageLocation('${id}')">Edit</button>` : ''}</td><td>${esc(x.pcs ?? '—')}</td><td>${esc(x.chargeable_weight ?? x.weight ?? '—')}${x.volume_cbm != null ? ` kg<br><small>${esc(x.volume_cbm)} CBM</small>` : ' kg'}</td><td>${packagePrice(x)}${x.payment_mode ? `<br><small>${esc(x.payment_mode)}</small>` : ''}</td><td class="package-actions"><button class="row-btn" onclick="viewManifestDetails('${id}')">${lines > 1 ? 'View cargo' : 'Details'}</button><button class="row-btn" data-reminder="${esc(x.id)}">Copy reminder</button>${canSales ? `<button class="row-btn approve" onclick="assignPackageSale('${id}')">Sales</button>` : ''}<button class="row-btn" data-track="${esc(x.id)}">Update</button></td></tr>`; }).join('') || '<tr><td colspan="10" class="muted">No packages in this category.</td></tr>'}</tbody></table></div></section>`;
};
function employeeRecordId(employee) { return String(employee?.id || employee?.employee_id || '').trim(); }
staff = function () { const rows = state.data.employees || []; return `<section class="toolbar"><p class="muted">Manage company accounts and roles through the secured admin backend.</p><button class="primary" id="add-staff">+ Add team member</button></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Code</th><th>Role</th><th>Contact</th><th>Commission</th><th>Access</th><th>Actions</th></tr></thead><tbody>${rows.map(x => { const id = employeeRecordId(x); return `<tr><td><b>${esc(x.full_name)}</b><br><small>${esc(x.email)}</small></td><td>${esc(x.employee_code || id)}</td><td>${status(x.role)}</td><td>${esc(x.phone || '—')}</td><td>${x.commission_percentage ?? 0}%</td><td><button class="toggle ${x.is_active ? 'on' : ''}" data-employee="${esc(id)}" data-active="${x.is_active}"><i></i>${x.is_active ? 'Active' : 'Inactive'}</button></td><td><button class="row-btn" onclick="editEmployee('${esc(x.email || x.employee_code || id || '')}')">Edit information</button> <button class="row-btn danger" data-delete-employee="${esc(id)}">Delete</button></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">No staff records.</td></tr>'}</tbody></table></div></section>`; };
function assignPackageSale(id) { const pkg = livePackageRows().find(x => String(x.id) === String(id)); if (!pkg)
    return toast('Package was not found. Refresh and try again.', 'error'); const eligible = (state.data.employees || []).filter(e => e.is_active && !['admin', 'finance_manager'].includes(String(e.role || '').toLowerCase())), current = String(pkg.commission_employee_id || ''); const options = eligible.map(e => `<option value="${esc(e.id)}" ${current === String(e.id) ? 'selected' : ''}>${esc(e.full_name)} · ${esc(e.role)}</option>`).join(''); const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · SALES ATTRIBUTION</p><h2>Assign package to sales</h2><p><b>${esc(pkg.tracking_number || pkg.id)}</b> · ${esc(pkg.consignee || 'Client')}</p><form data-sales-form><label>Commission owner<select name="commission_employee_id"><option value="">No employee assigned</option>${options}</select></label><p class="muted">The backend records the employee assignment and calculates eligible commission when this package is paid.</p><p class="form-progress" data-sales-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Save sales assignment</button><button class="secondary" type="button" data-sales-cancel>Cancel</button></div></form>`); modal.querySelector('[data-sales-cancel]').onclick = () => modal.remove(); modal.querySelector('[data-sales-form]').onsubmit = async (event) => { event.preventDefault(); const form = event.currentTarget, button = form.querySelector('[type=submit]'), employee_id = new FormData(form).get('commission_employee_id') || null; button.disabled = true; button.textContent = 'Saving assignment…'; modal.querySelector('[data-sales-progress]').textContent = 'Saving this package’s sales owner to the backend…'; try {
    await adminRequest(`/api/public/packages/${encodeURIComponent(pkg.id)}/operations`, { method: 'PUT', body: JSON.stringify({ commission_employee_id: employee_id }) });
    modal.remove();
    toast('Sales assignment saved.');
    await refreshData();
}
catch (error) {
    button.disabled = false;
    button.textContent = 'Save sales assignment';
    toast(`Sales assignment was not saved: ${error.message}`, 'error');
} }; }
async function editEmployee(id) {
    const key = String(id || '').trim();
    let employee = (state.data.employees || []).find(x => [x.id, x.employee_id, x.user_id, x.employee_code, x.email].some(value => String(value || '').trim() === key));
    // Always retry against the authoritative admin endpoint when the local
    // render came from an older refresh or an older record shape.
    if (!employee) {
        try {
            const response = await adminRequest('/api/public/admin/employees');
            const rows = Array.isArray(response?.employees) ? response.employees : [];
            employee = rows.find(x => [x.id, x.employee_id, x.user_id, x.employee_code, x.email].some(value => String(value || '').trim() === key));
            if (employee)
                state.data.employees = rows;
        }
        catch (error) {
            return toast(`Could not reload employee details: ${error.message}`, 'error');
        }
    }
    if (!employee)
        return toast(`Employee record ${key || '(missing identifier)'} was not found in the admin backend. Refresh the Staff page and try again.`, 'error');
    const employeeId = employeeRecordId(employee);
    if (!employeeId)
        return toast('The backend returned an employee without a row identifier. Check the employee database record.', 'error');
    const roles = [['sales_rep', 'Sales representative'], ['sales_manager', 'Sales manager'], ['logistics_manager', 'Logistics manager'], ['finance_manager', 'Finance manager'], ['admin', 'Administrator']];
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · STAFF PROFILE</p><h2>Edit team member</h2><form data-edit-employee-form><label>Full name<input name="full_name" required value="${esc(employee.full_name || '')}"></label><label>Email<input name="email" type="email" required value="${esc(employee.email || '')}"></label><label>Phone<input name="phone" value="${esc(employee.phone || '')}"></label><label>Company role<select name="role">${roles.map(([value, label]) => `<option value="${value}" ${employee.role === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label><p class="form-progress" data-edit-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Save changes</button><button class="secondary" type="button" data-edit-cancel>Cancel</button></div></form>`);
    modal.querySelector('[data-edit-cancel]').onclick = () => modal.remove();
    modal.querySelector('[data-edit-employee-form]').onsubmit = async (event) => { event.preventDefault(); const form = event.currentTarget, button = form.querySelector('[type=submit]'), payload = Object.fromEntries(new FormData(form)); payload.phone = payload.phone || null; button.disabled = true; button.textContent = 'Saving changes…'; modal.querySelector('[data-edit-progress]').textContent = 'Updating the employee record and sign-in profile…'; try {
        await adminRequest('/api/public/admin/employees', { method: 'PATCH', body: JSON.stringify({ employee_id: employeeId, ...payload }) });
        modal.remove();
        toast('Employee information updated.');
        await refreshData();
    }
    catch (error) {
        button.disabled = false;
        button.textContent = 'Save changes';
        toast(`Employee details were not saved: ${error.message}`, 'error');
    } };
}
function paymentControlView() { const rows = state.data.notifications || []; return `<section class="role-banner compact"><div><span>ADMIN ONLY · AUDIT TRAILED</span><h2>Payment control</h2><p>Correct payment notification details when evidence was entered incorrectly. Every edit is recorded with a reason.</p></div></section><section class="panel"><div class="panel-head"><div><h2>All payment records</h2><p>Pending and linked evidence; corrections are written to the backend audit trail.</p></div><span class="count">${rows.length} records</span></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence / note</th><th>Amount</th><th>Sender</th><th>Status</th><th>Received</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.notification_number || x.id)}</b></td><td>${esc(x.text_content || x.evidence_type || 'Image evidence')}</td><td>${money(x.amount)}</td><td>${esc(x.sender_phone || '—')}</td><td>${status(x.status || 'PENDING')}</td><td>${date(x.uploaded_at || x.created_at)}</td><td><button class="row-btn" onclick="correctPayment('${esc(x.id)}')">Correct payment</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">No payment records.</td></tr>'}</tbody></table></div></section>`; }
function correctPayment(id) { const p = (state.data.notifications || []).find(x => String(x.id) === String(id)); if (!p)
    return toast('Payment was not found. Refresh and try again.', 'error'); const modal = packageDialog(`<p class="eyebrow">ADMIN ONLY · PAYMENT CONTROL</p><h2>Correct payment record</h2><p>${esc(p.notification_number || p.id)} · ${status(p.status || 'PENDING')}</p><form data-payment-correction><label>Correct amount<input name="amount" type="number" min="0" step="0.01" value="${paymentAmount(p) || ''}"></label><label>Sender phone<input name="sender_phone" value="${esc(p.sender_phone || '')}"></label><label>Payment note / text<textarea name="text_content">${esc(p.text_content || '')}</textarea></label><label>Reason for correction<textarea name="reason" required minlength="5" placeholder="Explain what was wrong and what was corrected"></textarea></label><p class="muted">This changes the payment record, not package allocation. Use Payment linking to change which packages the evidence clears.</p><div class="dialog-actions"><button class="primary" type="submit">Save audited correction</button><button class="secondary" type="button" data-correction-cancel>Cancel</button></div></form>`); modal.querySelector('[data-correction-cancel]').onclick = () => modal.remove(); modal.querySelector('[data-payment-correction]').onsubmit = async (event) => { event.preventDefault(); const form = event.currentTarget, button = form.querySelector('[type=submit]'), data = Object.fromEntries(new FormData(form)); button.disabled = true; button.textContent = 'Saving correction…'; try {
    await adminRequest('/api/public/admin/payment-control', { method: 'PATCH', body: JSON.stringify({ payment_notification_id: id, amount: data.amount === '' ? null : Number(data.amount), sender_phone: data.sender_phone || null, text_content: data.text_content || null, reason: data.reason }) });
    modal.remove();
    toast('Payment correction saved to the audit trail.');
    await refreshData();
}
catch (error) {
    button.disabled = false;
    button.textContent = 'Save audited correction';
    toast(`Payment correction failed: ${error.message}`, 'error');
} }; }
commissions = function () { const rows = state.data.commissions || [], employees = state.data.employees || [], employeeName = id => employees.find(e => String(e.id) === String(id))?.full_name || id; return `<section class="panel"><div class="panel-head"><div><h2>Employee commissions</h2><p>Administrators and finance managers are excluded. Export the selected month for payroll review.</p></div><span class="count">${money(rows.filter(x => x.status !== 'paid').reduce((a, x) => a + Number(x.amount || 0), 0))} outstanding</span></div><div class="commission-export"><label>Commission month<input type="month" id="commission-month" value="${new Date().toISOString().slice(0, 7)}"></label><button class="primary" id="export-commission-pdf">Download monthly PDF</button></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Employee</th><th>Gross profit</th><th>Rate</th><th>Commission</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(x => `<tr><td><b>${esc(x.reference || x.order_id)}</b></td><td>${esc(employeeName(x.employee_id))}</td><td>${money(x.gross_profit)}</td><td>${Number(x.rate || 0)}%</td><td>${money(x.amount)}</td><td>${status(x.status)}</td><td>${x.status === 'pending' ? `<button class="row-btn approve" data-commission="${x.id}">Approve</button>` : x.status === 'approved' ? `<button class="row-btn paid" data-paid="${x.id}">Mark paid</button>` : '—'}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No commission yet</td></tr>'}</tbody></table></div></section>`; };
async function exportMonthlyCommissions() { const month = document.querySelector('#commission-month')?.value || new Date().toISOString().slice(0, 7), employees = state.data.employees || [], escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); try {
    const report = await adminRequest(`/api/public/admin/commissions-report?month=${encodeURIComponent(month)}`), rows = report.commissions || [], total = rows.reduce((s, x) => s + Number(x.amount || 0), 0), html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font:13px Arial,sans-serif;color:#12202b;padding:24px}h1{margin:0 0 4px;color:#154b75}.sub{color:#587083;margin-bottom:20px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:8px;border-bottom:1px solid #d7e0e8}th{background:#eaf2f8;font-weight:700}.total{font-weight:bold;text-align:right;margin-top:16px}</style></head><body><h1>DEX Logistics · Employee Commissions</h1><div class="sub">Monthly report · ${escapeHtml(month)} · ${report.row_count} commission records · Generated ${new Date().toLocaleString()}</div><table><thead><tr><th>Employee</th><th>Package / reference</th><th>Gross value</th><th>Rate</th><th>Commission</th><th>Status</th></tr></thead><tbody>${rows.map(x => `<tr><td>${escapeHtml(x.employee_name || employees.find(e => String(e.id) === String(x.employee_id))?.full_name || x.employee_id)}</td><td>${escapeHtml(x.reference || x.order_id || x.cargo_package_id || '—')}</td><td>${money(x.gross_profit)}</td><td>${Number(x.rate ?? x.percentage ?? 0)}%</td><td>${money(x.amount)}</td><td>${escapeHtml(x.status || 'pending')}</td></tr>`).join('') || '<tr><td colspan="6">No commission records for this month.</td></tr>'}</tbody></table><div class="total">Total commissions: ${money(total)}</div></body></html>`, result = await window.dexAdmin.savePdf({ html, fileName: `DEX-Commissions-${month}.pdf` });
    if (!result?.canceled)
        toast(`Commission PDF saved: ${result.filePath}`);
}
catch (error) {
    toast(`PDF export failed: ${error.message}`, 'error');
} }
// Clipboard paste supports image evidence from anywhere in the form; text can
// be pasted natively into the message box or via the explicit clipboard button.
if (!window.__dexAmountPreviewBound) {
    window.__dexAmountPreviewBound = true;
    document.addEventListener('input', event => { const field = event.target.closest('#payment-upload textarea[name="text_content"]'); if (!field)
        return; const preview = document.querySelector('[data-payment-amount-preview]'), amount = extractPaymentAmount(field.value); if (preview)
        preview.textContent = `Detected amount: ${money(amount || 0)}`; });
}
if (!window.__dexPasteEvidenceBound) {
    window.__dexPasteEvidenceBound = true;
    document.addEventListener('paste', event => { const form = document.querySelector('#payment-upload'), input = form?.querySelector('input[name="image"]'); if (!input)
        return; const item = [...(event.clipboardData?.items || [])].find(x => x.type.startsWith('image/')); if (!item)
        return; const file = item.getAsFile(); if (!file)
        return; event.preventDefault(); const transfer = new DataTransfer(); transfer.items.add(new File([file], `payment-evidence-${Date.now()}.${file.type.split('/')[1] || 'png'}`, { type: file.type })); input.files = transfer.files; const selector = form.querySelector('#evidence-type'); if (selector && selector.value !== 'IMAGE') {
        selector.value = 'IMAGE';
        selector.dispatchEvent(new Event('change', { bubbles: true }));
    } let hint = form.querySelector('[data-paste-hint]'); if (!hint) {
        hint = document.createElement('p');
        hint.dataset.pasteHint = '';
        hint.className = 'muted';
        input.closest('label')?.append(hint);
    } hint.textContent = 'Pasted image attached. You can now save the payment evidence.'; toast('Clipboard image attached to payment evidence.'); });
    document.addEventListener('click', async (event) => { if (event.target.closest('#export-commission-pdf'))
        exportMonthlyCommissions(); const pasteButton = event.target.closest('[data-paste-payment-text]'); if (!pasteButton)
        return; const form = document.querySelector('#payment-upload'), selector = form?.querySelector('#evidence-type'), textarea = form?.querySelector('textarea[name="text_content"]'); if (!form || !selector || !textarea)
        return; selector.value = 'TEXT'; selector.dispatchEvent(new Event('change', { bubbles: true })); try {
        const text = await navigator.clipboard.readText();
        if (!text.trim())
            throw new Error('The clipboard has no text.');
        textarea.value = text;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.focus();
        toast('Copied payment text added. Review it, then save the evidence.');
    }
    catch (error) {
        textarea.focus();
        toast('Paste permission is unavailable. Press Ctrl+V in the Payment message box.', 'error');
    } });
}
if (!window.__dexEditEmployeeBound) {
    window.__dexEditEmployeeBound = true;
    document.addEventListener('click', event => { const editButton = event.target.closest('[data-edit-employee]'); if (editButton)
        editEmployee(editButton.dataset.editEmployee); const deleteEmployeeButton = event.target.closest('[data-delete-employee]'); if (deleteEmployeeButton)
        deleteEmployee(deleteEmployeeButton.dataset.deleteEmployee); const deletePaymentButton = event.target.closest('[data-delete-payment]'); if (deletePaymentButton)
        deletePaymentEvidence(deletePaymentButton.dataset.deletePayment); });
}
// Payment control can reverse an allocation safely; package tables use the
// complete available viewport and reveal controls based on scroll direction.
const refreshDataBeforePaymentControl = refreshData;
refreshData = async function () { await refreshDataBeforePaymentControl(); try {
    state.data.allocations = await request('rest/v1/payment_allocations?select=*&order=linked_at.desc&limit=1000');
}
catch (error) {
    console.warn('Payment allocations unavailable', error);
    state.data.allocations = [];
} if (state.page === 'payment_control')
    render(); };
const originalShellWithPage = shell;
shell = function (content) { return originalShellWithPage(content).replace('class="app-shell role-', 'class="app-shell page-' + esc(state.page) + ' role-'); };
const originalShipmentsWithViewport = shipments;
shipments = function () { return originalShipmentsWithViewport().replace('class="toolbar"', 'class="toolbar package-toolbar"'); };
paymentControlView = function () {
    const payments = state.data.notifications || [], allocations = state.data.allocations || [], packages = livePackageRows();
    const linkedCount = payments.filter(p => allocations.some(a => String(a.payment_notification_id) === String(p.id))).length;
    const pendingCount = payments.filter(p => !allocations.some(a => String(a.payment_notification_id) === String(p.id))).length;
    const packageFor = a => packages.find(p => String(p.id) === String(a.order_id) || String(p.tracking_number) === String(a.tracking_number));
    const linkedFor = p => allocations.filter(a => String(a.payment_notification_id) === String(p.id));
    return `<section class="role-banner compact payment-control-hero"><div><span>ADMIN ONLY · PAYMENT CONTROL</span><h2>Correct, review, and reverse payment links</h2><p>Every correction and unlink action requires a reason and is recorded in the backend audit trail. Removing the final payment link returns its package to Unpaid.</p></div></section><section class="payment-control-metrics"><article><span>Payment records</span><b>${payments.length}</b></article><article><span>Linked evidence</span><b>${linkedCount}</b></article><article><span>Awaiting links</span><b>${pendingCount}</b></article></section><section class="payment-control-list">${payments.map(p => { const linked = linkedFor(p); return `<article class="panel payment-control-card"><header class="payment-control-head"><div><span class="eyebrow">${esc(p.evidence_type || 'PAYMENT EVIDENCE')}</span><h3>${esc(p.notification_number || p.id)}</h3><small>${date(p.uploaded_at || p.created_at)}</small></div><div class="payment-control-total"><b>${money(paymentAmount(p))}</b>${status(linked.length ? 'LINKED' : p.status || 'PENDING')}</div></header><div class="payment-control-details"><span><small>Sender</small><b>${esc(p.sender_phone || '—')}</b></span><span><small>Message / note</small><b>${esc(p.text_content || 'No note attached')}</b></span>${p.image_url ? `<button class="row-btn" data-evidence-image="${esc(p.image_url)}">View evidence image</button>` : ''}<button class="row-btn" onclick="correctPayment('${esc(p.id)}')">Correct payment details</button><button class="row-btn danger" data-delete-payment="${esc(p.id)}">Delete evidence</button></div>${linked.length ? `<div class="linked-package-section"><div class="linked-package-title"><b>Linked packages</b><span>${linked.length} allocation${linked.length === 1 ? '' : 's'}</span></div>${linked.map(a => { const pkg = packageFor(a); return `<div class="linked-package-row"><div><b>${esc(pkg?.tracking_number || a.tracking_number || a.order_id)}</b><small>${esc(pkg?.consignee || 'Package')} · ${money(a.allocated_amount)}</small></div><span>${status(pkg?.status || 'paid')}</span><button class="row-btn danger" data-unlink-allocation="${esc(a.id)}">Unlink package</button></div>`; }).join('')}</div>` : `<div class="payment-control-unlinked">No package is currently linked. The evidence is available in the pending queue.</div>`}</article>`; }).join('') || '<section class="panel empty">No payment records are available.</section>'}</section>`;
};
function deletePaymentEvidence(id) {
    const payment = (state.data.notifications || []).find(x => String(x.id) === String(id));
    if (!payment)
        return toast('Payment evidence was not found. Refresh and try again.', 'error');
    const allocations = (state.data.allocations || []).filter(x => String(x.payment_notification_id) === String(id));
    if (allocations.length)
        return toast('Unlink every package from this evidence in Payment control before deleting it.', 'error');
    const modal = packageDialog(`<p class="eyebrow">ADMIN ONLY · PAYMENT CONTROL</p><h2>Delete payment evidence?</h2><p><b>${esc(payment.notification_number || payment.id)}</b> · ${status(payment.status || 'PENDING')}</p><p class="unlink-warning">This permanently removes the payment record and its uploaded screenshot when possible. The action is written to the payment audit trail.</p><form data-delete-payment-form><label>Reason for deletion<textarea name="reason" required minlength="5" maxlength="1000" placeholder="Explain why this evidence should be removed"></textarea></label><p class="form-progress" aria-live="polite"></p><div class="dialog-actions"><button class="primary danger-confirm" type="submit">Delete evidence</button><button class="secondary" type="button" data-delete-payment-cancel>Cancel</button></div></form>`);
    modal.querySelector('[data-delete-payment-cancel]').onclick = () => modal.remove();
    modal.querySelector('[data-delete-payment-form]').onsubmit = async (event) => { event.preventDefault(); const form = event.currentTarget, button = form.querySelector('[type="submit"]'), reason = String(new FormData(form).get('reason') || '').trim(); if (reason.length < 5)
        return toast('Enter a reason of at least 5 characters.', 'error'); button.disabled = true; button.textContent = 'Deleting evidence…'; form.querySelector('.form-progress').textContent = 'Writing the audit entry and removing the evidence…'; try {
        await adminRequest('/api/public/admin/payment-control', { method: 'DELETE', body: JSON.stringify({ payment_notification_id: id, reason }) });
        modal.remove();
        toast('Payment evidence deleted.');
        await refreshData();
    }
    catch (error) {
        button.disabled = false;
        button.textContent = 'Delete evidence';
        form.querySelector('.form-progress').textContent = error.message;
        toast(`Could not delete payment evidence: ${error.message}`, 'error');
    } };
}
function unlinkPaymentAllocation(allocationId) {
    const allocation = (state.data.allocations || []).find(a => String(a.id) === String(allocationId));
    if (!allocation)
        return toast('This payment link is no longer available. Refresh and try again.', 'error');
    const pkg = livePackageRows().find(p => String(p.id) === String(allocation.order_id) || String(p.tracking_number) === String(allocation.tracking_number));
    const modal = packageDialog(`<p class="eyebrow">ADMIN ONLY · REVERSE PAYMENT LINK</p><h2>Unlink this package?</h2><p><b>${esc(pkg?.tracking_number || allocation.tracking_number || allocation.order_id)}</b> · ${esc(pkg?.consignee || 'Package')} · ${money(allocation.allocated_amount)}</p><p class="unlink-warning">If this is the package’s last payment allocation, its status returns to <b>Unpaid</b>, its paid date/reference are cleared, and payment-triggered commissions are removed. If another evidence allocation remains, the package stays Paid. The evidence returns to Awaiting link when no allocations remain.</p><form data-unlink-form><label>Reason for unlinking<textarea name="reason" required minlength="5" maxlength="1000" placeholder="Explain why this payment was linked incorrectly"></textarea></label><p class="form-progress" aria-live="polite"></p><div class="dialog-actions"><button class="primary danger-confirm" type="submit">Unlink package</button><button class="secondary" type="button" data-unlink-cancel>Keep link</button></div></form>`);
    modal.querySelector('[data-unlink-cancel]').onclick = () => modal.remove();
    modal.querySelector('[data-unlink-form]').onsubmit = async (event) => { event.preventDefault(); const form = event.currentTarget, button = form.querySelector('[type="submit"]'), reason = String(new FormData(form).get('reason') || '').trim(); if (reason.length < 5)
        return toast('Enter a reason of at least 5 characters.', 'error'); button.disabled = true; button.textContent = 'Reversing payment…'; form.querySelector('.form-progress').textContent = 'Removing the allocation and restoring the package state…'; try {
        await adminRequest('/api/public/admin/payment-control', { method: 'DELETE', body: JSON.stringify({ allocation_id: allocationId, reason }) });
        modal.remove();
        toast('Payment link removed; package and evidence states were reconciled.');
        await refreshData();
    }
    catch (error) {
        button.disabled = false;
        button.textContent = 'Unlink package';
        form.querySelector('.form-progress').textContent = error.message;
        toast(`Could not unlink package: ${error.message}`, 'error');
    } };
}
if (!window.__dexPaymentControlActionsBound) {
    window.__dexPaymentControlActionsBound = true;
    document.addEventListener('click', event => { const button = event.target.closest('[data-unlink-allocation]'); if (button)
        unlinkPaymentAllocation(button.dataset.unlinkAllocation); });
}
// The package header and toolbar remain visible; scrolling never hides them.
// Payment linking guard: the backend correctly rejects allocations whose
// package value is greater than the uploaded evidence. Make that rule visible
// before the operator submits the form instead of allowing a confusing 400.
paymentLinkDialog = function (id) {
    const evidence = (state.data.notifications || []).find(x => String(x.id) === String(id));
    const packages = livePackageRows().filter(x => !isPaidPackage(x));
    if (!evidence)
        return toast('Payment evidence was not found. Refresh and try again.', 'error');
    if (!packages.length)
        return toast('There are no unpaid packages available to link.', 'error');
    const evidenceTotal = paymentAmount(evidence);
    const rowData = packages.map(p => ({ package: p, value: packageValue(p), eligible: !evidenceTotal || packageValue(p) <= evidenceTotal + 0.01 }));
    const option = ({ package: p, value, eligible }) => `<label class="payment-package-row ${eligible ? '' : 'payment-package-unavailable'}" data-payment-search-row><input type="checkbox" value="${esc(p.id)}" data-payment-package ${eligible ? '' : 'disabled'}><span class="payment-package-main"><b>${esc(p.tracking_number || p.id)}</b><small>${esc(p.consignee || 'Unassigned client')}${p.phone ? ` · ${esc(p.phone)}` : ''}</small></span><span class="payment-package-meta">${status(p.cargo_category || 'general')}<small>${packagePrice(p)}</small>${eligible ? '' : `<small class="muted">Requires ${money(value)} evidence</small>`}</span></label>`;
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RECONCILIATION</p><h2>Link payment evidence</h2><p>Selected packages become <b>Paid</b>; the evidence moves to Linked evidence.</p><div class="payment-link-amount"><b>Evidence available: ${money(evidenceTotal)}</b><span>Only packages whose total value is covered by this evidence can be linked.</span></div><div class="payment-link-search"><span>⌕</span><input type="search" data-payment-search placeholder="Search client name, tracking number, or phone"></div><div class="payment-link-count"><span data-visible-count>${rowData.filter(x => x.eligible).length}</span> eligible package${rowData.filter(x => x.eligible).length === 1 ? '' : 's'} shown</div><div class="package-link-list payment-picker">${rowData.map(option).join('')}</div><div class="dialog-actions"><button class="primary" data-confirm-payment-link>Link selected packages</button><button class="secondary" data-close-payment-link>Cancel</button></div>`);
    modal.querySelector('[data-close-payment-link]').onclick = () => modal.remove();
    modal.querySelector('[data-payment-search]').oninput = event => { const query = String(event.target.value || '').toLocaleLowerCase().trim(); let shown = 0; modal.querySelectorAll('[data-payment-search-row]').forEach(row => { const match = !query || String(row.textContent || '').toLocaleLowerCase().includes(query); row.style.display = match ? 'grid' : 'none'; if (match && !row.querySelector('[data-payment-package]')?.disabled)
        shown++; }); modal.querySelector('[data-visible-count]').textContent = shown; };
    modal.querySelector('[data-confirm-payment-link]').onclick = async (event) => { const button = event.currentTarget, chosen = [...modal.querySelectorAll('[data-payment-package]:checked')].map(input => input.value), total = chosen.reduce((sum, packageId) => sum + Number(rowData.find(x => String(x.package.id) === String(packageId))?.value || 0), 0); if (!chosen.length)
        return toast('Select at least one eligible package.', 'error'); if (evidenceTotal && total > evidenceTotal + 0.01)
        return toast(`Selected packages total ${money(total)}, but this evidence is only ${money(evidenceTotal)}. Link fewer packages or upload the complete payment evidence.`, 'error'); button.disabled = true; button.textContent = 'Linking packages…'; try {
        await adminRequest('/api/public/link-payment', { method: 'POST', body: JSON.stringify({ payment_notification_id: id, allocations: chosen.map(package_id => ({ package_id })) }) });
        modal.remove();
        state.paymentEvidenceView = 'linked';
        toast(`${chosen.length} package${chosen.length === 1 ? '' : 's'} marked Paid; evidence moved to Linked evidence.`);
        await refreshData();
    }
    catch (error) {
        button.disabled = false;
        button.textContent = 'Link selected packages';
        toast(`Payment link failed: ${error.message}`, 'error');
    } };
};
/* Desktop business workflow improvements. These last bindings intentionally
   override legacy renderer definitions without changing the mobile client. */
const hydrateIdentityBeforeDesktopImprovements = hydrateIdentity;
hydrateIdentity = async function () {
    await hydrateIdentityBeforeDesktopImprovements();
    const userId = state.session?.user?.id;
    if (!userId)
        return;
    const rows = await request(`rest/v1/employees?user_id=eq.${encodeURIComponent(userId)}&select=*`).catch(() => []);
    state.employee =
        rows?.[0] ||
            (state.data?.employees || []).find((employee) => String(employee.user_id) === String(userId)) ||
            null;
};
const refreshDataBeforeDesktopImprovements = refreshData;
refreshData = async function () {
    await refreshDataBeforeDesktopImprovements();
    const userId = state.session?.user?.id;
    if (userId) {
        const rows = await request(`rest/v1/employees?user_id=eq.${encodeURIComponent(userId)}&select=*`).catch(() => []);
        state.employee =
            rows?.[0] ||
                (state.data?.employees || []).find((employee) => String(employee.user_id) === String(userId)) ||
                state.employee ||
                null;
        if (state.session)
            render();
    }
};
function currentEmployee() {
    const userId = String(state.session?.user?.id || "");
    return (state.employee ||
        (state.data?.employees || []).find((employee) => String(employee.user_id || "") === userId) ||
        null);
}
function eligibleCommissionStaff() {
    const rows = (state.data?.employees || []).filter((employee) => employee.is_active !== false &&
        !["admin", "finance_manager"].includes(String(employee.role || "").toLowerCase()));
    const own = currentEmployee();
    if (own &&
        !["admin", "finance_manager"].includes(String(own.role || "").toLowerCase()) &&
        !rows.some((employee) => String(employee.id) === String(own.id))) {
        rows.push(own);
    }
    return rows;
}
function employeeKeys(employee) {
    return [
        employee?.id,
        employee?.employee_id,
        employee?.employee_code,
        employee?.user_id,
        employee?.email,
        employee?.full_name,
    ]
        .filter(Boolean)
        .map((value) => String(value).trim().toLowerCase());
}
function employeeMatchesValue(value, employee) {
    const candidate = String(value || "")
        .trim()
        .toLowerCase();
    return Boolean(candidate && employeeKeys(employee).includes(candidate));
}
function rowBelongsToEmployee(row, employee) {
    return [row?.employee_id, row?.employee_code, row?.employee_email, row?.user_id].some((value) => employeeMatchesValue(value, employee));
}
function packageBelongsToEmployee(pkg, employee) {
    if (!employee)
        return false;
    if (String(pkg?.commission_employee_id || "") === String(employee.id || ""))
        return true;
    const legacyOwner = String(pkg?.sales_rep || pkg?.sales_rep_email || pkg?.assigned_to || pkg?.registered_by || "")
        .trim()
        .toLowerCase();
    return Boolean(legacyOwner &&
        employeeKeys(employee).some((key) => key === legacyOwner || (key.length > 4 && legacyOwner.includes(key))));
}
function packagePaymentStatus(pkg) {
    const stored = String(pkg?.payment_status || "")
        .toLowerCase()
        .replace(/[ -]/g, "_");
    if (["unpaid", "part_paid", "paid", "invoice"].includes(stored))
        return stored;
    const legacy = String(pkg?.status || "").toLowerCase();
    if (pkg?.paid_at || ["paid", "cleared", "collected", "released"].includes(legacy))
        return "paid";
    return "unpaid";
}
function packagePaymentRowClass(pkg) {
    const paymentStatus = packagePaymentStatus(pkg);
    return paymentStatus === "paid" ? "payment-paid" : paymentStatus === "unpaid" ? "payment-unpaid" : "";
}
function packageIsReleased(pkg) {
    return (Boolean(pkg?.collected_at) ||
        ["collected", "released"].includes(String(pkg?.status || "").toLowerCase()));
}
packageValue = function (pkg) {
    return (Number(pkg?.cost ??
        pkg?.total_price_kes ??
        pkg?.billing_amount ??
        pkg?.price ??
        pkg?.amount ??
        pkg?.total ??
        0) || 0);
};
isPaidPackage = function (pkg) {
    return packagePaymentStatus(pkg) === "paid" || packageIsReleased(pkg);
};
packageState = function (pkg) {
    if (packageIsReleased(pkg))
        return status("Released");
    const labels = { unpaid: "Unpaid", part_paid: "Part paid", paid: "Paid", invoice: "Invoice" };
    return status(labels[packagePaymentStatus(pkg)]);
};
const dexMonthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function dexMonthKey(value) {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.valueOf()))
        return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function dexCurrentMonthKey() {
    return dexMonthKey(new Date());
}
function dexMonthSelection(value) {
    const s = String(value || "");
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(s) ? s : dexCurrentMonthKey();
}
function dexYearSelection(value) {
    const y = Number(value);
    return Number.isInteger(y) && y >= 2000 && y <= 2100 ? String(y) : String(new Date().getFullYear());
}
function dexPeriodLabel(period, selected) {
    if (period === "year")
        return dexYearSelection(selected);
    const s = dexMonthSelection(selected);
    return `${s.slice(0, 4)} ${dexMonthNames[Number(s.slice(5, 7)) - 1]}`;
}
function dexDateInPeriod(value, period, selected) {
    if (!value)
        return false;
    const d = new Date(value);
    if (Number.isNaN(d.valueOf()))
        return false;
    return period === "year" ? String(d.getFullYear()) === dexYearSelection(selected) : dexMonthKey(d) === dexMonthSelection(selected);
}
function commissionDateMatches(value, period, selected) {
    return dexDateInPeriod(value, period, selected);
}
function commissionPeriodControls(scope, period, selected) {
    const isYear = period === "year";
    const selYear = isYear ? dexYearSelection(selected) : dexMonthSelection(selected).slice(0, 4);
    const selMonth = isYear ? "" : dexMonthSelection(selected).slice(5, 7);
    const label = dexPeriodLabel(period, selected);
    const nowYear = new Date().getFullYear();
    const firstYear = Math.min(nowYear - 6, Number(selYear));
    const lastYear = Math.max(nowYear + 1, Number(selYear));
    const yearOptions = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i)
        .map((y) => `<option value="${y}" ${String(y) === String(selYear) ? "selected" : ""}>${y}</option>`)
        .join("");
    const monthOptions = `<option value="year" ${isYear ? "selected" : ""}>Full year</option>` +
        dexMonthNames
            .map((name, i) => {
            const v = String(i + 1).padStart(2, "0");
            return `<option value="${v}" ${v === selMonth ? "selected" : ""}>${name}</option>`;
        })
            .join("");
    return `<div class="period-filter" data-period-scope="${esc(scope)}"><button type="button" class="period-filter-btn" data-period-toggle onclick="togglePeriodFilter(this)" aria-haspopup="dialog" aria-expanded="false" title="Filter by year and month" aria-label="Filter period: ${esc(label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span>${esc(label)}</span></button><div class="period-popover" hidden role="dialog" aria-label="Filter by year and month"><div class="period-pop-head"><b>Filter period</b><span data-period-preview>${esc(label)}</span></div><label>Year<select data-period-year onchange="updatePeriodPreview(this)">${yearOptions}</select></label><label>Month<select data-period-month onchange="updatePeriodPreview(this)">${monthOptions}</select></label><div class="period-pop-actions"><button type="button" class="period-reset" onclick="resetPeriodFilter('${esc(scope)}')">Current month</button><button type="button" class="primary period-apply" onclick="applyPeriodFilter('${esc(scope)}',this)">Apply</button></div></div></div>`;
}
function updatePeriodPreview(selectEl) {
    const pop = selectEl.closest(".period-popover");
    const preview = pop?.querySelector("[data-period-preview]");
    if (!preview)
        return;
    const year = pop.querySelector("[data-period-year]")?.value;
    const month = pop.querySelector("[data-period-month]")?.value || "";
    preview.textContent = !month || month === "year" ? String(year) : `${year} ${dexMonthNames[Number(month) - 1]}`;
}
function togglePeriodFilter(btn) {
    const pop = btn.closest(".period-filter")?.querySelector(".period-popover");
    if (!pop)
        return;
    const opening = pop.hidden;
    document.querySelectorAll(".period-popover").forEach((p) => {
        p.hidden = true;
        p.closest(".period-filter")?.querySelector("[data-period-toggle]")?.setAttribute("aria-expanded", "false");
    });
    if (opening) {
        pop.hidden = false;
        btn.setAttribute("aria-expanded", "true");
        pop.querySelector("[data-period-year]")?.focus();
    }
}
function applyPeriodFilter(scope, btn) {
    const pop = btn.closest(".period-popover");
    const year = dexYearSelection(pop?.querySelector("[data-period-year]")?.value);
    const month = pop?.querySelector("[data-period-month]")?.value || "";
    if (!month || month === "year") {
        state[`${scope}Period`] = "year";
        state[`${scope}Year`] = year;
    }
    else {
        state[`${scope}Period`] = "month";
        state[`${scope}Year`] = year;
        state[`${scope}Month`] = `${year}-${month}`;
    }
    render();
    if (typeof loadCommissionReport === "function")
        loadCommissionReport(scope);
}
function resetPeriodFilter(scope) {
    const now = new Date();
    state[`${scope}Period`] = "month";
    state[`${scope}Year`] = String(now.getFullYear());
    state[`${scope}Month`] = dexCurrentMonthKey();
    render();
    if (typeof loadCommissionReport === "function")
        loadCommissionReport(scope);
}
if (!window.__dexPeriodFilterBound) {
    window.__dexPeriodFilterBound = true;
    const closePeriodPopovers = () => document.querySelectorAll(".period-popover").forEach((p) => {
        p.hidden = true;
        p.closest(".period-filter")?.querySelector("[data-period-toggle]")?.setAttribute("aria-expanded", "false");
    });
    document.addEventListener("click", (event) => {
        if (!event.target.closest(".period-filter"))
            closePeriodPopovers();
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape")
            closePeriodPopovers();
    });
}
function commissionDateForRow(row) {
    return row?.paid_at || row?.created_at || row?.updated_at || null;
}
function commissionRowsForEmployee(employee, rows = state.data?.commissions || []) {
    return rows.filter((row) => rowBelongsToEmployee(row, employee));
}
function commissionsForDashboardEmployee(employee, period, selected) {
    return commissionRowsForEmployee(employee).filter((row) => commissionDateMatches(commissionDateForRow(row), period, selected));
}
function packagesForDashboardEmployee(employee, period, selected) {
    return (state.data?.packages || []).filter((pkg) => packageBelongsToEmployee(pkg, employee) &&
        commissionDateMatches(pkg.registered_at || pkg.imported_at || pkg.created_at, period, selected));
}
function customerCount(packages) {
    const customers = new Set();
    for (const pkg of packages) {
        const key = String(pkg.customer_id || pkg.phone || pkg.consignee || pkg.id || "")
            .trim()
            .toLowerCase();
        if (key)
            customers.add(key);
    }
    return customers.size;
}
function dashboardCommissionOverview() {
    const isAdmin = String(state.role || "").toLowerCase() === "admin";
    const staff = eligibleCommissionStaff();
    const period = state.dashboardPeriod === "year" ? "year" : "month";
    const selected = period === "year" ? dexYearSelection(state.dashboardYear) : dexMonthSelection(state.dashboardMonth);
    const allChoice = isAdmin && (state.dashboardEmployeeId || "all") === "all";
    let people = isAdmin ? staff : [currentEmployee()].filter(Boolean);
    if (isAdmin && !allChoice)
        people = people.filter((employee) => String(employee.id) === String(state.dashboardEmployeeId));
    const cards = people.map((employee) => {
        const commissionRows = commissionsForDashboardEmployee(employee, period, selected);
        const packageRows = packagesForDashboardEmployee(employee, period, selected);
        const commissionTotal = commissionRows.reduce((sum, row) => sum + Number(row.amount ?? row.commission_amount ?? 0), 0);
        const salesTotal = packageRows.reduce((sum, pkg) => sum + packageValue(pkg), 0);
        return `<article class="panel employee-overview-card"><div class="panel-head"><div><h2>${esc(employee.full_name || employee.name || employee.email || "Staff member")}</h2><p>${esc(roleLabel(employee.role || ""))} · ${esc(dexPeriodLabel(period, selected))}</p></div></div><div class="employee-overview-metrics"><div><small>Commission</small><b>${money(commissionTotal)}</b></div><div><small>Total sold</small><b>${money(salesTotal)}</b></div><div><small>Customers</small><b>${customerCount(packageRows)}</b></div></div></article>`;
    });
    const aggregatePackages = people.flatMap((employee) => packagesForDashboardEmployee(employee, period, selected));
    const aggregateCommissions = people.flatMap((employee) => commissionsForDashboardEmployee(employee, period, selected));
    const totalCommission = aggregateCommissions.reduce((sum, row) => sum + Number(row.amount ?? row.commission_amount ?? 0), 0);
    const totalSales = aggregatePackages.reduce((sum, pkg) => sum + packageValue(pkg), 0);
    const uniqueCustomers = new Set(people.flatMap((employee) => packagesForDashboardEmployee(employee, period, selected)
        .map((pkg) => String(pkg.customer_id || pkg.phone || pkg.consignee || pkg.id || "")
        .trim()
        .toLowerCase())
        .filter(Boolean))).size;
    const employeeOptions = staff
        .map((employee) => `<option value="${esc(employee.id)}" ${String(state.dashboardEmployeeId || "all") === String(employee.id) ? "selected" : ""}>${esc(employee.full_name || employee.email || employee.id)}</option>`)
        .join("");
    return `<section class="role-banner compact"><div><span>${esc(roleLabel(state.role || ""))} · COMMISSION OVERVIEW</span><h2>Commission and sales analysis</h2><p>View your performance for ${esc(dexPeriodLabel(period, selected))}; administrators can select a staff member or compare everyone.</p></div></section><section class="commission-filter-bar">${commissionPeriodControls("dashboard", period, selected)}${isAdmin ? `<label>Staff member<select onchange="state.dashboardEmployeeId=this.value;render()"><option value="all" ${allChoice ? "selected" : ""}>All staff</option>${employeeOptions}</select></label>` : ""}</section><section class="metrics">${metric("Commission", money(totalCommission), dexPeriodLabel(period, selected), "blue")}${metric("Total sold", money(totalSales), "Assigned package sales", "green")}${metric("Customers", uniqueCustomers, "Distinct linked customers", "amber")}</section><section class="employee-overview-grid">${cards.join("") || `<section class="panel empty">No commission-eligible staff records are available for this account.</section>`}</section>`;
}
overview = function () {
    return dashboardCommissionOverview();
};
departmentOverview = function () {
    return dashboardCommissionOverview();
};
function packageScrollToolbar() {
    return `<div class="package-scroll-controls" aria-label="Package list scroll controls"><button type="button" data-scroll-packages="up" aria-label="Scroll packages up" title="Scroll up">↑</button><button type="button" data-scroll-packages="down" aria-label="Scroll packages down" title="Scroll down">↓</button></div>`;
}
function packageSearchToolbar(title = "Search packages") {
    return `<div class="toolbar package-search-toolbar"><label class="search"><span>⌕</span><input type="search" placeholder="Search tracking number, customer, or phone" aria-label="Search packages" value="${esc(state.packageSearchTerm || "")}" oninput="filterPackageRows(this)"></label>${title ? `<span class="muted">${esc(title)}</span>` : ""}</div>`;
}
function filterPackageRows(input) {
    const selector = input.closest(".package-toolbar") ? ".package-toolbar input" : ".package-search-toolbar input";
    const cursor = input.selectionStart;
    state.packageSearchTerm = String(input.value || "");
    state.packagePage = 0;
    render();
    const replacement = document.querySelector(selector);
    if (replacement) {
        replacement.focus();
        try {
            replacement.setSelectionRange(cursor, cursor);
        }
        catch { }
    }
}
function packageDetails(id) {
    const pkg = (state.data?.packages || []).find((row) => String(row.id) === String(id));
    if (!pkg)
        return toast("Package was not found. Refresh and try again.", "error");
    const owner = (state.data?.employees || []).find((employee) => String(employee.id) === String(pkg.commission_employee_id));
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PACKAGE DETAILS</p><h2>${esc(pkg.tracking_number || pkg.id)}</h2><div class="package-detail-grid"><span><small>Customer</small><b>${esc(pkg.consignee || "Unassigned customer")}</b></span><span><small>Phone</small><b>${esc(pkg.phone || "—")}</b></span><span><small>Category</small><b>${esc(pkg.cargo_category || "General")}</b></span><span><small>Payment</small><b>${packageState(pkg)}</b></span><span><small>Assigned staff</small><b>${esc(owner?.full_name || "Not assigned")}</b></span><span><small>Pieces</small><b>${esc(pkg.pcs ?? "—")}</b></span><span><small>Weight / CBM</small><b>${esc(pkg.chargeable_weight ?? pkg.weight ?? "—")} kg${pkg.volume_cbm != null ? ` · ${esc(pkg.volume_cbm)} CBM` : ""}</b></span><span><small>Package value</small><b>${money(packageValue(pkg))}</b></span><span><small>Warehouse location</small><b>${esc(pkg.location || pkg.warehouse_location || "—")}</b></span>${pkg.paid_at ? `<span><small>Paid at</small><b>${date(pkg.paid_at)}</b></span>` : ""}${packageIsReleased(pkg) ? `<span><small>Released at</small><b>${date(pkg.collected_at)}</b></span>` : ""}</div><div class="dialog-actions"><button class="secondary" data-close-package-details>Close</button></div>`);
    modal.querySelector("[data-close-package-details]").onclick = () => modal.remove();
}
function releaseCargo(id) {
    const pkg = (state.data?.packages || []).find((row) => String(row.id) === String(id));
    if (!pkg)
        return toast("Package was not found. Refresh and try again.", "error");
    if (packagePaymentStatus(pkg) !== "paid")
        return toast("Cargo can only be released after the package is fully paid.", "error");
    if (packageIsReleased(pkg))
        return toast("This cargo has already been released.");
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · CARGO RELEASE</p><h2>Release ${esc(pkg.tracking_number || pkg.id)}?</h2><p>${esc(pkg.consignee || "Customer")} · ${money(packageValue(pkg))} paid</p><p class="muted">This records the physical handover. Payment status remains Paid.</p><div class="dialog-actions"><button class="primary" data-confirm-cargo-release>Confirm cargo release</button><button class="secondary" data-cancel-cargo-release>Cancel</button></div>`);
    modal.querySelector("[data-cancel-cargo-release]").onclick = () => modal.remove();
    modal.querySelector("[data-confirm-cargo-release]").onclick = async (event) => {
        const button = event.currentTarget;
        button.disabled = true;
        button.textContent = "Releasing cargo…";
        try {
            const result = await adminRequest(`/api/public/packages/${encodeURIComponent(pkg.id)}/release`, { method: "POST", body: JSON.stringify({}) });
            if (result?.error)
                throw new Error(result.error);
            modal.remove();
            toast(result?.already_released ? "Cargo was already released." : "Cargo released successfully.");
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = "Confirm cargo release";
            toast(`Cargo release failed: ${error.message}`, "error");
        }
    };
}
packageTable = function (rows, title = "Packages") {
    const role = String(state.role || "").toLowerCase();
    const canRelease = ["admin", "logistics_manager", "sales_manager"].includes(role);
    const canAssignSales = [
        "admin",
        "sales_manager",
        "sales_rep",
        "logistics_manager",
        "finance_manager",
    ].includes(role);
    const canEditLocation = ["admin", "logistics_manager", "sales_manager"].includes(role);
    const staff = (state.data?.employees || []).filter((employee) => employee.is_active !== false &&
        !["admin", "finance_manager"].includes(String(employee.role || "").toLowerCase()));
    return `<section class="panel package-list-panel"><div class="panel-head"><div><h2>${esc(title)}</h2><p>${rows.length} live package${rows.length === 1 ? "" : "s"} · scroll this list independently</p></div>${packageScrollToolbar()}</div><div class="table-wrap package-table-wrap" tabindex="0" aria-label="Scrollable package list"><table class="package-table-wide"><thead><tr><th>Payment status</th><th>Tracking</th><th>Customer</th><th>Category</th><th>Location</th><th>Pieces</th><th>Weight / CBM</th><th>Package value</th><th>Assigned staff</th><th>Actions</th></tr></thead><tbody>${rows
        .map((pkg) => {
        const id = String(pkg.id || pkg.tracking_number || "");
        const owner = staff.find((employee) => String(employee.id) === String(pkg.commission_employee_id));
        const lines = Number(parseManifestData(pkg).group?.line_count ||
            parseManifestData(pkg).group?.line_items?.length ||
            0);
        const paid = packagePaymentStatus(pkg) === "paid";
        const released = packageIsReleased(pkg);
        const location = pkg.location || pkg.warehouse_location || "—";
        return `<tr><td>${packageState(pkg)}</td><td><b>${esc(pkg.tracking_number || pkg.id)}</b>${lines > 1 ? `<br><small>${lines} cargo lines</small>` : ""}</td><td>${esc(pkg.consignee || "Unassigned customer")}${pkg.phone ? `<br><small>${esc(pkg.phone)}</small>` : ""}</td><td>${status(pkg.cargo_category || "general")}</td><td><span class="package-location">${esc(location)}</span>${canEditLocation ? `<button class="location-edit" onclick="editPackageLocation('${esc(id)}')">Edit</button>` : ""}</td><td>${esc(pkg.pcs ?? "—")}</td><td>${esc(pkg.chargeable_weight ?? pkg.weight ?? "—")} kg${pkg.volume_cbm != null ? `<br><small>${esc(pkg.volume_cbm)} CBM</small>` : ""}</td><td>${packagePrice(pkg)}</td><td>${esc(owner?.full_name || "Unassigned")}</td><td class="package-actions"><div class="package-action-buttons"><button class="row-btn" data-package-details="${esc(id)}">Details</button><button class="row-btn" data-reminder="${esc(id)}">Reminder</button>${canAssignSales ? `<button class="row-btn approve" data-assign-sales="${esc(id)}">Link staff</button>` : ""}${canRelease && paid && !released ? `<button class="row-btn paid" data-release-cargo="${esc(id)}">Release cargo</button>` : ""}<button class="row-btn" data-track="${esc(id)}">Payment state</button></div></td></tr>`;
    })
        .join("") || `<tr><td colspan="10" class="muted">No packages in this category.</td></tr>`}</tbody></table></div></section>`;
};
function shipments() {
    const all = livePackageRows();
    const selected = state.packageCategory || "all";
    const rows = selected === "all"
        ? all
        : ["unpaid", "part_paid", "paid", "invoice"].includes(selected)
            ? all.filter((pkg) => packagePaymentStatus(pkg) === selected)
            : selected === "released"
                ? all.filter(packageIsReleased)
                : all.filter((pkg) => String(pkg.cargo_category || "general").toLowerCase() === selected);
    const tabs = [
        ["all", "All"],
        ["general", "General"],
        ["special", "Special"],
        ["sea", "Sea"],
        ["unpaid", "Unpaid"],
        ["part_paid", "Part paid"],
        ["paid", "Paid"],
        ["invoice", "Invoice"],
        ["released", "Released"],
    ];
    const packagesMarkup = dexPaginatedPackagesTableSnapshot(rows, "Live packages").replace(/onclick="editPackageLocation\('([^']*)'\)"/g, 'data-edit-package-location="$1"');
    return `<section class="toolbar package-toolbar"><label class="search"><span>⌕</span><input type="search" placeholder="Search packages, customers, or tracking numbers" value="${esc(state.packageSearchTerm || "")}" oninput="filterPackageRows(this)"></label><div class="category-tabs">${tabs.map(([key, label]) => `<button class="${selected === key ? "active" : ""}" onclick="state.packageCategory='${key}';state.packagePage=0;render()">${label}</button>`).join("")}</div>${state.role === "admin" ? '<button class="primary" data-goto="manifests">⇧ Import manifest</button>' : ""}</section><section class="package-workspace">${packagesMarkup}</section>`;
}
const navItemsBeforeDesktopImprovements = navItems;
navItems = function (role) {
    const items = navItemsBeforeDesktopImprovements(role).filter(([id]) => !["tracking", "manifests"].includes(id));
    const packageIndex = items.findIndex(([id]) => ["shipments", "my_packages", "sales_packages", "warehouse_packages"].includes(id));
    items.splice(packageIndex >= 0 ? packageIndex + 1 : items.length, 0, [
        "manifests",
        "Import manifest",
        "⇧",
    ]);
    if (role !== "admin" && !items.some(([id]) => id === "my_commissions")) {
        const insertAt = Math.max(0, items.findIndex(([id]) => id === "announcements"));
        items.splice(insertAt < 0 ? items.length : insertAt, 0, [
            "my_commissions",
            "My commissions",
            "◈",
        ]);
    }
    return items;
};
const pageTitleBeforeDesktopImprovements = pageTitle;
pageTitle = function () {
    if (state.page === "manifests")
        return "Import manifest";
    if (state.page === "my_commissions")
        return "My commissions";
    if (state.page === "payment_control")
        return "Payment control";
    return pageTitleBeforeDesktopImprovements();
};
const roleContentBeforeDesktopImprovements = roleContent;
roleContent = function () {
    if (state.page === "manifests")
        return manifestView();
    if (state.page === "tracking")
        state.page = "overview";
    if (state.page === "overview")
        return dashboardCommissionOverview();
    if (state.page === "my_commissions")
        return commissions();
    if (state.page === "commissions")
        return commissions();
    return roleContentBeforeDesktopImprovements();
};
const departmentPackagesBeforeDesktopImprovements = departmentPackages;
departmentPackages = function (title, rows) {
    const selected = state.packageCategory || "all";
    const filteredRows = selected === "all"
        ? rows
        : ["unpaid", "part_paid", "paid", "invoice"].includes(selected)
            ? rows.filter((pkg) => packagePaymentStatus(pkg) === selected)
            : selected === "released"
                ? rows.filter(packageIsReleased)
                : rows.filter((pkg) => String(pkg.cargo_category || "general").toLowerCase() === selected);
    const tabs = [
        ["all", "All"],
        ["general", "General"],
        ["special", "Special"],
        ["sea", "Sea"],
        ["unpaid", "Unpaid"],
        ["part_paid", "Part paid"],
        ["paid", "Paid"],
        ["invoice", "Invoice"],
        ["released", "Released"],
    ];
    const packagesMarkup = dexPaginatedPackagesTableSnapshot(filteredRows, title).replace(/onclick="editPackageLocation\('([^']*)'\)"/g, 'data-edit-package-location="$1"');
    return `<section class="role-banner compact"><div><span>${esc(roleLabel(state.role))}</span><h2>${esc(title)}</h2></div><button class="text-btn" data-goto="overview">Back to overview →</button></section><section class="toolbar package-toolbar"><label class="search"><span>⌕</span><input type="search" placeholder="Search all visible packages" value="${esc(state.packageSearchTerm || "")}" oninput="filterPackageRows(this)"></label><div class="category-tabs">${tabs.map(([key, label]) => `<button class="${selected === key ? "active" : ""}" onclick="state.packageCategory='${key}';state.packagePage=0;render()">${label}</button>`).join("")}</div></section><section class="package-workspace">${packagesMarkup}</section>`;
};
releaseQueue = function () {
    const rows = (state.data?.packages || []).filter((pkg) => packagePaymentStatus(pkg) === "paid" && !packageIsReleased(pkg));
    return departmentPackages("Ready to release", rows);
};
function payments() {
    const all = state.data?.notifications || [];
    const allocations = state.data?.allocations || [];
    const linkedIds = new Set(allocations.map((allocation) => String(allocation.payment_notification_id)));
    const linked = all.filter((payment) => linkedIds.has(String(payment.id)) || String(payment.status || "").toUpperCase() === "LINKED");
    const pending = all.filter((payment) => !linkedIds.has(String(payment.id)) && String(payment.status || "").toUpperCase() !== "LINKED");
    const view = state.paymentEvidenceView || "pending";
    const rows = view === "linked" ? linked : pending;
    return `<section class="role-banner compact"><div><span>PAYMENT RECONCILIATION</span><h2>Link existing payment evidence</h2><p>Evidence is received through the configured payment source. This workspace is for linking evidence to one or more package tracking numbers.</p></div></section><section class="panel"><div class="panel-head"><div><h2>${view === "linked" ? "Linked payment evidence" : "Payment evidence awaiting link"}</h2><p>${view === "linked" ? "Add another package to an existing payment where balance remains." : "Link evidence to a package; partial payments can be followed by additional evidence."}</p></div><span class="count">${rows.length} records</span></div><div class="category-tabs evidence-tabs"><button class="${view === "pending" ? "active" : ""}" onclick="state.paymentEvidenceView='pending';render()">Awaiting link <span>${pending.length}</span></button><button class="${view === "linked" ? "active" : ""}" onclick="state.paymentEvidenceView='linked';render()">Linked evidence <span>${linked.length}</span></button></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Evidence</th><th>Details</th><th>Amount</th><th>Link state</th><th>Action</th></tr></thead><tbody>${rows.map((payment) => `<tr><td><b>${esc(payment.notification_number || payment.id)}</b></td><td>${payment.image_url ? `<button class="evidence-preview" data-evidence-image="${esc(payment.image_url)}"><img data-evidence-thumb="${esc(payment.image_url)}" alt="Payment evidence"><span>View image</span></button>` : `<button class="row-btn" data-evidence-text="${esc(payment.text_content || "No payment message was attached.")}">View text</button>`}</td><td><div class="evidence-note">${esc(payment.text_content || "No note attached")}</div></td><td><b>${money(paymentAmount(payment))}</b></td><td>${status(payment.status || "PENDING")}</td><td><button class="row-btn" data-link-payment="${esc(payment.id)}">${linkedIds.has(String(payment.id)) || String(payment.status || "").toUpperCase() === "LINKED" ? "Link another package" : "Link package(s)"}</button></td></tr>`).join("") || `<tr><td colspan="6" class="empty">${view === "linked" ? "No linked payment evidence yet." : "No payment evidence is awaiting a link."}</td></tr>`}</tbody></table></div></section>`;
}
function editPaymentAmountOnly(id) {
    const payment = (state.data?.notifications || []).find((row) => String(row.id) === String(id));
    if (!payment)
        return toast("Payment was not found. Refresh and try again.", "error");
    const current = paymentAmount(payment);
    const modal = packageDialog(`<p class="eyebrow">ADMIN ONLY · PAYMENT CONTROL</p><h2>Edit payment amount</h2><form data-payment-amount-only><label>Amount (Ksh)<input name="amount" type="number" min="0" step="0.01" inputmode="decimal" required value="${esc(current)}" autofocus></label><div class="dialog-actions"><button class="primary" type="submit">Save amount</button><button class="secondary" type="button" data-amount-cancel>Cancel</button></div></form>`);
    const input = modal.querySelector('[name="amount"]');
    input?.focus();
    input?.select();
    modal.querySelector("[data-amount-cancel]").onclick = () => modal.remove();
    modal.querySelector("[data-payment-amount-only]").onsubmit = async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector('[type="submit"]');
        const amount = Number(new FormData(form).get("amount"));
        if (!Number.isFinite(amount) || amount < 0)
            return toast("Enter a valid non-negative Ksh amount.", "error");
        button.disabled = true;
        button.textContent = "Saving amount…";
        try {
            await adminRequest("/api/public/admin/payment-control", {
                method: "PATCH",
                body: JSON.stringify({
                    payment_notification_id: id,
                    amount,
                    reason: "Payment amount edited from Payment Control amount field.",
                }),
            });
            modal.remove();
            toast("Payment amount updated and recorded in the audit trail.");
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = "Save amount";
            toast(`Payment amount was not saved: ${error.message}`, "error");
        }
    };
}
paymentControlView = function () {
    const payments = state.data?.notifications || [];
    const allocations = state.data?.allocations || [];
    const packages = livePackageRows();
    const packageFor = (allocation) => packages.find((pkg) => String(pkg.id) === String(allocation.order_id) ||
        String(pkg.tracking_number) === String(allocation.tracking_number));
    const linkedFor = (payment) => allocations.filter((allocation) => String(allocation.payment_notification_id) === String(payment.id));
    const linkedCount = payments.filter((payment) => linkedFor(payment).length > 0).length;
    const pendingCount = payments.length - linkedCount;
    return `<section class="role-banner compact payment-control-hero"><div><span>ADMIN ONLY · PAYMENT CONTROL</span><h2>Correct, review, and reverse payment links</h2><p>Payment amount corrections, evidence deletion, and allocation reversals are recorded with a reason.</p></div></section><section class="payment-control-metrics"><article><span>Payment records</span><b>${payments.length}</b></article><article><span>Linked evidence</span><b>${linkedCount}</b></article><article><span>Awaiting links</span><b>${pendingCount}</b></article></section><section class="payment-control-list">${payments
        .map((payment) => {
        const linked = linkedFor(payment);
        return `<article class="panel payment-control-card"><header class="payment-control-head"><div><span class="eyebrow">${esc(payment.evidence_type || "PAYMENT EVIDENCE")}</span><h3>${esc(payment.notification_number || payment.id)}</h3><small>${date(payment.uploaded_at || payment.created_at)}</small></div><div class="payment-control-total"><button type="button" class="payment-control-amount-edit" title="Click to edit payment amount" aria-label="Edit payment amount for ${esc(payment.notification_number || payment.id)}" onclick="editPaymentAmountOnly('${esc(payment.id)}')">${esc(money(paymentAmount(payment)))}</button>${status(linked.length ? "LINKED" : payment.status || "PENDING")}</div></header><div class="payment-control-details"><span class="payment-control-sender"><small>Sender</small><b>${esc(payment.sender_phone || "—")}</b></span><span class="payment-control-message"><small>Message / note</small><b>${esc(paymentEvidenceText(payment))}</b></span></div><div class="payment-control-actions">${payment.image_url ? `<button class="row-btn" data-evidence-image="${esc(payment.image_url)}">View evidence image</button>` : ""}<button class="row-btn" onclick="correctPayment('${esc(payment.id)}')">Correct payment amount / details</button><button class="row-btn" data-link-payment="${esc(payment.id)}">${linked.length ? "Link another tracking number" : "Link tracking number"}</button>${linked.length ? "" : `<button class="row-btn danger" data-delete-payment="${esc(payment.id)}">Delete evidence</button>`}</div>${linked.length
            ? `<div class="linked-package-section"><div class="linked-package-title"><b>Linked packages</b><span>${linked.length} allocation${linked.length === 1 ? "" : "s"}</span></div>${linked
                .map((allocation) => {
                const pkg = packageFor(allocation);
                return `<div class="linked-package-row"><div><b>${esc(pkg?.tracking_number || allocation.tracking_number || allocation.order_id)}</b><small>${esc(pkg?.consignee || "Package")} · ${money(allocation.allocated_amount)}</small></div>${packageState(pkg || { status: "paid" })}<button class="row-btn danger" data-unlink-allocation="${esc(allocation.id)}">Unlink payment</button></div>`;
            })
                .join("")}</div>`
            : `<div class="payment-control-unlinked">No package is currently linked. Link this evidence to a tracking number.</div>`}</article>`;
    })
        .join("") || `<section class="panel empty">No payment records are available.</section>`}</section>`;
};
function paymentBalance(pkg) {
    const cost = packageValue(pkg);
    const packageId = String(pkg.id || "");
    const tracking = String(pkg.tracking_number || "");
    const allocated = (state.data?.allocations || [])
        .filter((allocation) => String(allocation.order_id) === packageId ||
        (tracking && String(allocation.tracking_number) === tracking))
        .reduce((sum, allocation) => sum + Number(allocation.allocated_amount || 0), 0);
    return cost > 0 ? Math.max(0, cost - allocated) : null;
}
paymentLinkDialog = function (id) {
    const evidence = (state.data?.notifications || []).find((payment) => String(payment.id) === String(id));
    if (!evidence)
        return toast("Payment evidence was not found. Refresh and try again.", "error");
    const evidenceTotal = paymentAmount(evidence);
    const evidenceAlreadyAllocated = (state.data?.allocations || [])
        .filter((allocation) => String(allocation.payment_notification_id) === String(id))
        .reduce((sum, allocation) => sum + Number(allocation.allocated_amount || 0), 0);
    const evidenceRemaining = evidenceTotal > 0 ? Math.max(0, evidenceTotal - evidenceAlreadyAllocated) : null;
    if (evidenceRemaining === 0)
        return toast("This payment has already been fully allocated. Correct its amount in Payment control if the message total was wrong.", "error");
    const packages = livePackageRows().filter((pkg) => ["unpaid", "part_paid", "invoice"].includes(packagePaymentStatus(pkg)) &&
        !packageIsReleased(pkg));
    const candidates = packages.filter((pkg) => !(state.data?.allocations || []).some((allocation) => String(allocation.payment_notification_id) === String(id) &&
        (String(allocation.order_id) === String(pkg.id) ||
            String(allocation.tracking_number) === String(pkg.tracking_number || ""))));
    if (!candidates.length)
        return toast("There are no unpaid or part-paid packages available to link.", "error");
    const rows = candidates
        .map((pkg) => {
        const balance = paymentBalance(pkg);
        const defaultAmount = balance != null
            ? evidenceRemaining != null
                ? Math.min(balance, evidenceRemaining)
                : balance
            : evidenceRemaining || 0;
        return `<label class="payment-package-row" data-payment-search-row><input type="checkbox" data-payment-package value="${esc(pkg.id)}"><span class="payment-package-main"><b>${esc(pkg.tracking_number || pkg.id)}</b><small>${esc(pkg.consignee || "Unassigned customer")}${pkg.phone ? ` · ${esc(pkg.phone)}` : ""}</small><small>Balance: ${balance == null ? "Not set" : money(balance)} · ${esc(packagePaymentStatus(pkg).replace("_", " "))}</small></span><span class="payment-package-meta">${status(pkg.cargo_category || "general")}<label class="allocation-amount">This payment<input type="number" min="0.01" step="0.01" max="${balance == null ? "" : balance}" value="${defaultAmount > 0 ? defaultAmount.toFixed(2) : ""}" data-allocation-amount></label></span></label>`;
    })
        .join("");
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT RECONCILIATION</p><h2>Link payment evidence</h2><p>Choose one or more tracking numbers and the amount from this payment allocated to each. Additional evidence can be linked to a part-paid tracking number later.</p><div class="payment-link-amount"><b>Payment amount: ${evidenceTotal > 0 ? money(evidenceTotal) : "Not detected"}</b><span>${evidenceRemaining == null ? "Enter the amount applied to each package." : `Unallocated from this payment: ${money(evidenceRemaining)}`}</span></div><div class="payment-link-search"><span>⌕</span><input type="search" data-payment-search placeholder="Search customer, tracking number, or phone"></div><div class="payment-link-count"><span data-visible-count>${candidates.length}</span> packages available</div><div class="package-link-list payment-picker">${rows}</div><div class="dialog-actions"><button class="primary" data-confirm-payment-link>Link selected amounts</button><button class="secondary" data-close-payment-link>Cancel</button></div>`);
    modal.querySelector("[data-close-payment-link]").onclick = () => modal.remove();
    modal.querySelector("[data-payment-search]").oninput = (event) => {
        const query = String(event.target.value || "")
            .toLocaleLowerCase()
            .trim();
        let shown = 0;
        modal.querySelectorAll("[data-payment-search-row]").forEach((row) => {
            const match = !query ||
                String(row.textContent || "")
                    .toLocaleLowerCase()
                    .includes(query);
            row.style.display = match ? "grid" : "none";
            if (match)
                shown++;
        });
        modal.querySelector("[data-visible-count]").textContent = String(shown);
    };
    modal.querySelector("[data-confirm-payment-link]").onclick = async (event) => {
        const button = event.currentTarget;
        const selected = [...modal.querySelectorAll("[data-payment-package]:checked")].map((input) => {
            const amountInput = input
                .closest("[data-payment-search-row]")
                .querySelector("[data-allocation-amount]");
            return { package_id: input.value, amount: Number(amountInput.value) };
        });
        if (!selected.length)
            return toast("Select at least one tracking number.", "error");
        if (selected.some((allocation) => !Number.isFinite(allocation.amount) || allocation.amount <= 0))
            return toast("Enter a positive payment amount for every selected package.", "error");
        const allocationTotal = selected.reduce((sum, allocation) => sum + allocation.amount, 0);
        if (evidenceRemaining != null && allocationTotal > evidenceRemaining + 0.01)
            return toast(`Selected allocations total ${money(allocationTotal)}, but only ${money(evidenceRemaining)} remains on this payment.`, "error");
        for (const allocation of selected) {
            const pkg = candidates.find((row) => String(row.id) === String(allocation.package_id));
            const balance = pkg ? paymentBalance(pkg) : null;
            if (balance != null && allocation.amount > balance + 0.01)
                return toast(`The allocation for ${pkg.tracking_number || pkg.id} exceeds its remaining balance of ${money(balance)}.`, "error");
        }
        button.disabled = true;
        button.textContent = "Linking payment…";
        try {
            await adminRequest("/api/public/link-payment", {
                method: "POST",
                body: JSON.stringify({ payment_notification_id: id, allocations: selected }),
            });
            modal.remove();
            state.paymentEvidenceView = "linked";
            toast("Payment amounts linked to the selected tracking numbers.");
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = "Link selected amounts";
            toast(`Payment link failed: ${error.message}`, "error");
        }
    };
};
assignPackageSale = function (id) {
    const pkg = livePackageRows().find((row) => String(row.id) === String(id));
    if (!pkg)
        return toast("Package was not found. Refresh and try again.", "error");
    const eligible = eligibleCommissionStaff();
    const actor = currentEmployee();
    const isRep = String(state.role || "").toLowerCase() === "sales_rep";
    const options = (isRep && actor
        ? eligible.filter((employee) => String(employee.id) === String(actor.id))
        : eligible)
        .map((employee) => `<option value="${esc(employee.id)}" ${String(pkg.commission_employee_id || "") === String(employee.id) ? "selected" : ""}>${esc(employee.full_name || employee.email)} · ${esc(employee.role)}</option>`)
        .join("");
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · SALES ATTRIBUTION</p><h2>Link customer to staff</h2><p><b>${esc(pkg.tracking_number || pkg.id)}</b> · ${esc(pkg.consignee || "Customer")}</p><form data-sales-form><label>Commission owner<select name="commission_employee_id"><option value="">No staff assigned</option>${options}</select></label><p class="muted">The tracking number appears in the selected staff member’s commission view immediately. Payable commission is created under the existing full-payment rule.</p><p class="form-progress" data-sales-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Save staff link</button><button class="secondary" type="button" data-sales-cancel>Cancel</button></div></form>`);
    modal.querySelector("[data-sales-cancel]").onclick = () => modal.remove();
    modal.querySelector("[data-sales-form]").onsubmit = async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector('[type="submit"]');
        const employeeId = new FormData(form).get("commission_employee_id") || null;
        const packagePage = Math.max(0, Number(state.packagePage) || 0);
        button.disabled = true;
        button.textContent = "Saving link…";
        modal.querySelector("[data-sales-progress]").textContent = "Saving the customer-to-staff link…";
        try {
            await adminRequest(`/api/public/packages/${encodeURIComponent(pkg.id)}/operations`, {
                method: "PUT",
                body: JSON.stringify({ commission_employee_id: employeeId }),
            });
            modal.remove();
            toast("Customer linked to staff; the commission view is refreshed.");
            await refreshData();
            state.packagePage = packagePage;
            render();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = "Save staff link";
            toast(`Staff link was not saved: ${error.message}`, "error");
        }
    };
};
commissions = function () {
    const isAdmin = String(state.role || "").toLowerCase() === "admin";
    const staff = eligibleCommissionStaff();
    const ownEmployee = currentEmployee();
    const period = state.commissionPeriod === "year" ? "year" : "month";
    const selectedPeriod = period === "year" ? dexYearSelection(state.commissionYear) : dexMonthSelection(state.commissionMonth);
    const employeeFilter = isAdmin
        ? state.commissionEmployeeId || "all"
        : String(ownEmployee?.id || "self");
    const statusFilter = state.commissionStatus || "all";
    const allEligibleRows = (state.data?.commissions || [])
        .filter((row) => {
        const employee = staff.find((candidate) => rowBelongsToEmployee(row, candidate));
        return (!employee ||
            !["admin", "finance_manager"].includes(String(employee.role || "").toLowerCase()));
    })
        .filter((row) => commissionDateMatches(commissionDateForRow(row), period, selectedPeriod));
    const rows = allEligibleRows.filter((row) => {
        if (!isAdmin && ownEmployee && !rowBelongsToEmployee(row, ownEmployee))
            return false;
        if (isAdmin && employeeFilter !== "all") {
            const employee = staff.find((candidate) => String(candidate.id) === employeeFilter);
            if (!employee || !rowBelongsToEmployee(row, employee))
                return false;
        }
        return statusFilter === "all" || String(row.status || "").toLowerCase() === statusFilter;
    });
    const total = rows.reduce((sum, row) => sum + Number(row.amount ?? row.commission_amount ?? 0), 0);
    const paid = rows
        .filter((row) => String(row.status || "").toLowerCase() === "paid")
        .reduce((sum, row) => sum + Number(row.amount ?? row.commission_amount ?? 0), 0);
    const outstanding = total - paid;
    const overall = allEligibleRows.reduce((sum, row) => sum + Number(row.amount ?? row.commission_amount ?? 0), 0);
    const employeeOptions = staff
        .map((employee) => `<option value="${esc(employee.id)}" ${employeeFilter === String(employee.id) ? "selected" : ""}>${esc(employee.full_name || employee.email || employee.id)}</option>`)
        .join("");
    const employeeName = (id) => staff.find((employee) => employeeKeys(employee).includes(String(id || "").toLowerCase()))
        ?.full_name ||
        id ||
        "Unassigned";
    const assignedPackages = (state.data?.packages || []).filter((pkg) => {
        if (["paid"].includes(packagePaymentStatus(pkg)) || packageIsReleased(pkg))
            return false;
        const owner = staff.find((employee) => packageBelongsToEmployee(pkg, employee));
        if (!owner)
            return false;
        if (!isAdmin && ownEmployee && String(owner.id) !== String(ownEmployee.id))
            return false;
        if (isAdmin && employeeFilter !== "all" && String(owner.id) !== employeeFilter)
            return false;
        return commissionDateMatches(pkg.registered_at || pkg.imported_at || pkg.created_at, period, selectedPeriod);
    });
    const commissionRows = rows
        .map((row) => `<tr><td><b>${esc(row.reference || row.order_id || row.package_id || row.cargo_package_id || "—")}</b></td><td>${esc(employeeName(row.employee_id))}</td><td>${money(row.gross_profit || 0)}</td><td>${Number(row.rate ?? row.percentage ?? 0)}%</td><td>${money(row.amount ?? row.commission_amount ?? 0)}</td><td>${status(row.status || "pending")}</td><td>${isAdmin && row.status === "pending" ? `<button class="row-btn approve" data-commission="${esc(row.id)}">Approve</button>` : isAdmin && row.status === "approved" ? `<button class="row-btn paid" data-paid="${esc(row.id)}">Mark paid</button>` : "—"}</td></tr>`)
        .join("");
    const pendingAttributionRows = assignedPackages
        .map((pkg) => {
        const owner = staff.find((employee) => packageBelongsToEmployee(pkg, employee));
        return `<tr><td><b>${esc(pkg.tracking_number || pkg.id)}</b></td><td>${esc(owner?.full_name || "—")}</td><td>${money(packageValue(pkg))}</td><td>${status(packagePaymentStatus(pkg).replace("_", " "))}</td><td colspan="3">Awaiting full payment before payable commission is recorded</td></tr>`;
    })
        .join("");
    window.__dexCurrentCommissionRows = rows;
    return `<section class="role-banner compact"><div><span>${isAdmin ? "ADMIN ONLY" : "STAFF COMMISSION VIEW"} · COMMISSIONS</span><h2>${isAdmin ? "Commission ledger" : "My commissions"}</h2><p>${isAdmin ? "Filter by staff, period, and status; totals update with the selected filters." : "Your commission history and newly attributed packages appear here. Commission becomes payable after full payment."}</p></div></section><section class="commission-filter-bar">${commissionPeriodControls("commission", period, selectedPeriod)}${isAdmin ? `<label>Staff member<select onchange="state.commissionEmployeeId=this.value;render()"><option value="all" ${employeeFilter === "all" ? "selected" : ""}>All staff</option>${employeeOptions}</select></label>` : ""}<label>Commission status<select onchange="state.commissionStatus=this.value;render()"><option value="all" ${statusFilter === "all" ? "" : "selected"}>All statuses</option><option value="pending" ${statusFilter === "pending" ? "selected" : ""}>Pending</option><option value="approved" ${statusFilter === "approved" ? "selected" : ""}>Approved</option><option value="paid" ${statusFilter === "paid" ? "selected" : ""}>Paid</option></select></label><button class="primary" id="export-commission-pdf">Export current view</button></section><section class="metrics commission-metrics">${metric("Filtered commission", money(total), dexPeriodLabel(period, selectedPeriod), "blue")}${metric("Paid", money(paid), "Selected staff and period", "green")}${metric("Outstanding", money(outstanding), "Pending / approved", "amber")}${isAdmin ? metric("All-staff total", money(overall), "Before staff filter", "red") : ""}</section><section class="panel"><div class="panel-head"><div><h2>${isAdmin && employeeFilter === "all" ? "Commission records by employee" : "Commission records"}</h2><p>${rows.length} record${rows.length === 1 ? "" : "s"} · ${esc(selectedPeriod)}</p></div></div><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Employee</th><th>Gross value</th><th>Rate</th><th>Commission</th><th>Status</th><th>Action</th></tr></thead><tbody>${commissionRows || `<tr><td colspan="7" class="empty">No commission records match this staff member and period.</td></tr>`}</tbody></table></div></section><section class="panel"><div class="panel-head"><div><h2>Attributed packages awaiting full payment</h2><p>Staff links appear immediately here; unpaid/part-paid package sales are not counted as payable commissions yet.</p></div><span class="count">${assignedPackages.length} packages</span></div><div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Staff</th><th>Package value</th><th>Payment status</th><th colspan="3">Commission state</th></tr></thead><tbody>${pendingAttributionRows || `<tr><td colspan="7" class="empty">No attributed packages are waiting for payment.</td></tr>`}</tbody></table></div></section>`;
};
exportMonthlyCommissions = async function () {
    const rows = window.__dexCurrentCommissionRows || [];
    const staff = state.data?.employees || [];
    const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
    const exportPeriod = state.commissionPeriod === "year" ? "year" : "month";
    const label = dexPeriodLabel(exportPeriod, exportPeriod === "year" ? dexYearSelection(state.commissionYear) : dexMonthSelection(state.commissionMonth));
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font:13px Arial,sans-serif;color:#12202b;padding:24px}h1{margin:0 0 4px;color:#154b75}.sub{color:#587083;margin-bottom:20px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:8px;border-bottom:1px solid #d7e0e8}th{background:#eaf2f8;font-weight:700}.total{font-weight:bold;text-align:right;margin-top:16px}</style></head><body><h1>DEX Logistics · Commissions</h1><div class="sub">${state.commissionPeriod === "year" ? "Yearly" : "Monthly"} report · ${escapeHtml(label)} · ${rows.length} commission records</div><table><thead><tr><th>Employee</th><th>Package / reference</th><th>Gross value</th><th>Rate</th><th>Commission</th><th>Status</th></tr></thead><tbody>${rows.map((row) => `<tr><td>${escapeHtml(staff.find((employee) => String(employee.id) === String(row.employee_id))?.full_name || row.employee_id)}</td><td>${escapeHtml(row.reference || row.order_id || row.cargo_package_id || "—")}</td><td>${money(row.gross_profit || 0)}</td><td>${Number(row.rate ?? row.percentage ?? 0)}%</td><td>${money(row.amount ?? row.commission_amount ?? 0)}</td><td>${escapeHtml(row.status || "pending")}</td></tr>`).join("") || `<tr><td colspan="6">No commission records for this selection.</td></tr>`}</tbody></table><div class="total">Total commissions: ${money(rows.reduce((sum, row) => sum + Number(row.amount ?? row.commission_amount ?? 0), 0))}</div></body></html>`;
    try {
        const result = await window.dexAdmin.savePdf({
            html,
            fileName: `DEX-Commissions-${label}.pdf`,
        });
        if (!result?.canceled)
            toast(`Commission report saved: ${result.filePath || label}`);
    }
    catch (error) {
        toast(`Commission export failed: ${error.message}`, "error");
    }
};
staff = function () {
    const rows = state.data?.employees || [];
    return `<section class="toolbar"><p class="muted">Manage company accounts and roles through the secured admin backend.</p><button class="primary" id="add-staff">+ Add team member</button></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Employee</th><th>Code</th><th>Role</th><th>Contact</th><th>Commission</th><th>Access</th><th>Actions</th></tr></thead><tbody>${rows
        .map((employee) => {
        const id = employeeRecordId(employee);
        return `<tr><td><b>${esc(employee.full_name)}</b><br><small>${esc(employee.email)}</small></td><td>${esc(employee.employee_code || id)}</td><td>${status(employee.role)}</td><td>${esc(employee.phone || "—")}</td><td>${employee.commission_percentage ?? 0}%</td><td><button class="toggle ${employee.is_active ? "on" : ""}" data-employee="${esc(id)}" data-active="${employee.is_active}"><i></i>${employee.is_active ? "Active" : "Inactive"}</button></td><td><button class="row-btn" onclick="editEmployee('${esc(employee.email || employee.employee_code || id)}')">Edit information</button> <button class="row-btn danger" data-delete-employee="${esc(id)}">Delete</button></td></tr>`;
    })
        .join("") || `<tr><td colspan="7" class="empty">No staff records.</td></tr>`}</tbody></table></div></section>`;
};
editEmployee = async function (id) {
    const key = String(id || "").trim();
    let employee = (state.data?.employees || []).find((row) => [row.id, row.employee_id, row.user_id, row.employee_code, row.email].some((value) => String(value || "").trim() === key));
    if (!employee) {
        try {
            const response = await adminRequest("/api/public/admin/employees");
            const rows = Array.isArray(response?.employees) ? response.employees : [];
            employee = rows.find((row) => [row.id, row.employee_id, row.user_id, row.employee_code, row.email].some((value) => String(value || "").trim() === key));
            if (employee)
                state.data.employees = rows;
        }
        catch (error) {
            return toast(`Could not reload employee details: ${error.message}`, "error");
        }
    }
    if (!employee)
        return toast(`Employee record ${key || "(missing identifier)"} was not found.`, "error");
    const employeeId = employeeRecordId(employee);
    if (!employeeId)
        return toast("The backend returned an employee without a row identifier.", "error");
    const roles = [
        ["sales_rep", "Sales representative"],
        ["sales_manager", "Sales manager"],
        ["logistics_manager", "Logistics manager"],
        ["finance_manager", "Finance manager"],
        ["admin", "Administrator"],
    ];
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · STAFF PROFILE</p><h2>Edit team member</h2><form data-edit-employee-form><label>Full name<input name="full_name" required value="${esc(employee.full_name || "")}"></label><label>Email<input name="email" type="email" required value="${esc(employee.email || "")}"></label><label>Phone<input name="phone" value="${esc(employee.phone || "")}"></label><label>New password (optional)<input name="password" type="password" minlength="8" autocomplete="new-password" placeholder="Leave blank to keep current password"><small class="muted">Enter a new password only when changing sign-in access.</small></label><label>Company role<select name="role">${roles.map(([value, label]) => `<option value="${value}" ${employee.role === value ? "selected" : ""}>${label}</option>`).join("")}</select></label><p class="form-progress" data-edit-progress aria-live="polite"></p><div class="dialog-actions"><button class="primary" type="submit">Save changes</button><button class="secondary" type="button" data-edit-cancel>Cancel</button></div></form>`);
    modal.querySelector("[data-edit-cancel]").onclick = () => modal.remove();
    modal.querySelector("[data-edit-employee-form]").onsubmit = async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector('[type="submit"]');
        const payload = Object.fromEntries(new FormData(form));
        payload.phone = payload.phone || null;
        payload.password = String(payload.password || "").trim();
        if (!payload.password)
            delete payload.password;
        if (payload.password && payload.password.length < 8)
            return toast("A new password must contain at least 8 characters.", "error");
        button.disabled = true;
        button.textContent = "Saving changes…";
        modal.querySelector("[data-edit-progress]").textContent =
            "Updating the employee record and sign-in profile…";
        try {
            await adminRequest("/api/public/admin/employees", {
                method: "PATCH",
                body: JSON.stringify({ employee_id: employeeId, ...payload }),
            });
            modal.remove();
            toast("Employee information updated.");
            await refreshData();
        }
        catch (error) {
            button.disabled = false;
            button.textContent = "Save changes";
            toast(`Employee details were not saved: ${error.message}`, "error");
        }
    };
};
if (!window.__dexDesktopImprovementsBound) {
    window.__dexDesktopImprovementsBound = true;
    document.addEventListener("click", (event) => {
        const pageButton = event.target.closest("[data-package-page]");
        if (pageButton) {
            state.packagePage = Number(pageButton.dataset.packagePage) || 0;
            render();
            return;
        }
        const scrollButton = event.target.closest("[data-scroll-packages]");
        if (scrollButton) {
            const list = scrollButton
                .closest(".package-list-panel")
                ?.querySelector(".package-table-wrap");
            list?.scrollBy({
                top: scrollButton.dataset.scrollPackages === "up"
                    ? -Math.max(350, list.clientHeight * 0.75)
                    : Math.max(350, list.clientHeight * 0.75),
                behavior: "smooth",
            });
            return;
        }
        const detailsButton = event.target.closest("[data-package-details]");
        if (detailsButton)
            return packageDetails(detailsButton.dataset.packageDetails);
        const salesButton = event.target.closest("[data-assign-sales]");
        if (salesButton)
            return assignPackageSale(salesButton.dataset.assignSales);
        const releaseButton = event.target.closest("[data-release-cargo]");
        if (releaseButton)
            return releaseCargo(releaseButton.dataset.releaseCargo);
    });
}
/* Small final safeguards for role labels and existing package-row actions. */
const packageTableBeforeSafeLocationAction = packageTable;
packageTable = function (rows, title) {
    return packageTableBeforeSafeLocationAction(rows, title).replace(/onclick="editPackageLocation\('([^']*)'\)"/g, 'data-edit-package-location="$1"');
};
const navItemsBeforeCommissionLabelCleanup = navItems;
navItems = function (role) {
    const items = navItemsBeforeCommissionLabelCleanup(role).filter(([id]) => role === "admin" || id !== "commissions");
    return items.map(([id, label, icon]) => id === "my_commissions" ? [id, "My commissions", icon] : [id, label, icon]);
};
openShipment = function (id) {
    const pkg = (state.data?.packages || []).find((row) => String(row.id) === String(id));
    if (!pkg)
        return toast("Package was not found. Refresh and try again.", "error");
    const modal = packageDialog(`<p class="eyebrow">DEX LOGISTICS · PAYMENT STATUS</p><h2>${esc(pkg.tracking_number || pkg.id)}</h2><p>Current status: ${packageState(pkg)}</p><p class="muted">Payment status updates when payment evidence is linked or a finance invoice is created. Cargo release is a separate action available only after full payment.</p><div class="dialog-actions"><button class="secondary" data-close-payment-state>Close</button></div>`);
    modal.querySelector("[data-close-payment-state]").onclick = () => modal.remove();
};
if (!window.__dexDesktopImprovementsBound) {
    window.__dexDesktopImprovementsBound = true;
    document.addEventListener("click", (event) => {
        const locationButton = event.target.closest("[data-edit-package-location]");
        if (locationButton)
            editPackageLocation(locationButton.dataset.editPackageLocation);
    });
}
void departmentPackagesBeforeDesktopImprovements;
if (!window.__dexDesktopLocationActionBound) {
    window.__dexDesktopLocationActionBound = true;
    document.addEventListener("click", (event) => {
        const locationButton = event.target.closest("[data-edit-package-location]");
        if (locationButton)
            editPackageLocation(locationButton.dataset.editPackageLocation);
    });
}
currentEmployee = function () {
    const userId = String(state.session?.user?.id || "");
    // Always resolve from the signed-in session user. Prefer the employee row
    // whose user_id/email matches the session over any cached state.employee,
    // which can be stale (e.g. left over from a previous sign-in in this window)
    // and would otherwise make assigned-package screens such as Overstayed and
    // Reminders show 0 packages for the signed-in sales rep.
    const sessionEmail = String(state.session?.user?.email || state.profile?.email || "").toLowerCase();
    const bySession = (state.data?.employees || []).find((row) => {
        const uid = String(row.user_id || row.userId || row.auth_user_id || "");
        const mail = String(row.email || "").toLowerCase();
        return (userId && uid && uid === userId) || (sessionEmail && mail && mail === sessionEmail);
    });
    if (bySession)
        return bySession;
    const employee = state.employee ||
        (state.data?.employees || []).find((row) => String(row.user_id || "") === userId);
    if (employee)
        return employee;
    return userId
        ? {
            id: userId,
            user_id: userId,
            email: state.session?.user?.email || "",
            full_name: state.profile?.full_name || state.profile?.name || "My account",
            role: state.role,
            is_active: true,
            _synthetic: true,
        }
        : null;
};
eligibleCommissionStaff = function () {
    const rows = (state.data?.employees || []).filter((employee) => employee.is_active !== false &&
        !["admin", "finance_manager"].includes(String(employee.role || "").toLowerCase()));
    const own = currentEmployee();
    if (own &&
        !own._synthetic &&
        !["admin", "finance_manager"].includes(String(own.role || "").toLowerCase()) &&
        !rows.some((employee) => String(employee.id) === String(own.id)))
        rows.push(own);
    return rows;
};
function loadCommissionReport(scope) {
    if (String(state.role || "").toLowerCase() !== "admin")
        return;
    const period = state[`${scope}Period`] === "year" ? "year" : "month";
    const selected = period === "year" ? dexYearSelection(state[`${scope}Year`]) : dexMonthSelection(state[`${scope}Month`]);
    const key = `${scope}:${period}:${selected}`;
    if (state.commissionReportLoaded === key || state.commissionReportRequest === key)
        return;
    state.commissionReportRequest = key;
    const query = period === "year"
        ? `year=${encodeURIComponent(selected)}`
        : `month=${encodeURIComponent(selected)}`;
    adminRequest(`/api/public/admin/commissions-report?${query}`)
        .then((report) => {
        if (state.commissionReportRequest !== key)
            return;
        state.data.commissions = Array.isArray(report?.commissions) ? report.commissions : [];
        state.commissionReportLoaded = key;
        render();
    })
        .catch((error) => {
        if (state.commissionReportRequest === key) {
            state.commissionReportLoaded = key;
            console.warn("Could not load the full commission report", error);
        }
    });
}
// The compact Year -> Month filter above is the single commissionPeriodControls
// definition; applying it re-renders and reloads the commission report.
const renderBeforeCommissionReportLoader = render;
render = function () {
    renderBeforeCommissionReportLoader();
    if (String(state.role || "").toLowerCase() === "admin") {
        loadCommissionReport(state.page === "commissions" ? "commission" : "dashboard");
    }
};
const refreshDataBeforeCommissionReportRefresh = refreshData;
refreshData = async function () {
    state.commissionReportLoaded = null;
    state.commissionReportRequest = null;
    await refreshDataBeforeCommissionReportRefresh();
};
/* Electron offline desktop bridge ------------------------------------------
   The web build continues to use fetch unchanged. The installed Electron shell
   routes authenticated JSON requests through its narrow main-process bridge. */
async function dexDesktopFetch(url, options = {}) {
    if (!window.dexAdmin?.isElectron || !window.dexAdmin?.apiRequest) {
        return fetch(url, options);
    }
    try {
        const headers = Object.fromEntries(new Headers(options.headers || {}).entries());
        const body = typeof options.body === "string" ? options.body : undefined;
        const result = await window.dexAdmin.apiRequest({
            url: String(url),
            method: options.method || "GET",
            headers,
            body,
            userId: state.session?.user?.id || null,
        });
        const responseHeaders = new Headers(result.headers || {});
        if (result.fromCache)
            responseHeaders.set("x-dex-cache", "offline");
        if (result.queued)
            responseHeaders.set("x-dex-queued", "true");
        const statusCode = Number(result.status || 200);
        return new Response(statusCode === 204 || statusCode === 304 ? null : String(result.body || ""), {
            status: statusCode,
            headers: responseHeaders,
        });
    }
    catch (error) {
        return new Response(JSON.stringify({ error: error?.message || "Desktop request failed." }), {
            status: 503,
            headers: { "content-type": "application/json" },
        });
    }
}
request = async function (path, options = {}, retried = false) {
    const url = `${state.connection.url.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
    const headers = {
        apikey: state.connection.key,
        Authorization: `Bearer ${state.session.access_token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
    };
    const response = await dexDesktopFetch(url, { ...options, headers });
    if (response.status === 401 && !retried && state.session?.refresh_token) {
        try {
            const refreshed = await fetch(`${state.connection.url.replace(/\/$/, "")}/auth/v1/token?grant_type=refresh_token`, {
                method: "POST",
                headers: { apikey: state.connection.key, "Content-Type": "application/json" },
                body: JSON.stringify({ refresh_token: state.session.refresh_token }),
            });
            if (refreshed.ok) {
                state.session = await refreshed.json();
                await window.dexAdmin.saveSession(state.session);
                if (window.dexAdmin?.isElectron) {
                    void window.dexAdmin.startRealtime({
                        url: state.connection.url,
                        key: state.connection.key,
                        accessToken: state.session.access_token,
                    });
                }
                return request(path, options, true);
            }
        }
        catch {
            // Preserve the cached/offline path and report the original request below.
        }
    }
    if (!response.ok) {
        const body = await response.text();
        let message = body || `Request failed (${response.status})`;
        try {
            message = JSON.parse(body).error || message;
        }
        catch { }
        throw new Error(message);
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
};
adminRequest = async function (path, options = {}, retried = false) {
    const headers = {
        Authorization: `Bearer ${state.session.access_token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
    };
    const response = await dexDesktopFetch(`${ADMIN_BACKEND}${path}`, { ...options, headers });
    if (response.status === 401 && !retried && state.session?.refresh_token) {
        try {
            const refreshed = await fetch(`${state.connection.url.replace(/\/$/, "")}/auth/v1/token?grant_type=refresh_token`, {
                method: "POST",
                headers: { apikey: state.connection.key, "Content-Type": "application/json" },
                body: JSON.stringify({ refresh_token: state.session.refresh_token }),
            });
            if (refreshed.ok) {
                state.session = await refreshed.json();
                await window.dexAdmin.saveSession(state.session);
                if (window.dexAdmin?.isElectron) {
                    void window.dexAdmin.startRealtime({
                        url: state.connection.url,
                        key: state.connection.key,
                        accessToken: state.session.access_token,
                    });
                }
                return adminRequest(path, options, true);
            }
        }
        catch {
            // Cached GETs and queued eligible writes remain available while offline.
        }
    }
    if (!response.ok) {
        const text = await response.text();
        let message = text || `Admin request failed (${response.status})`;
        try {
            message = JSON.parse(text).error || message;
        }
        catch { }
        throw new Error(message);
    }
    const text = await response.text();
    const result = text ? JSON.parse(text) : null;
    if (response.headers.get("x-dex-queued") === "true") {
        toast("Saved on this device. It will sync when the connection returns.");
    }
    return result;
};
const dexOriginalHydrateIdentity = hydrateIdentity;
hydrateIdentity = async function () {
    await dexOriginalHydrateIdentity();
    if (window.dexAdmin?.isElectron && state.session?.user?.id) {
        void window.dexAdmin.startRealtime({
            url: state.connection.url,
            key: state.connection.key,
            accessToken: state.session.access_token,
        });
    }
};
async function dexRenderSyncStatus() {
    if (!window.dexAdmin?.isElectron || !state.session?.user?.id)
        return;
    const host = document.querySelector(".top-actions");
    if (!host)
        return;
    let button = document.getElementById("dex-sync-indicator");
    if (!button) {
        button = document.createElement("button");
        button.id = "dex-sync-indicator";
        button.type = "button";
        button.className = "secondary";
        button.title = "Offline edits and synchronization status";
        host.prepend(button);
        button.addEventListener("click", async () => {
            const userId = state.session?.user?.id;
            if (!userId)
                return;
            const before = await window.dexAdmin.syncStatus(userId);
            if (!before.online) {
                toast("Offline. Eligible package edits are saved locally until the connection returns.", "error");
                return;
            }
            try {
                const outcome = await window.dexAdmin.syncOutbox(userId, state.session.access_token);
                if (outcome.conflict) {
                    toast(`${outcome.conflict} queued edit(s) need review because the server record changed.`, "error");
                }
                else if (outcome.syncedThisRun) {
                    toast(`${outcome.syncedThisRun} offline edit(s) synced.`);
                    await refreshData();
                }
                await dexRenderSyncStatus();
            }
            catch (error) {
                toast(`Sync did not finish: ${error.message}`, "error");
            }
        });
    }
    try {
        const statusInfo = await window.dexAdmin.syncStatus(state.session.user.id);
        const pending = Number(statusInfo.queued || 0) + Number(statusInfo.syncing || 0);
        const conflicts = Number(statusInfo.conflict || 0);
        button.textContent = !statusInfo.online
            ? `OFFLINE · ${pending} queued`
            : conflicts
                ? `SYNC REVIEW · ${conflicts}`
                : pending
                    ? `SYNC · ${pending} pending`
                    : "SYNCED";
        button.dataset.syncState = conflicts ? "conflict" : statusInfo.online ? "online" : "offline";
        button.disabled = statusInfo.online && pending === 0 && conflicts === 0;
        button.title = conflicts
            ? "Some queued edits conflict with newer server data. Refresh the package and resolve manually."
            : statusInfo.online
                ? "Click to retry eligible queued edits."
                : "Offline: eligible package location and staff assignment edits will sync when connected.";
    }
    catch {
        button.textContent = "SYNC STATUS";
    }
}
const dexPreviousRenderForSync = render;
render = function () {
    dexPreviousRenderForSync();
    void dexRenderSyncStatus();
};
const dexPreviousRefreshForSync = refreshData;
let dexRefreshInProgress = false;
refreshData = async function () {
    if (dexRefreshInProgress)
        return;
    dexRefreshInProgress = true;
    try {
        await dexPreviousRefreshForSync();
        if (window.dexAdmin?.isElectron && state.session?.user?.id) {
            try {
                const result = await window.dexAdmin.syncOutbox(state.session.user.id, state.session.access_token);
                if (Number(result.syncedThisRun || 0) > 0)
                    await dexPreviousRefreshForSync();
            }
            catch (error) {
                console.warn("Offline edit sync is waiting", error);
            }
            await dexRenderSyncStatus();
        }
    }
    finally {
        dexRefreshInProgress = false;
    }
};
if (window.dexAdmin?.isElectron) {
    window.dexAdmin.onRemoteChange?.(() => {
        clearTimeout(window.__dexRemoteRefreshTimer);
        window.__dexRemoteRefreshTimer = setTimeout(() => {
            if (state.session)
                void refreshData();
        }, 1200);
    });
    window.dexAdmin.onNetworkChange?.((online) => {
        if (online && state.session)
            void refreshData();
        else
            void dexRenderSyncStatus();
    });
    window.dexAdmin.onSyncStatus?.(() => void dexRenderSyncStatus());
    window.addEventListener("online", () => { if (state.session)
        void refreshData(); });
    window.addEventListener("offline", () => void dexRenderSyncStatus());
    window.setInterval(() => {
        if (navigator.onLine && state.session && !dexRefreshInProgress)
            void refreshData();
    }, 5 * 60 * 1000);
}
/* Shared auth refresh: serialize token rotation across tabs and refresh the latest stored session. */
let dexAuthRefreshPromise = null;
function dexRefreshAuthSessionAcrossTabs() {
    if (dexAuthRefreshPromise)
        return dexAuthRefreshPromise;
    const performRefresh = async () => {
        const current = state.session || {};
        const userId = current.user?.id;
        const readStored = async () => {
            try {
                return (await dexRefreshBridge()?.getSession?.()) ?? null;
            }
            catch (error) {
                console.debug("Unable to read the shared session cache", error);
                return null;
            }
        };
        const matchesUser = (candidate) => Boolean(candidate?.access_token) && (!userId || candidate.user?.id === userId);
        let latest = await readStored();
        if (matchesUser(latest) && (latest.access_token !== current.access_token || latest.refresh_token !== current.refresh_token)) {
            state.session = latest;
            return true;
        }
        const source = matchesUser(latest) ? latest : current;
        if (!source?.refresh_token || !state.connection?.url || !state.connection?.key)
            return false;
        const base = String(state.connection.url).replace(/\/+$/, "");
        const response = await fetch(`${base}/auth/v1/token?grant_type=refresh_token`, {
            method: "POST",
            headers: { apikey: state.connection.key, "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: source.refresh_token }),
        }).catch(() => null);
        if (!response?.ok) {
            latest = await readStored();
            if (matchesUser(latest) && (latest.access_token !== source.access_token || latest.refresh_token !== source.refresh_token)) {
                state.session = latest;
                return true;
            }
            return false;
        }
        const fresh = (await response.json());
        if (!fresh?.access_token || !fresh?.refresh_token || (userId && fresh.user?.id && fresh.user.id !== userId))
            return false;
        state.session = fresh;
        const bridge = dexRefreshBridge();
        try {
            await bridge?.saveSession?.(fresh);
        }
        catch (error) {
            console.warn("Could not persist refreshed DEX session", error);
        }
        if (bridge?.isElectron && bridge.startRealtime && fresh.access_token) {
            void bridge.startRealtime({ url: state.connection.url, key: state.connection.key, accessToken: fresh.access_token });
        }
        return true;
    };
    const lockManager = navigator.locks;
    const work = () => lockManager?.request
        ? lockManager.request("dex-console-auth-refresh", performRefresh)
        : performRefresh();
    dexAuthRefreshPromise = Promise.resolve().then(work).then(Boolean).catch((error) => {
        console.warn("DEX session refresh failed", error?.message || error);
        return false;
    }).finally(() => { dexAuthRefreshPromise = null; });
    return dexAuthRefreshPromise;
}
request = async function (path, options = {}, retried = false) {
    const base = String(state.connection.url || "").replace(/\/+$/, "");
    const url = `${base}/${String(path).replace(/^\/+/, "")}`;
    const headers = new Headers(options.headers || {});
    headers.set("apikey", state.connection.key);
    headers.set("Authorization", `Bearer ${state.session?.access_token || ""}`);
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    if (options.body && !isFormData && !headers.has("Content-Type"))
        headers.set("Content-Type", "application/json");
    const transport = window.dexDesktopFetch ?? fetch;
    const response = await transport(url, { ...options, headers });
    if (response.status === 401 && !retried && await dexRefreshAuthSessionAcrossTabs())
        return request(path, options, true);
    if (!response.ok) {
        const text = await response.text();
        let message = text || `Request failed (${response.status})`;
        try {
            const body = JSON.parse(text);
            message = body.error || body.message || message;
        }
        catch (error) {
            message = text || (error instanceof Error ? error.message : message);
        }
        const error = new Error(readableError(message));
        error.status = response.status;
        throw error;
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
};
adminRequest = async function (path, options = {}, retried = false) {
    const base = String(ADMIN_BACKEND || "").replace(/\/+$/, "");
    const route = String(path).startsWith("/") ? String(path) : `/${path}`;
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${state.session?.access_token || ""}`);
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    if (options.body && !isFormData && !headers.has("Content-Type"))
        headers.set("Content-Type", "application/json");
    const transport = window.dexDesktopFetch ?? fetch;
    const response = await transport(`${base}${route}`, { ...options, headers });
    if (response.status === 401 && !retried && await dexRefreshAuthSessionAcrossTabs())
        return adminRequest(path, options, true);
    if (!response.ok) {
        const text = await response.text();
        let message = text || `Admin request failed (${response.status})`;
        try {
            const body = JSON.parse(text);
            message = body.error || body.message || message;
        }
        catch (error) {
            message = text || (error instanceof Error ? error.message : message);
        }
        const error = new Error(readableError(message));
        error.status = response.status;
        throw error;
    }
    const text = await response.text();
    const result = text ? JSON.parse(text) : null;
    if (response.headers.get("x-dex-queued") === "true")
        toast("Saved on this device. It will sync when the connection returns.");
    return result;
};
previewManifest = async function (form, commit = false, retried = false) {
    if (!state.session?.access_token)
        throw new Error("Please sign in again before importing a manifest.");
    const file = form.querySelector('input[type="file"]')?.files?.[0];
    if (!file)
        throw new Error("Choose an Excel .xlsx manifest.");
    if (!file.name.toLowerCase().endsWith(".xlsx"))
        throw new Error("Upload an Excel .xlsx manifest.");
    if (file.size > 10 * 1024 * 1024)
        throw new Error("Manifest must be 10 MB or smaller.");
    const data = new FormData(form);
    data.set("commit", String(commit));
    let response;
    try {
        response = await fetch(`${String(ADMIN_BACKEND).replace(/\/+$/, "")}/api/public/import-manifest`, {
            method: "POST",
            headers: { Authorization: `Bearer ${state.session.access_token}` },
            body: data,
            signal: commit ? undefined : AbortSignal.timeout(75_000),
        });
    }
    catch (error) {
        if (!commit && error instanceof Error && error.name === "TimeoutError") {
            throw new Error("Manifest preview timed out. Try a smaller workbook or retry later.");
        }
        throw error;
    }
    if (response.status === 401 && !retried && await dexRefreshAuthSessionAcrossTabs())
        return previewManifest(form, commit, true);
    const text = await response.text();
    let result = {};
    try {
        result = (text ? JSON.parse(text) : {});
    }
    catch (error) {
        result = { error: "The manifest service returned an unreadable response." };
    }
    if (!response.ok)
        throw new Error(readableError(result.error || `Manifest import failed (${response.status}).`));
    return result;
};
const dexStaffDashboardBeforeAdminSnapshot = dashboardCommissionOverview;
const dexNavItemsBeforeAdminOnly = navItems;
navItems = function (role) {
    const items = dexNavItemsBeforeAdminOnly(role);
    return String(role || "").toLowerCase() === "admin" ? items : items.filter(([id]) => id !== "manifests");
};
function dexAdminOperationsOverview() {
    const packages = state.data?.packages || [];
    const summary = state.data?.revenue || {};
    const packageSummary = summary.packages || {};
    const revenueSummary = summary.revenue || {};
    const now = new Date();
    // Compact Year -> Month filter (funnel icon): defaults to the current month,
    // persisted on state so re-renders keep the chosen period. Revenue collected,
    // paid/cleared and unpaid totals below all reflect the selected period.
    const period = state.dashboardPeriod === "year" ? "year" : "month";
    const selected = period === "year" ? dexYearSelection(state.dashboardYear) : dexMonthSelection(state.dashboardMonth);
    const monthKey = selected;
    const periodLabel = dexPeriodLabel(period, selected);
    const amount = (pkg) => typeof packageValue === "function" ? Number(packageValue(pkg) || 0) : Number(pkg?.cost ?? pkg?.total_price_kes ?? 0);
    const paid = (pkg) => typeof packagePaymentStatus === "function"
        ? packagePaymentStatus(pkg) === "paid" || (typeof packageIsReleased === "function" && packageIsReleased(pkg))
        : ["paid", "cleared", "collected", "released"].includes(String(pkg?.payment_status || pkg?.status || "").toLowerCase());
    // A package whose linked payment allocations cover its full value counts as
    // paid even if its stored status has not caught up yet.
    const fullyLinkedPaid = (pkg) => {
        if (paid(pkg))
            return true;
        if (typeof paymentBalance !== "function")
            return false;
        const cost = amount(pkg);
        if (!(cost > 0))
            return false;
        const balance = paymentBalance(pkg);
        return balance !== null && balance <= 0;
    };
    const inPeriod = (value) => dexDateInPeriod(value, period, selected);
    const isCurrentPeriod = period === "year" ? String(selected) === String(now.getFullYear()) : monthKey === dexCurrentMonthKey();
    // Server summary figures are for the current month/all-time; only use the
    // registered_this_month shortcut when the selected period IS the current month.
    const registeredThisMonth = Number((period === "month" && isCurrentPeriod ? packageSummary.registered_this_month : undefined) ?? packages.filter((pkg) => inPeriod(pkg.registered_at || pkg.imported_at || pkg.created_at)).length);
    const paidPackages = packages.filter(fullyLinkedPaid);
    const monthPaidPackages = paidPackages.filter((pkg) => inPeriod(pkg.paid_at || pkg.cleared_at || pkg.collected_at || pkg.registered_at || pkg.created_at));
    const periodPackages = packages.filter((pkg) => inPeriod(pkg.registered_at || pkg.imported_at || pkg.created_at));
    const periodPaidPackages = periodPackages.filter(fullyLinkedPaid);
    const thisMonthPaidCount = periodPaidPackages.length;
    const paidCount = thisMonthPaidCount;
    const pendingPackages = periodPackages.filter((pkg) => !fullyLinkedPaid(pkg));
    const pendingCount = pendingPackages.length;
    // Money collected in the selected period: value of the packages paid /
    // cleared / released in that period (linked payments included). The server
    // this-month shortcut is only used for the current month, as before.
    const monthRevenue = Number((period === "month" && isCurrentPeriod ? revenueSummary.this_month : undefined) ?? monthPaidPackages.reduce((sum, pkg) => sum + amount(pkg), 0));
    const totalRevenue = monthRevenue;
    const pendingValue = pendingPackages.reduce((sum, pkg) => {
        const balance = typeof paymentBalance === "function" ? paymentBalance(pkg) : null;
        return sum + Math.max(0, Number(balance ?? amount(pkg)));
    }, 0);
    const max = Math.max(1, registeredThisMonth, pendingCount, paidCount);
    const flow = [[`${periodLabel} registered`, registeredThisMonth], ["still unpaid / part paid", pendingCount], ["paid / cleared / released", paidCount]];
    const latest = [...periodPackages].sort((a, b) => new Date(b.registered_at || b.imported_at || b.created_at || 0).valueOf() - new Date(a.registered_at || a.imported_at || a.created_at || 0).valueOf()).slice(0, 6);
    const latestView = dexPaginatedPackagesTableSnapshot(latest, "Latest packages").replace(/onclick="editPackageLocation\('([^']*)'\)"/g, 'data-edit-package-location="$1"');
    return `<section class="role-banner compact"><div><span>DEX ADMIN · ${esc(periodLabel.toUpperCase())}</span><h2>Operations snapshot</h2><p>Live package, payment and revenue figures from the shared backend. Paid/cleared packages count as released for these metrics; physical handover stays a separate action on each package.</p></div></section><section class="commission-filter-bar">${commissionPeriodControls("dashboard", period, selected)}</section><section class="metrics">${metric(`${periodLabel} packages`, registeredThisMonth, `Registered in ${periodLabel}`, "blue")}${metric(`${periodLabel} cleared`, thisMonthPaidCount, `${money(monthRevenue)} recognised revenue`, "green")}${metric(`Unpaid packages · ${periodLabel}`, pendingCount, `${money(pendingValue)} outstanding`, "red")}${metric(`Revenue collected · ${periodLabel}`, money(totalRevenue), `${paidCount} paid / cleared packages`, "amber")}</section><section class="grid two"><article class="panel"><div class="panel-head"><div><h2>Package flow</h2><p>Current package status from the backend.</p></div></div><div class="flow">${flow.map(([label, count]) => `<div><b>${count}</b><span>${label}</span><i style="width:${Math.max(8, Number(count) / max * 100)}%"></i></div>`).join("")}</div></article><article class="panel treasury"><div class="panel-head"><div><h2>Money flow</h2><p>Paid package value is revenue; remaining balances are pending.</p></div></div><div class="treasury-grid"><div><small>${periodLabel} revenue</small><b>${money(monthRevenue)}</b></div><div><small>Revenue collected · ${periodLabel}</small><b>${money(totalRevenue)}</b></div><div><small>Unpaid packages · ${periodLabel}</small><b>${pendingCount} (${money(pendingValue)})</b></div><div><small>Paid / cleared · ${periodLabel}</small><b>${paidCount}</b></div></div></article></section>${latestView}`;
}
dashboardCommissionOverview = function () {
    if (String(state.role || "").toLowerCase() === "admin")
        return dexAdminOperationsOverview();
    return dexStaffDashboardBeforeAdminSnapshot();
};
function dexRefreshBridge() {
    return window.dexAdmin;
}
/* ==========================================================================
   UX layer ported from DEXConsoledemo.html sample (UI only).
   Rearranges existing screens/DOM; does not change data fetching,
   Supabase queries, or business logic in the functions above.
   Staff-permission switches use the `staff_permissions` table
   (see supabase/migrations/*_staff_permissions.sql); until that
   migration is applied, permission reads fall back to no restrictions.
   ========================================================================== */
/* ---------- UX layer: hideable sidebar, grouped menu, payment pop-up, tidier rows ---------- */
(() => {
    let payOpen = false, query = '';
    const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text)
        n.textContent = text; return n; };
    const store = v => { try {
        if (v === undefined)
            return localStorage.getItem('dexNavHidden') === '1';
        localStorage.setItem('dexNavHidden', v ? '1' : '0');
    }
    catch {
        return false;
    } };
    const root = document.documentElement;
    const arrow = () => {
        const b = document.querySelector('.nav-toggle');
        if (!b)
            return;
        const hidden = root.classList.contains('nav-hidden'), text = hidden ? '›' : '‹';
        if (b.textContent !== text)
            b.textContent = text;
        b.title = (hidden ? 'Show' : 'Hide') + ' menu (Ctrl+B)';
        b.setAttribute('aria-label', b.title);
    };
    const toggleNav = () => { store(root.classList.toggle('nav-hidden')); arrow(); };
    root.classList.toggle('nav-hidden', !!store());
    const setPay = open => { payOpen = open; document.querySelector('.pay-modal')?.classList.toggle('open', open); if (open)
        document.querySelector('#evidence-type')?.focus(); };
    const pages = { pay: 0, fix: 0, manifest: 0, remind: 0 };
    let fixQuery = '', fixView = 'all';
    // Show only as many records as fit the window, with Previous/Next for the rest.
    function paginate(key, items, host, match, rowHeight) {
        if (!host || !items.length)
            return;
        let bar = host.querySelector(':scope > .pager');
        if (!bar) {
            bar = el('div', 'pager');
            const prev = el('button', 'row-btn', '‹ Previous'), info = el('span', ''), next = el('button', 'row-btn', 'Next ›');
            prev.type = next.type = 'button';
            bar.append(info, prev, next);
            host.append(bar);
        }
        const [info, prev, next] = bar.children, found = items.filter(match);
        const top = items[0].parentElement.getBoundingClientRect().top + (document.querySelector('.app-shell>main')?.scrollTop || 0);
        const size = Math.max(3, Math.floor((innerHeight - top - 90) / rowHeight)), last = Math.max(0, Math.ceil(found.length / size) - 1);
        pages[key] = Math.min(pages[key], last);
        const shown = new Set(found.slice(pages[key] * size, (pages[key] + 1) * size));
        items.forEach(i => { i.hidden = !shown.has(i); });
        const text = found.length ? `${pages[key] * size + 1}–${pages[key] * size + shown.size} of ${found.length}` : 'No matching records';
        if (info.textContent !== text)
            info.textContent = text;
        prev.disabled = pages[key] === 0;
        next.disabled = pages[key] === last;
        prev.onclick = () => { pages[key]--; enhance(); };
        next.onclick = () => { pages[key]++; enhance(); };
    }
    const has = (node, q) => node.textContent.toLowerCase().includes(q);
    function layoutManifest() {
        const form = document.querySelector('#manifest-form');
        const preview = document.querySelector('#manifest-preview');
        if (preview) {
            const table = preview.querySelector('table');
            if (table)
                paginate('manifest', [...table.querySelectorAll('tbody tr')], table.closest('article'), () => true, 50);
        }
        if (!form || form.dataset.styled)
            return;
        form.dataset.styled = '1';
        const grid = form.closest('section'), side = grid.querySelector('article:not(.compose)');
        grid.className = 'manifest';
        const counts = [...side.querySelectorAll('.flow b')].map(n => n.textContent), help = side.querySelector('p.muted')?.textContent;
        side.remove();
        const select = form.querySelector('select'), input = form.querySelector('input[type=file]');
        select.closest('label').hidden = true;
        const types = el('div', 'cargo-types');
        [['general', '✈', 'General cargo', 'By air'], ['special', '★', 'Special cargo', 'By air'], ['sea', '⚓', 'Sea cargo', 'By sea']].forEach(([value, icon, name, how], i) => {
            const b = el('button', select.value === value ? 'active' : '');
            b.type = 'button';
            b.append(el('i', '', icon), el('b', '', name), el('small', '', `${how} · ${counts[i] ?? 0} packages`));
            b.onclick = () => { select.value = value; [...types.children].forEach(c => c.classList.toggle('active', c === b)); };
            types.append(b);
        });
        const drop = input.closest('label');
        drop.className = 'drop-zone';
        drop.textContent = '';
        const title = el('b', '', 'Drop your Excel file here'), hint = el('span', '', 'or click to browse · .xlsx only');
        drop.append(el('i', '', '⇧'), title, hint, input);
        const show = () => { const f = input.files[0]; title.textContent = f ? f.name : 'Drop your Excel file here'; drop.classList.toggle('filled', !!f); };
        input.onchange = show;
        drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
        drop.ondragleave = () => drop.classList.remove('over');
        drop.ondrop = e => {
            e.preventDefault();
            drop.classList.remove('over');
            const f = e.dataTransfer.files[0];
            if (!f || !/\.xlsx$/i.test(f.name)) {
                title.textContent = 'Please choose an .xlsx file';
                return;
            }
            input.files = e.dataTransfer.files;
            show();
        };
        form.prepend(el('h3', '', '1. Choose the cargo type'), types, el('h3', '', '2. Add your manifest'));
        form.querySelector('button.primary').textContent = 'Preview packages';
        form.append(el('p', 'manifest-note', 'Nothing is saved until you confirm on the next step.'));
        const panel = form.closest('article');
        panel.querySelector('.panel-head')?.remove();
        if (help) {
            const d = el('details', 'manifest-help');
            d.append(el('summary', '', 'What should my file contain?'), el('p', '', help));
            panel.append(d);
        }
    }
    function layoutTeam() {
        const form = document.querySelector('#broadcast-form');
        if (form && !form.dataset.styled) {
            form.dataset.styled = '1';
            const select = form.querySelector('select[name="target"]'), text = form.querySelector('textarea');
            if (select && text) {
                const chips = el('div', 'audience');
                [...select.options].forEach(o => {
                    const b = el('button', o.value === select.value ? 'active' : '', o.textContent);
                    b.type = 'button';
                    b.onclick = () => { select.value = o.value; [...chips.children].forEach(c => c.classList.toggle('active', c === b)); };
                    chips.append(b);
                });
                select.closest('label').hidden = true;
                form.prepend(chips);
                const count = el('small', 'char-count', `0 / ${text.maxLength}`);
                text.addEventListener('input', () => { count.textContent = `${text.value.length} / ${text.maxLength}`; });
                text.closest('label').after(count);
                form.addEventListener('reset', () => { count.textContent = `0 / ${text.maxLength}`; [...chips.children].forEach((c, i) => c.classList.toggle('active', i === 0)); });
            }
        }
        const add = document.querySelector('.page-staff #add-staff');
        if (add && !document.querySelector('.staff-search')) {
            const search = el('input', 'staff-search');
            search.type = 'search';
            search.placeholder = 'Search name, code or role';
            search.oninput = () => { const q = search.value.trim().toLowerCase(); document.querySelectorAll('.page-staff tbody tr').forEach(r => { r.hidden = !has(r, q); }); };
            add.before(search);
        }
    }
    // Overview dashboard. Headline figures come from the app's own metric tiles.
    function layoutOverview() {
        const content = document.querySelector('.app-shell.page-overview .content');
        if (!content || content.querySelector('.ov'))
            return;
        const tiles = [...content.querySelectorAll('.metric')];
        const tile = re => tiles.find(m => re.test(m.querySelector('span')?.textContent || ''));
        const value = re => tile(re)?.querySelector('strong')?.textContent || '—';
        if (!tile(/revenue/i))
            return;
        const all = state.data.packages || [];
        // Roadmap: month/year selection + paid/cleared count as released.
        // The underlying dexAdminOperationsOverview() renders the tiles with the
        // selected period; this layout must honour the same state instead of
        // always implying "this month". Paid/cleared/released are counted from
        // live rows (payment_status/status/dates), not tile text alone.
        const period = state.dashboardPeriod === 'year' ? 'year' : 'month';
        const selected = period === 'year' ? dexYearSelection(state.dashboardYear) : dexMonthSelection(state.dashboardMonth);
        const periodLabel = dexPeriodLabel(period, selected);
        const inPeriod = (v) => dexDateInPeriod(v, period, selected);
        const isPaidCleared = x => {
            if (packagePaymentStatus(x) === 'paid' || packageIsReleased(x) || /^(paid|cleared|collected|released)$/i.test(x.status || '') || Boolean(x.cleared_at))
                return true;
            // Linked payment allocations covering the full package value = paid.
            const cost = Number(packageValue(x) || 0);
            if (!(cost > 0))
                return false;
            const balance = typeof paymentBalance === 'function' ? paymentBalance(x) : null;
            return balance !== null && balance <= 0;
        };
        const periodRows = all.filter(x => inPeriod(x.registered_at || x.imported_at || x.created_at) || inPeriod(x.paid_at || x.cleared_at || x.collected_at));
        const periodCollected = periodRows.filter(x => isPaidCleared(x) && inPeriod(x.paid_at || x.cleared_at || x.collected_at || x.registered_at || x.imported_at || x.created_at)).reduce((sum, x) => sum + Number(packageValue(x) || 0), 0);
        const cleared = periodRows.filter(isPaidCleared).length;
        const unpaid = periodRows.filter(x => !isPaidCleared(x)).length;
        const total = periodRows.length;
        const due = (tile(/pending|unpaid/i)?.querySelector('small')?.textContent || '').replace(/ outstanding.*$/, '');
        const share = cleared + unpaid ? Math.round(cleared / (cleared + unpaid) * 100) : 0;
        const regDate = x => new Date(x.registered_at || x.created_at || x.imported_at);
        let days, counts, dayLabel;
        if (period === 'year') {
            const y = Number(selected);
            days = Array.from({ length: 12 }, (_, i) => new Date(y, i, 1));
            counts = days.map(d => all.filter(x => { const t = regDate(x); return !Number.isNaN(t.valueOf()) && t.getFullYear() === y && t.getMonth() === d.getMonth(); }).length);
            dayLabel = d => d.toLocaleDateString('en-KE', { month: 'short' });
        }
        else {
            const [y, m] = selected.split('-').map(Number);
            const lastDay = new Date(y, m, 0).getDate();
            days = Array.from({ length: lastDay }, (_, i) => new Date(y, m - 1, i + 1));
            counts = days.map(d => all.filter(x => { const t = regDate(x); return !Number.isNaN(t.valueOf()) && t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d.getDate(); }).length);
            dayLabel = d => String(d.getDate());
        }
        const max = Math.max(1, ...counts);
        const bars = days.map((d, i) => `<div title="${counts[i]} on ${d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}"><b>${counts[i] || ''}</b><i style="height:${counts[i] ? Math.max(8, counts[i] / max * 100) : 3}%"></i><small>${dayLabel(d)}</small></div>`).join('');
        const latest = [...periodRows].sort((a, b) => new Date(b.registered_at || b.imported_at || b.created_at || 0).valueOf() - new Date(a.registered_at || a.imported_at || a.created_at || 0).valueOf()).slice(0, 4).map(x => {
            const name = String(x.consignee || x.consignee_name || 'Customer'), st = String(x.status || 'registered').toLowerCase();
            return `<li><em>${esc(name.slice(0, 1).toUpperCase())}</em><div><b>${esc(name)}</b><small>${esc(x.tracking_number || x.id)}</small></div><span class="badge ${esc(st.replace(/_/g, '-'))}">${esc(st.replace(/_/g, ' '))}</span></li>`;
        }).join('') || '<li>No packages in this period</li>';
        const view = document.createElement('div');
        view.className = 'ov';
        view.innerHTML = `
          <article class="ov-card ov-hero"><small>Revenue collected · ${esc(periodLabel)}</small><strong>${esc(money(periodCollected))}</strong><span class="ov-hero-note">${cleared} paid / cleared package${cleared === 1 ? '' : 's'} · ${esc(periodLabel)}</span>
            <div class="ov-actions"><button data-to="payments" data-pay>+ Add payment</button><button data-to="manifests">Import manifest</button></div></article>
          <article class="ov-card ov-ring"><svg viewBox="0 0 36 36" role="img" aria-label="${share}% cleared"><circle cx="18" cy="18" r="15.9"/><circle class="v" cx="18" cy="18" r="15.9" stroke-dasharray="${share} 100" transform="rotate(-90 18 18)"/><text x="18" y="20.5">${share}%</text></svg>
            <dl><dt>Cleared / paid (${esc(periodLabel)})</dt><dd>${cleared}</dd><dt class="due">Unpaid packages · ${esc(periodLabel)}</dt><dd>${unpaid}</dd></dl></article>
          <button class="ov-card ov-due" data-to="shipments"><small>Money to collect</small><strong>${esc(due || '—')}</strong><span>Follow up →</span></button>
          <article class="ov-card ov-chart"><header><h2>New packages</h2><small>${total} in ${esc(periodLabel)}</small></header><div class="ov-bars">${bars}</div></article>
          <article class="ov-card ov-latest"><header><h2>Latest</h2><button class="text-btn" data-to="shipments">View all →</button></header><ul>${latest}</ul></article>`;
        view.querySelectorAll('[data-to]').forEach(b => { b.onclick = () => { if (b.hasAttribute('data-pay'))
            payOpen = true; state.page = b.dataset.to; render(); }; });
        // Compact Year -> Month filter for the admin breakdown (same state keys
        // the commission controls use). Applying it re-renders the underlying
        // operations overview, then this layout rebuilds with the new period.
        const controls = el('div', 'ov-period-controls');
        controls.innerHTML = commissionPeriodControls('dashboard', period, selected);
        view.prepend(controls);
        content.replaceChildren(view);
    }
    // Explicit access (ported from DEXConsoledemo): an admin assigns exactly
    // which screens and functions each person gets. Stored in staff_permissions
    // as { screens, actions, pages }: screens/actions are the ALLOW list and
    // pages keeps the legacy denial list for older builds. No row (mine = null)
    // means the role's defaults. Legacy denial-only rows are converted on read.
    const screens = [['overview', 'Overview', '◫'], ['packages', 'Packages', '▣'], ['manifests', 'Import manifest', '⇧'], ['overstayed', 'Overstayed', '◔'], ['reminders', 'Client reminders', '◌'], ['payments', 'Payments', '◉'], ['payment_control', 'Payment corrections', '◉'], ['release_queue', 'Release queue', '✓'], ['team_performance', 'Team performance', '◆'], ['my_commissions', 'My commissions', '◈'], ['announcements', 'Announcements', '○'], ['finance_invoices', 'Invoices & billing', '▣'], ['finance_receivables', 'Receivables', '◈'], ['finance_expenses', 'Expenses', '◌'], ['finance_payables', 'Payables', '◌'], ['finance_profitability', 'Package profitability', '◫'], ['finance_tax', 'KRA & tax', '✓'], ['finance_reports', 'Finance reports', '◷'], ['staff', 'Staff & access', '♙'], ['commissions', 'Commissions', '◈'], ['audit', 'Audit log', '◷']];
    const actions = [['link_payment', 'Link payments to packages'], ['link_staff', 'Link staff to packages'], ['add_payment', 'Upload payment evidence'], ['delete_payment', 'Delete payment evidence'], ['correct_payment', 'Correct or unlink payments'], ['release', 'Release packages'], ['location', 'Edit package location'], ['reminder', 'Send client reminders'], ['import', 'Register imported packages'], ['announce', 'Send announcements']];
    const roleActions = { sales_rep: ['link_staff', 'reminder', 'announce'], sales_manager: ['link_staff', 'location', 'reminder', 'announce'], logistics_manager: ['link_payment', 'add_payment', 'delete_payment', 'release', 'location', 'reminder', 'announce'] };
    let mine = null, loadedFor = null; // null = nothing assigned yet, keep the role's defaults
    const cleanAllow = p => Array.isArray(p?.screens) ? { screens: p.screens, actions: Array.isArray(p.actions) ? p.actions : [] } : null;
    const roleNav = navItems, roleView = roleContent, roleTitle = pageTitle;
    const unify = id => /^(my|sales|warehouse)_packages$/.test(id) ? 'packages' : id;
    function defaultScreens(role) {
        const ids = roleNav(role).map(i => unify(i[0]));
        if (!ids.includes('overstayed')) {
            const at = ids.indexOf('packages');
            ids.splice(at >= 0 ? at + 1 : ids.length, 0, 'overstayed');
        }
        return [...new Set(ids)];
    }
    const assigned = (role, ids) => {
        const byId = new Map(screens.map(s => [s[0], s]));
        const ordered = roleNav(role).map(i => unify(i[0])).filter((v, idx, arr) => ids.includes(v) && arr.indexOf(v) === idx);
        if (ids.includes('overstayed') && !ordered.includes('overstayed')) {
            const at = ordered.indexOf('packages');
            ordered.splice(at >= 0 ? at + 1 : ordered.length, 0, 'overstayed');
        }
        return ordered.map(id => byId.get(id)).filter(Boolean).map(x => x.slice());
    };
    navItems = function (role) {
        if (role === 'admin') {
            const items = roleNav(role).map(([id, label, icon]) => [id, id === 'shipments' ? 'Packages' : label, icon]);
            if (!items.some(i => i[0] === 'overstayed'))
                items.splice(items.findIndex(i => i[0] === 'shipments') + 1, 0, ['overstayed', 'Overstayed', '◔']);
            return items;
        }
        const list = assigned(role, mine ? mine.screens : defaultScreens(role));
        return list.length ? list : roleNav(role).map(([id, label, icon]) => [id, label, icon]);
    };
    pageTitle = function () { const found = screens.find(x => x[0] === state.page); return found && state.page !== 'overview' ? found[1] : roleTitle(); };
    roleContent = function () {
        if (state.role !== 'admin' && mine && !navItems(state.role).some(i => i[0] === state.page))
            state.page = navItems(state.role)[0]?.[0] || 'overview';
        const rows = state.data.packages || [];
        if (state.page === 'overstayed')
            return followUp('overstayed');
        if (state.page === 'reminders' && state.role !== 'sales_rep')
            return followUp('reminders');
        if (state.role === 'admin' || state.page === 'overview')
            return roleView();
        if (state.page === 'packages' || state.page === 'release_queue') {
            const list = state.page === 'packages' ? (state.role === 'sales_rep' ? myPackages() : rows) : rows.filter(x => packagePaymentStatus(x) === 'paid' && !packageIsReleased(x));
            const role = state.role;
            if (mine)
                state.role = 'admin'; // draw every button, then hide what was not assigned
            try {
                return departmentPackages(state.page === 'packages' ? 'Packages' : 'Ready to release', list);
            }
            finally {
                state.role = role;
            }
        }
        const view = { manifests: () => manifestView(), payments: () => payments(), payment_control: () => paymentControlView(), team_performance: () => performanceView(), my_commissions: () => commissions(), announcements: () => broadcasts() }[state.page];
        return view ? view() : roleView();
    };
    // Overstayed packages and client reminders share one layout.
    // Roadmap: paid/cleared packages count as released for dashboard metrics
    // and are excluded from Overstayed. This does NOT change physical handover:
    // packageIsReleased/releaseCargo and the Release buttons are untouched, so a
    // paid-but-not-collected package can still be released from Packages.
    const countsAsReleased = x => packagePaymentStatus(x) === 'paid' || packageIsReleased(x) || /^(paid|cleared|collected|released)$/i.test(x.status || '') || Boolean(x.cleared_at);
    const gone = countsAsReleased;
    // Days waiting must be measured from when the package was registered/imported
    // in the live cargo_packages data — NOT from cleared_at. Using cleared_at made
    // a package that arrived weeks ago look newly arrived (often 0 days), which
    // is why this screen looked like it was showing dummy/demo values.
    const waitingSince = x => x.registered_at || x.imported_at || x.arrived_at || x.created_at || x.cleared_at || null;
    const daysHere = x => { const t = new Date(waitingSince(x) || '').getTime(); return t ? Math.max(0, Math.floor((Date.now() - t) / 864e5)) : 0; };
    const followDate = x => { const v = waitingSince(x); return v ? new Date(v).toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No date'; };
    const followOwner = x => {
        const staff = (state.data?.employees || []);
        const owner = staff.find(e => String(e.id) === String(x.commission_employee_id || ''));
        if (owner)
            return owner.full_name || owner.name || owner.email || '';
        return String(x.sales_rep || x.assigned_to || x.registered_by || '').trim();
    };
    const saved = (k, fallback) => { try {
        return JSON.parse(localStorage.getItem(k)) ?? fallback;
    }
    catch {
        return fallback;
    } };
    const keep = (k, v) => { try {
        localStorage.setItem(k, JSON.stringify(v));
    }
    catch { } };
    let limit = saved('dexStayDays', 14), filter = 'all', find = '';
    function followUp(kind) {
        const over = kind === 'overstayed', sent = saved('dexReminded', {});
        // Live rows only (state.data.packages is loaded from cargo_packages).
        // Sales reps see their own assigned packages, matching the Packages page;
        // everyone else sees all waiting packages. No sample/demo rows are ever added.
        const allRows = state.data.packages || [];
        const mineOnly = state.role === 'sales_rep';
        const scoped = mineOnly ? allRows.filter(x => packageBelongsToEmployee(x, currentEmployee()) || myPackages().some(m => String(m.id) === String(x.id))) : allRows;
        const waiting = scoped.filter(x => !gone(x));
        const rows = waiting.filter(x => over ? daysHere(x) >= limit : filter === 'all' || (packagePaymentStatus(x) === 'paid') === (filter === 'paid')).sort((a, b) => daysHere(b) - daysHere(a));
        const tabs = (over ? [[7, '7+ days'], [14, '14+ days'], [30, '30+ days']] : [['all', 'All waiting'], ['paid', 'Paid'], ['unpaid', 'Not fully paid']])
            .map(([v, label]) => `<button type="button" data-follow-tab="${v}" class="${(over ? limit : filter) === v ? 'active' : ''}">${label}</button>`).join('');
        const list = rows.map(x => {
            const name = String(x.consignee || x.consignee_name || 'Unassigned customer'), pay = packagePaymentStatus(x), days = daysHere(x), last = sent[x.id];
            const phone = x.phone || x.consignee_phone || '';
            const location = x.location || x.warehouse_location || '—';
            const category = String(x.cargo_category || 'general');
            const owner = followOwner(x);
            const value = packagePrice(x);
            const meta = [category, owner ? `Staff: ${owner}` : '', value && value !== '—' ? value.replace(/<br\s*\/?>/gi, ' · ') : ''].filter(Boolean).join(' · ');
            return `<li><em>${esc(name.slice(0, 1).toUpperCase())}</em><div><b>${esc(name)}</b><small>${phone ? esc(phone) : 'No phone on record'}${meta ? ' · ' + esc(meta) : ''}</small></div><div><b>${esc(x.tracking_number || x.id)}</b><small>${esc(location)}</small></div><div><b class="${days >= limit ? 'late' : ''}">${days} day${days === 1 ? '' : 's'} waiting</b><small>Since ${esc(followDate(x))} · ${last ? 'Reminded ' + esc(new Date(last).toLocaleDateString('en-KE')) : 'Not reminded yet'}</small></div><span class="badge ${esc(pay.replace(/_/g, '-'))}">${esc(pay.replace(/_/g, ' '))}</span><button type="button" class="primary" data-remind="${esc(x.id)}">Remind</button></li>`;
        }).join('');
        const empty = over
            ? `No live packages have been waiting ${limit}+ days${mineOnly ? ' among your assigned packages' : ''}. Packages appear here automatically from the live Packages list once they pass ${limit} days since registration.`
            : `No live waiting packages to follow up${mineOnly ? ' among your assigned packages' : ''}.`;
        const sourceNote = `${allRows.length} live package${allRows.length === 1 ? '' : 's'} loaded · ${waiting.length} still waiting${mineOnly ? ' (your assigned packages)' : ''} · days counted since registration`;
        return `<div class="follow" data-kind="${kind}"><div class="follow-bar"><div class="follow-tabs">${tabs}</div><span>${rows.length} package${rows.length === 1 ? '' : 's'}</span><span class="follow-source">${esc(sourceNote)}</span><input type="search" class="follow-search" placeholder="Search name, phone or tracking" value="${esc(find)}"></div><section class="panel"><ul class="follow-list">${list || `<li class="none">${esc(empty)}</li>`}</ul></section></div>`;
    }
    function remind(pkg, over) {
        const name = pkg.consignee || pkg.consignee_name || 'Customer', ref = pkg.tracking_number || pkg.id, days = daysHere(pkg);
        const unpaid = packagePaymentStatus(pkg) !== 'paid';
        const texts = {
            en: `Hello ${name}, your package ${ref} ${over ? `has been waiting at our warehouse for ${days} days` : 'is waiting at our warehouse'}. Please ${unpaid ? 'complete payment and ' : ''}arrange to collect it.\nPickup: Kivi Milimani Hotel & apartment, Milimani Road, Nairobi.\nContacts: Thomas 0790821517 (中文), John 0720329499`,
            zh: `${name} 您好，您的货物 ${ref} ${over ? `已在仓库存放 ${days} 天` : '正在仓库等待提取'}。请${unpaid ? '先完成付款并' : ''}尽快提货。\n提货地址：Kivi Milimani Hotel & apartment, Milimani Road, Nairobi\n联系人：Thomas 0790821517（中文），John 0720329499`
        };
        const modal = packageDialog(`<h2>Remind ${esc(name)}</h2><div class="follow-tabs"><button type="button" data-lang="en" class="active">English</button><button type="button" data-lang="zh">中文</button></div><textarea rows="7">${esc(texts.en)}</textarea><div class="dialog-actions"><button class="primary" data-wa>Open WhatsApp</button><button class="secondary" data-copy>Copy message</button><button class="secondary" data-close>Close</button></div>`);
        const box = modal.querySelector('textarea');
        const done = () => { const sent = saved('dexReminded', {}); sent[pkg.id] = Date.now(); keep('dexReminded', sent); };
        modal.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => { box.value = texts[b.dataset.lang]; modal.querySelectorAll('[data-lang]').forEach(o => o.classList.toggle('active', o === b)); }; });
        modal.querySelector('[data-close]').onclick = () => { modal.remove(); render(); };
        modal.querySelector('[data-copy]').onclick = async () => { try {
            await navigator.clipboard.writeText(box.value);
            done();
            toast('Message copied.');
        }
        catch {
            box.select();
            toast('Press Ctrl+C to copy.', 'error');
        } };
        modal.querySelector('[data-wa]').onclick = async () => {
            let phone = String(pkg.phone || pkg.consignee_phone || '').replace(/\D/g, '');
            if (phone.startsWith('0'))
                phone = '254' + phone.slice(1);
            if (phone.length < 10)
                return toast('This package has no usable phone number.', 'error');
            const url = `https://wa.me/${phone}?text=${encodeURIComponent(box.value)}`;
            const ok = window.dexAdmin?.openExternal ? await window.dexAdmin.openExternal(url) : window.open(url, '_blank');
            if (ok)
                done();
            else
                toast('WhatsApp could not be opened. Copy the message instead.', 'error');
        };
    }
    function layoutFollowUp() {
        const root = document.querySelector('.follow');
        if (!root || root.dataset.ready)
            return;
        root.dataset.ready = '1';
        const over = root.dataset.kind === 'overstayed';
        root.querySelectorAll('.follow-bar [data-follow-tab]').forEach(b => { b.onclick = () => { if (over) {
            limit = Number(b.dataset.followTab);
            keep('dexStayDays', limit);
        }
        else
            filter = b.dataset.followTab; pages.remind = 0; render(); }; });
        root.querySelectorAll('[data-remind]').forEach(b => { b.onclick = () => { const pkg = (state.data.packages || []).find(x => String(x.id) === b.dataset.remind); if (pkg)
            remind(pkg, over); }; });
        const search = root.querySelector('.follow-search');
        search.oninput = () => { find = search.value; pages.remind = 0; pageFollow(); };
        pageFollow();
    }
    function pageFollow() {
        const root = document.querySelector('.follow');
        if (root)
            paginate('remind', [...root.querySelectorAll('li:not(.none)')], root.querySelector('.panel'), li => has(li, find.trim().toLowerCase()), 62);
    }
    async function readPermissions(employeeId) {
        const rows = await request(`rest/v1/staff_permissions?employee_id=eq.${encodeURIComponent(employeeId)}&select=*`);
        const raw = (rows || []).find(r => String(r.employee_id) === String(employeeId))?.permissions;
        if (!raw)
            return null;
        const allow = cleanAllow(raw);
        if (allow)
            return allow;
        // Legacy denial-only row { pages, actions }: convert to an allow list.
        const deniedPages = Array.isArray(raw.pages) ? raw.pages : [], deniedActions = Array.isArray(raw.actions) ? raw.actions : [];
        const pageDenied = id => deniedPages.includes(id) || (id === 'packages' && ['shipments', 'my_packages', 'sales_packages', 'warehouse_packages'].some(x => deniedPages.includes(x)));
        const actionDenied = id => deniedActions.includes(id) || ((id === 'link_payment' || id === 'link_staff') && deniedActions.includes('link'));
        return { screens: screens.map(s => s[0]).filter(id => !pageDenied(id)), actions: actions.map(a => a[0]).filter(id => !actionDenied(id)) };
    }
    async function loadMine(uid) {
        const key = `dexAccess:${uid}`;
        try {
            const own = await request(`rest/v1/employees?user_id=eq.${encodeURIComponent(uid)}&select=*`);
            const me = (own || []).find(e => String(e.user_id) === String(uid)) || state.employee;
            if (!me?.id)
                return;
            mine = await readPermissions(me.id);
            keep(key, mine);
            try {
                localStorage.setItem(`dexPerm:${uid}`, JSON.stringify(mine));
            }
            catch { }
        }
        catch {
            mine = cleanAllow(saved(key, null));
            if (!mine) {
                try {
                    mine = cleanAllow(JSON.parse(localStorage.getItem(`dexPerm:${uid}`)));
                }
                catch { }
            }
        }
        if (mine)
            render();
    }
    function applyPermissions() {
        const uid = state.session?.user?.id;
        if (!uid || !state.role || state.role === 'admin') {
            mine = null;
            loadedFor = null;
            return;
        }
        if (loadedFor !== uid) {
            loadedFor = uid;
            mine = null;
            loadMine(uid);
        }
        if (!mine)
            return;
        const off = (selector, key) => document.querySelectorAll(selector).forEach(n => n.classList.toggle('perm-off', !mine.actions.includes(key)));
        off('[data-link-payment]', 'link_payment');
        off('[data-delete-payment]', 'delete_payment');
        off('.pay-tools .primary,.pay-modal', 'add_payment');
        off('[onclick^="correctPayment"],[data-unlink-allocation]', 'correct_payment');
        off('.location-edit,[data-edit-package-location]', 'location');
        off('[data-remind]', 'reminder');
        off('#manifest-preview button.primary', 'import');
        document.querySelectorAll('#broadcast-form').forEach(f => f.closest('.panel').classList.toggle('perm-off', !mine.actions.includes('announce')));
        // Package rows: anything not on the assigned list is hidden.
        document.querySelectorAll('.package-actions button').forEach(n => {
            const t = n.textContent.trim();
            const key = /^link/i.test(t) ? 'link_payment' : /^(sales|assign)/i.test(t) ? 'link_staff' : /release/i.test(t) ? 'release' : /reminder/i.test(t) ? 'reminder' : null;
            const viewOnly = n.hasAttribute('data-package-details') || /^(more|less|details|view|payment|update|track)/i.test(t);
            n.classList.toggle('perm-off', key ? !mine.actions.includes(key) : !viewOnly);
        });
    }
    async function openPermissions(employee) {
        let current;
        try {
            current = await readPermissions(employee.id);
        }
        catch (e) {
            toast(`Permissions could not be loaded: ${e.message}. Check that the staff_permissions table exists.`, 'error');
            return;
        }
        const role = normalizeRole(employee.role), name = employee.full_name || employee.name || employee.email;
        if (role === 'admin') {
            toast('Administrators always have full access.');
            return;
        }
        const back = el('div', 'package-dialog-backdrop'), box = el('div', 'package-dialog perm-dialog');
        const boxes = [];
        if (!current)
            current = { screens: defaultScreens(role), actions: roleActions[role] || ['announce'] };
        const group = (title, kind, items) => {
            box.append(el('h3', '', title));
            const grid = el('div', 'perm-grid');
            items.forEach(([id, label]) => {
                const row = el('label', 'perm-row'), input = el('input', 'perm-switch');
                input.type = 'checkbox';
                input.checked = current[kind].includes(id);
                row.append(el('span', '', label), input);
                grid.append(row);
                boxes.push({ kind, id, input });
            });
            box.append(grid);
        };
        box.append(el('h2', '', name), el('p', '', `${roleLabel(role)} · switch on exactly what this person may see and do.`));
        group('Can see', 'screens', screens);
        group('Can do', 'actions', actions);
        const bar = el('div', 'dialog-actions'), save = el('button', 'primary', 'Save access'), cancel = el('button', 'secondary', 'Cancel');
        save.type = cancel.type = 'button';
        cancel.onclick = () => back.remove();
        back.onclick = e => { if (e.target === back)
            back.remove(); };
        save.onclick = async () => {
            const allowed = { screens: [], actions: [] };
            boxes.forEach(b => { if (b.input.checked)
                allowed[b.kind].push(b.id); });
            if (!allowed.screens.length)
                return toast('Leave at least one screen switched on.', 'error');
            // pages keeps the legacy denial list so older builds keep working.
            const permissions = { screens: allowed.screens, actions: allowed.actions, pages: screens.map(s => s[0]).filter(id => !allowed.screens.includes(id)) };
            save.disabled = true;
            try {
                const result = await request('rest/v1/staff_permissions?on_conflict=employee_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify({ employee_id: String(employee.id), permissions, updated_at: new Date().toISOString() }) });
                if (!Array.isArray(result) || !result.length)
                    throw new Error('the backend did not confirm the change');
                back.remove();
                toast(`Access updated for ${name}.`);
            }
            catch (e) {
                save.disabled = false;
                toast(`Not saved: ${e.message}`, 'error');
            }
        };
        bar.append(save, cancel);
        box.append(bar);
        back.append(box);
        document.body.append(back);
    }
    function layoutPermissions() {
        document.querySelectorAll('.page-staff tbody tr:not([data-perm])').forEach(row => {
            const id = row.querySelector('[data-employee]')?.dataset.employee;
            const employee = (state.data.employees || []).find(e => String(e.id) === String(id));
            if (!employee || state.role !== 'admin')
                return;
            row.dataset.perm = '1';
            row.tabIndex = 0;
            row.title = 'Click to manage access';
            row.addEventListener('click', e => { if (!e.target.closest('button'))
                openPermissions(employee); });
            row.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === row)
                openPermissions(employee); });
        });
    }
    // Staff overview: same dashboard language as the admin one; the period filter stays.
    function layoutStaffOverview() {
        const content = document.querySelector('.app-shell.page-overview .content');
        const grid = content?.querySelector('.employee-overview-grid');
        if (!grid || content.querySelector('.ov'))
            return;
        const metrics = [...content.querySelectorAll('.metrics .metric')];
        const value = re => metrics.find(m => re.test(m.querySelector('span')?.textContent || ''))?.querySelector('strong')?.textContent || '—';
        const all = state.data.packages || [];
        const period = state.dashboardPeriod === 'year' ? 'year' : 'month';
        const selected = period === 'year' ? dexYearSelection(state.dashboardYear) : dexMonthSelection(state.dashboardMonth);
        const periodLabel = dexPeriodLabel(period, selected);
        const periodPackages = all.filter(x => dexDateInPeriod(x.registered_at || x.imported_at || x.created_at, period, selected));
        const paid = periodPackages.filter(x => /^(paid|cleared|released|collected)$/i.test(x.status || '')).length;
        const share = periodPackages.length ? Math.round(paid / periodPackages.length * 100) : 0;
        const pages = navItems(state.role).filter(([id]) => id !== 'overview' && id !== 'announcements');
        const latest = [...periodPackages].sort((a, b) => new Date(b.registered_at || b.imported_at || b.created_at || 0).valueOf() - new Date(a.registered_at || a.imported_at || a.created_at || 0).valueOf()).slice(0, 4).map(x => {
            const name = String(x.consignee || x.consignee_name || 'Customer'), st = String(x.status || 'registered').toLowerCase();
            return `<li><em>${esc(name.slice(0, 1).toUpperCase())}</em><div><b>${esc(name)}</b><small>${esc(x.tracking_number || x.id)}</small></div><span class="badge ${esc(st.replace(/_/g, '-'))}">${esc(st.replace(/_/g, ' '))}</span></li>`;
        }).join('') || '<li>No packages in this period</li>';
        const view = el('div', 'ov ov-staff');
        view.innerHTML = `
          <article class="ov-card ov-hero"><small>My commission</small><strong>${esc(value(/commission/i))}</strong>
            <div class="ov-actions">${pages.slice(0, 2).map(([id, label]) => `<button data-to="${esc(id)}">${esc(label)}</button>`).join('')}</div></article>
          <article class="ov-card ov-ring"><svg viewBox="0 0 36 36" role="img" aria-label="${share}% paid"><circle cx="18" cy="18" r="15.9"/><circle class="v" cx="18" cy="18" r="15.9" stroke-dasharray="${share} 100" transform="rotate(-90 18 18)"/><text x="18" y="20.5">${share}%</text></svg>
            <dl><dt>Paid · ${esc(periodLabel)}</dt><dd>${paid}</dd><dt class="due">Not yet paid</dt><dd>${periodPackages.length - paid}</dd></dl></article>
          <article class="ov-card ov-due"><small>Total sold</small><strong>${esc(value(/sold/i))}</strong><span>${esc(value(/customers/i))} customers</span></article>
          <article class="ov-card ov-latest ov-wide"><header><h2>Latest packages</h2></header><ul>${latest}</ul></article>`;
        view.querySelectorAll('[data-to]').forEach(b => { b.onclick = () => { state.page = b.dataset.to; render(); }; });
        content.querySelector('.metrics').remove();
        grid.replaceWith(view);
    }
    function layoutLists() {
        const records = document.querySelector('.pay-records');
        if (records) {
            records.querySelectorAll('[data-link-payment]').forEach(b => { if (b.textContent !== 'Link')
                b.textContent = 'Link'; });
            records.querySelectorAll('[data-delete-payment]').forEach(b => { if (b.textContent !== 'Delete')
                b.textContent = 'Delete'; });
            paginate('pay', [...records.querySelectorAll('tbody tr')].filter(r => !r.querySelector('.empty')), records, r => has(r, query), 56);
        }
        const list = document.querySelector('.payment-control-list');
        if (!list)
            return;
        const tiles = [...document.querySelectorAll('.payment-control-metrics article')];
        ['all', 'linked', 'open'].forEach((view, i) => {
            const t = tiles[i];
            if (!t)
                return;
            t.classList.toggle('active', fixView === view);
            t.tabIndex = 0;
            t.setAttribute('role', 'button');
            t.onclick = () => { fixView = view; pages.fix = 0; enhance(); };
            t.onkeydown = e => { if (e.key === 'Enter')
                t.onclick(); };
        });
        if (!document.querySelector('.fix-search')) {
            const s = el('input', 'fix-search');
            s.type = 'search';
            s.placeholder = 'Search reference, name or amount';
            s.value = fixQuery;
            s.oninput = () => { fixQuery = s.value.trim().toLowerCase(); pages.fix = 0; enhance(); };
            document.querySelector('.payment-control-metrics')?.append(s);
        }
        const cards = [...list.querySelectorAll('.payment-control-card')];
        cards.forEach(c => {
            const fix = c.querySelector('[onclick^="correctPayment"]');
            if (fix && fix.textContent !== 'Correct') {
                fix.textContent = 'Correct';
                fix.title = 'Correct payment amount or details';
            }
            const link = c.querySelector('[data-link-payment]'), del = c.querySelector('[data-delete-payment]');
            if (link && link.textContent !== 'Link')
                link.textContent = 'Link';
            if (del && del.textContent !== 'Delete')
                del.textContent = 'Delete';
        });
        paginate('fix', cards, list, c => has(c, fixQuery) && (fixView === 'all' || (fixView === 'linked') === !c.querySelector('.payment-control-unlinked')), 82);
    }
    function enhance() {
        const shellNode = document.querySelector('.app-shell');
        if (shellNode && !shellNode.querySelector(':scope > .nav-toggle')) {
            const b = el('button', 'nav-toggle');
            b.type = 'button';
            b.onclick = toggleNav;
            shellNode.append(b);
        }
        arrow();
        const nav = document.querySelector('.sidebar nav');
        if (nav && !nav.dataset.grouped) {
            nav.dataset.grouped = '1';
            const fix = nav.querySelector('[data-page="payment_control"] .label');
            if (fix)
                fix.textContent = 'Payment corrections';
            [['shipments', 'Cargo'], ['packages', 'Cargo'], ['payments', 'Money'], ['my_commissions', 'Money'], ['staff', 'Team'], ['announcements', state.role === 'admin' ? '' : 'Team'], ['audit', 'Records']].filter(g => g[1]).forEach(([page, name]) => [...nav.querySelectorAll('.nav-group')].some(g => g.textContent === name) || nav.querySelector(`[data-page="${page}"]`)?.before(el('p', 'nav-group', name)));
            const pay = nav.querySelector('[data-page="payments"]'), corr = nav.querySelector('[data-page="payment_control"]');
            if (pay && corr)
                pay.after(corr);
        }
        const form = document.querySelector('#payment-upload');
        if (form && !form.closest('.pay-modal')) {
            const panel = form.closest('section'), records = panel.nextElementSibling;
            const modal = el('div', 'pay-modal' + (payOpen ? ' open' : ''));
            const close = el('button', 'dialog-close', '×');
            close.type = 'button';
            close.setAttribute('aria-label', 'Close');
            close.onclick = () => setPay(false);
            panel.before(modal);
            modal.append(panel);
            panel.append(close);
            modal.onclick = e => { if (e.target === modal)
                setPay(false); };
            if (records) {
                records.classList.add('pay-records');
                const add = el('button', 'primary', '+ Add payment'), search = el('input', 'pay-search');
                add.type = 'button';
                add.onclick = () => setPay(true);
                search.type = 'search';
                search.placeholder = 'Search reference, name or amount';
                search.value = query;
                search.oninput = () => { query = search.value.trim().toLowerCase(); pages.pay = 0; enhance(); };
                const tools = el('div', 'pay-tools');
                tools.append(search, add);
                records.querySelector('.panel-head')?.append(tools);
            }
        }
        document.querySelectorAll('.package-actions:not([data-tidy])').forEach(cell => {
            const buttons = [...cell.querySelectorAll('button')];
            if (buttons.length < 3)
                return;
            cell.dataset.tidy = '1';
            buttons.slice(1).forEach(b => b.classList.add('extra'));
            const more = el('button', 'row-btn', 'More ▾');
            more.type = 'button';
            more.onclick = () => { more.textContent = cell.classList.toggle('expanded') ? 'Less ▴' : 'More ▾'; };
            buttons[0].after(more);
        });
        layoutLists();
        layoutManifest();
        layoutTeam();
        layoutOverview();
        layoutStaffOverview();
        layoutFollowUp();
        layoutPermissions();
        applyPermissions();
        const h1 = document.querySelector('.topbar h1');
        if (h1 && h1.textContent === 'Payment control')
            h1.textContent = 'Payment corrections';
    }
    addEventListener('resize', enhance);
    document.addEventListener('click', e => { if (e.target.closest('#refresh,#signout'))
        loadedFor = null; }, true);
    const dexAppNode = document.querySelector('#app');
    if (dexAppNode)
        new MutationObserver(enhance).observe(dexAppNode, { childList: true, subtree: true });
    document.addEventListener('reset', e => { if (e.target.id === 'payment-upload')
        setPay(false); }, true);
    document.addEventListener('paste', () => { if (document.querySelector('#payment-upload') && !payOpen)
        setPay(true); }, true);
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && payOpen)
            setPay(false);
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && document.querySelector('.sidebar')) {
            e.preventDefault();
            toggleNav();
        }
    });
    enhance();
})();
