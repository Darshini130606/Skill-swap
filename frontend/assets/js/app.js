const API = localStorage.getItem('skillswap_api') || 'http://localhost:5066/api';
let token = localStorage.getItem('skillswap_token');
let currentUser = readTokenUser();
let socket;
let allSkills = [];
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

function readTokenUser() {
  if (!token) return null;
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
  } catch (error) {
    return null;
  }
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function api(path, options = {}) {
  const headers = options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

function toast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 3200);
}

function card(title, body, meta = '') {
  return `<article class="card"><span class="pill">${escapeHtml(meta)}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(body || '')}</p></article>`;
}

function metric(label, value) {
  return `<article class="metric"><span>${escapeHtml(label.replace(/_/g, ' '))}</span><b>${escapeHtml(value ?? 0)}</b></article>`;
}

function renderMiniChart(root, entries) {
  const values = entries.map(([, value]) => Number(value) || 0);
  const max = Math.max(1, ...values);
  root.innerHTML = entries.map(([label, value]) => `
    <div class="bar-row">
      <span>${escapeHtml(label.replace(/_/g, ' '))}</span>
      <i><b style="width:${Math.max(8, ((Number(value) || 0) / max) * 100)}%"></b></i>
      <strong>${escapeHtml(value ?? 0)}</strong>
    </div>
  `).join('');
}

function renderAuthState() {
  currentUser = readTokenUser();
  document.body.classList.toggle('is-authenticated', Boolean(currentUser));
  document.body.classList.toggle('is-admin', currentUser?.role === 'admin');
  $('[data-user-label]').textContent = currentUser ? currentUser.full_name : '';
}

function skillOptions() {
  return allSkills.map((s) => `<option value="${s.id}">${escapeHtml(s.name)} (${escapeHtml(s.category)})</option>`).join('');
}

async function loadPublic() {
  const [skills, mentors] = await Promise.all([api('/skills/trending'), api('/reviews/top-mentors')]);
  allSkills = skills;
  $('#skillsGrid').innerHTML = skills.map((s) => card(s.name, s.description, s.category)).join('');
  $('#skillSelect').innerHTML = skillOptions();
  $('#mentorsGrid').innerHTML = mentors.length
    ? mentors.map((m) => card(m.full_name, `${Number(m.avg_rating).toFixed(1)} stars from ${m.reviews} reviews`, m.department || 'Mentor')).join('')
    : card('No reviews yet', 'Top mentors appear after completed sessions are reviewed.', 'Reviews');
}

function animateCounts() {
  $$('.stats b').forEach((el) => {
    const target = Number(el.dataset.count);
    let n = 0;
    const tick = () => {
      n += Math.ceil(target / 34);
      el.textContent = Math.min(n, target);
      if (n < target) requestAnimationFrame(tick);
    };
    tick();
  });
}

function connectSocket() {
  if (!token || socket || !window.io) return;
  socket = io(API.replace('/api', ''), { auth: { token } });
  socket.on('notification:new', (n) => toast(n.title || 'New notification'));
  socket.on('chat:message', (m) => addMessage(m));
}

function addMessage(m) {
  const node = document.createElement('div');
  node.className = m.sender_id === currentUser?.id ? 'message mine' : 'message';
  node.textContent = `${m.sender_name || `User ${m.sender_id}`}: ${m.body}`;
  $('#chatLog').appendChild(node);
  $('#chatLog').scrollTop = $('#chatLog').scrollHeight;
}

async function loadDashboard() {
  const data = await api('/dashboard/user');
  const stats = data.stats || {};
  $('#dashCards').innerHTML = Object.entries(stats).map(([k, v]) => metric(k, v)).join('');
  renderMiniChart($('#userChart'), Object.entries(stats));
  $('#notifications').innerHTML = data.notifications.length
    ? data.notifications.map((n) => `<article><b>${escapeHtml(n.title)}</b><p>${escapeHtml(n.body)}</p></article>`).join('')
    : '<article>No notifications yet.</article>';
}

async function loadProfile() {
  const data = await api('/users/me');
  const user = data.user || {};
  Object.entries(user).forEach(([key, value]) => {
    const field = $(`#profileForm [name="${key}"]`);
    if (field && field.type !== 'file') field.value = value || '';
  });
  $('#mySkills').innerHTML = data.skills.length ? data.skills.map((s) => `
    <article>
      <b>${escapeHtml(s.name)}</b>
      <p>${escapeHtml(s.type)} - ${escapeHtml(s.level)} - ${escapeHtml(s.category)}</p>
      <button class="ghost danger" data-remove-skill="${s.skill_id}" data-remove-type="${s.type}">Remove</button>
    </article>
  `).join('') : '<article>No skills added yet.</article>';
}

async function loadMatches() {
  const rows = await api('/matches/suggestions');
  $('#matchesList').innerHTML = rows.length ? rows.map((m) => `
    <article>
      <b>${escapeHtml(m.full_name)}</b>
      <p>${escapeHtml(m.offered_skill || 'Skill')} - ${m.score}% match</p>
      <button data-request="${m.user_id}" data-offered="${m.wanted_skill_id}" data-wanted="${m.offered_skill_id}">Send Request</button>
    </article>
  `).join('') : '<article>No matches yet. Add both offered and wanted skills in your profile.</article>';
}

async function loadExchanges() {
  const rows = await api('/exchanges');
  $('#exchangeList').innerHTML = rows.length ? rows.map((e) => `
    <article>
      <b>#${e.id} ${escapeHtml(e.offered_skill)} <span>for</span> ${escapeHtml(e.wanted_skill)}</b>
      <p>${escapeHtml(e.requester_name)} and ${escapeHtml(e.receiver_name)} - ${escapeHtml(e.status)}</p>
      <div class="row-actions">
        <button data-status="${e.id}:accepted">Accept</button>
        <button class="ghost" data-status="${e.id}:rejected">Reject</button>
        <button class="ghost danger" data-status="${e.id}:cancelled">Cancel</button>
        <button class="ghost" data-status="${e.id}:completed">Mark Complete</button>
      </div>
    </article>
  `).join('') : '<article>No exchange requests yet.</article>';
}

async function loadSessions() {
  const rows = await api('/sessions/calendar');
  $('#sessionList').innerHTML = rows.length ? rows.map((s) => `
    <article>
      <b>#${s.id} ${escapeHtml(s.skill_name)}</b>
      <p>${escapeHtml(s.session_date)} ${escapeHtml(s.session_time)} - ${escapeHtml(s.status)} - ${escapeHtml(s.meeting_link || '')}</p>
      <div class="row-actions">
        <button class="ghost" data-session="${s.id}:completed">Complete</button>
        <button class="ghost danger" data-session="${s.id}:cancelled">Cancel</button>
      </div>
    </article>
  `).join('') : '<article>No sessions scheduled yet.</article>';
}

async function loadChatMessages(exchangeId) {
  const rows = await api(`/chat/exchange/${exchangeId}`);
  $('#chatLog').innerHTML = '';
  rows.forEach(addMessage);
}

async function loadAdmin() {
  const [data, users] = await Promise.all([api('/dashboard/admin'), api('/users')]);
  $('#adminCards').innerHTML = Object.entries(data.totals).map(([k, v]) => metric(k, v)).join('');
  renderMiniChart($('#adminChart'), data.growth.map((g) => [g.day, g.users]).reverse());
  $('#pendingUsers').innerHTML = users.filter((u) => u.status === 'pending').map((u) => `
    <article>
      <b>${escapeHtml(u.full_name)}</b>
      <p>${escapeHtml(u.email)} - ${escapeHtml(u.role)}</p>
      <button data-approve="${u.id}">Approve</button>
    </article>
  `).join('') || '<article>No pending users.</article>';
}

document.addEventListener('click', async (e) => {
  const open = e.target.dataset.open;
  const close = e.target.dataset.close;
  const tab = e.target.dataset.tab;
  try {
    if (open) $(`#${open}`).showModal();
    if (close !== undefined) e.target.closest('dialog').close();
    if (tab) {
      $$('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
      $$('[data-panel]').forEach((p) => p.classList.toggle('active', p.dataset.panel === tab));
      if (tab === 'profile' && currentUser) await loadProfile();
    }
    if (e.target.dataset.approve) {
      await api(`/users/${e.target.dataset.approve}/approve`, { method: 'PATCH' });
      toast('User approved');
      await loadAdmin();
    }
    if (e.target.dataset.request) {
      await api('/exchanges', {
        method: 'POST',
        body: JSON.stringify({
          receiver_id: Number(e.target.dataset.request),
          offered_skill_id: Number(e.target.dataset.offered),
          wanted_skill_id: Number(e.target.dataset.wanted),
          message: 'I would like to swap skills with you.'
        })
      });
      toast('Exchange request sent');
      await loadExchanges();
    }
    if (e.target.dataset.status) {
      const [id, status] = e.target.dataset.status.split(':');
      await api(`/exchanges/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast(`Exchange ${status}`);
      await loadExchanges();
    }
    if (e.target.dataset.session) {
      const [id, status] = e.target.dataset.session.split(':');
      await api(`/sessions/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast(`Session ${status}`);
      await loadSessions();
    }
    if (e.target.dataset.removeSkill) {
      await api(`/skills/mine/${e.target.dataset.removeSkill}?type=${e.target.dataset.removeType}`, { method: 'DELETE' });
      toast('Skill removed');
      await loadProfile();
    }
    if (e.target.id === 'logout') {
      localStorage.removeItem('skillswap_token');
      token = null;
      currentUser = null;
      if (socket) socket.disconnect();
      socket = null;
      renderAuthState();
      toast('Logged out');
    }
  } catch (error) {
    toast(error.message);
  }
});

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const body = Object.fromEntries(new FormData(e.target));
    const data = await api('/auth/login', { method: 'POST', body: JSON.stringify(body) });
    token = data.token;
    currentUser = data.user;
    localStorage.setItem('skillswap_token', token);
    renderAuthState();
    connectSocket();
    e.target.closest('dialog').close();
    toast(`Welcome ${data.user.full_name}`);
    await loadDashboard();
  } catch (error) {
    toast(error.message);
  }
});

$('#registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const body = Object.fromEntries(new FormData(e.target));
    const data = await api('/auth/register', { method: 'POST', body: JSON.stringify(body) });
    e.target.closest('dialog').close();
    toast(data.message);
  } catch (error) {
    toast(error.message);
  }
});

$('#profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/users/me', { method: 'PUT', body: new FormData(e.target) });
    toast('Profile saved');
    await loadProfile();
  } catch (error) {
    toast(error.message);
  }
});

$('#createSkillForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const body = Object.fromEntries(new FormData(e.target));
    await api('/skills', { method: 'POST', body: JSON.stringify(body) });
    e.target.reset();
    await loadPublic();
    toast('Skill created');
  } catch (error) {
    toast(error.message);
  }
});

$('#addSkillForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const body = Object.fromEntries(new FormData(e.target));
    await api('/skills/mine', { method: 'POST', body: JSON.stringify(body) });
    toast('Skill added to profile');
    await loadProfile();
  } catch (error) {
    toast(error.message);
  }
});

$('#scheduleForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const body = Object.fromEntries(new FormData(e.target));
    await api('/sessions', { method: 'POST', body: JSON.stringify(body) });
    e.target.reset();
    toast('Session scheduled');
    await loadSessions();
  } catch (error) {
    toast(error.message);
  }
});

$('#reviewForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const body = Object.fromEntries(new FormData(e.target));
    await api('/reviews', { method: 'POST', body: JSON.stringify(body) });
    e.target.reset();
    toast('Review submitted');
    await loadPublic();
  } catch (error) {
    toast(error.message);
  }
});

$('#chatForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const body = Object.fromEntries(new FormData(e.target));
    if (!socket) connectSocket();
    socket.emit('chat:join', { exchangeId: body.exchangeId });
    socket.emit('chat:message', { exchangeId: body.exchangeId, receiverId: Number(body.receiverId), body: body.body });
    e.target.body.value = '';
  } catch (error) {
    toast(error.message);
  }
});

$('#loadDashboard').onclick = () => loadDashboard().catch((e) => toast(e.message));
$('#loadMatches').onclick = () => loadMatches().catch((e) => toast(e.message));
$('#loadExchanges').onclick = () => loadExchanges().catch((e) => toast(e.message));
$('#loadSessions').onclick = () => loadSessions().catch((e) => toast(e.message));
$('#loadAdmin').onclick = () => loadAdmin().catch((e) => toast(e.message));
$('#loadChat').onclick = () => loadChatMessages($('#chatExchangeId').value).catch((e) => toast(e.message));
$('#refreshSkills').onclick = () => loadPublic().catch((e) => toast(e.message));

renderAuthState();
loadPublic().catch((e) => toast(e.message));
animateCounts();
connectSocket();
