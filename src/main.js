import { LocalTripRepository } from './services.js';
import { createFirebaseServices } from './firebase-services.js';

const repo = new LocalTripRepository();
const services = await createFirebaseServices();
const { auth } = services;
if (auth.ready) await auth.ready;

const app = document.querySelector('#app');
const state = {
  user: auth.currentUser(),
  screen: 'dashboard',
  trips: [],
  trip: null,
  activeTripId: null,
  candidates: [],
  selected: new Set(),
  messages: [],
  chatOpen: false,
  chatMessages: [],
};

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const labels = { transit: '大眾運輸', driving: '開車', walking: '步行', mixed: '混合', relaxed: '輕鬆', balanced: '適中', packed: '緊湊' };

const kyotoSpots = [
  { name: '清水寺', description: '從山坡舞台眺望京都街景，感受東山寺院氛圍。', locationText: '京都市東山區', planDay: 1 },
  { name: '祇園白川', description: '沿著白川散步，看看傳統街區與石板小路。', locationText: '京都市東山區', planDay: 1 },
  { name: '伏見稻荷大社', description: '沿著千本鳥居步道散步，依體力安排停留時間。', locationText: '京都市伏見區', planDay: 2 },
  { name: '嵐山竹林', description: '在竹林小徑與周邊河岸走走，安排一段自然景觀。', locationText: '京都市右京區', planDay: 3 },
].map(spot => ({ ...spot, officialUrl: null, ticketUrl: null, priceAmount: null, currency: null, priceSourceUrl: null }));

function header() {
  return `<header class="topbar"><a class="brand" href="#" data-action="home"><span class="brand-mark">✳</span><span>漫遊 Roamwise<small>SMART TRIP PLANNER</small></span></a><div class="top-actions"><span class="badge">AI 示範模式</span><div class="user-chip"><span class="avatar">${escape((state.user?.displayName || '旅')[0])}</span><span>${escape(state.user?.displayName || '示範旅人')}</span></div><button class="btn btn-plain btn-sm" data-action="logout">登出</button></div></header>`;
}

function viewLogin() {
  return `<main class="login-page"><section class="login-visual"><div class="brand" style="color:white"><span class="brand-mark" style="background:#ffffff20">✳</span><span>漫遊 Roamwise<small style="color:#d1dfd3">SMART TRIP PLANNER</small></span></div><div><span class="eyebrow" style="color:#c9dfaa">PLAN LIGHT, TRAVEL DEEP</span><h1>把想去的地方，<br>慢慢排進旅程。</h1><p>走一遍京都示範流程，從挑選景點到查看簡易行程表。</p></div><span class="small" style="color:#c3d4c5">固定示範資料，不會呼叫 Gemini。</span></section><section class="login-content"><div class="login-card"><span class="eyebrow">WELCOME, TRAVELER</span><h2>開始體驗 Roamwise</h2><p class="subtle small">可登入 Google，或直接進入京都示範流程。</p><button class="google-btn" data-action="login">◉　使用 Google 登入</button><button class="btn btn-primary" style="width:100%;margin-top:10px" data-action="guest-demo">直接體驗京都示範</button><p class="demo-note">AI 景點與行程使用固定示範資料，不會送出 Gemini 請求。行程只保存在這個瀏覽器。</p></div></section></main>`;
}

function scheduleTable(trip) {
  if (!trip?.items?.length) return `<section class="panel schedule-panel"><div class="eyebrow">SAMPLE ITINERARY</div><h2>簡易行程表</h2><p class="subtle small">完成景點挑選後，示範行程會顯示在這裡。</p></section>`;
  const rows = [...trip.items].sort((a, b) => a.dayNumber - b.dayNumber || a.sortOrder - b.sortOrder)
    .map(item => `<tr><td><span class="day-label">第 ${item.dayNumber} 天</span></td><td>${escape(item.startTime)}–${escape(item.endTime)}</td><td><strong>${escape(item.placeName)}</strong><small>${escape(item.locationText)}</small></td><td>${escape(item.aiReason)}</td></tr>`).join('');
  return `<section class="panel schedule-panel"><div class="flex-between"><div><div class="eyebrow">SAMPLE ITINERARY</div><h2 style="margin:7px 0 4px">${escape(trip.title)}</h2><p class="small subtle">${trip.daysCount} 天・${labels[trip.preferredTransport] || '大眾運輸'}・${trip.items.length} 個示範景點</p></div><button class="btn btn-outline btn-sm" data-action="new-trip">重新體驗</button></div><div class="schedule-table-wrap"><table class="schedule-table"><thead><tr><th>日期</th><th>時間</th><th>景點</th><th>安排</th></tr></thead><tbody>${rows}</tbody></table></div><p class="demo-note">固定示範內容，時間與景點順序僅供流程展示；行程已保存在此瀏覽器。</p></section>`;
}

function viewDashboard() {
  const trip = state.trips.find(item => item.id === state.activeTripId) || state.trips.find(item => item.items?.length);
  return `${header()}<main class="container"><div class="hero-row"><div class="hero-copy"><div class="eyebrow">YOUR TRAVEL COLLECTION</div><h1>每一段旅程，都有自己的節奏。</h1><p>體驗從京都景點靈感到簡易行程表的規劃流程。</p></div><button class="btn btn-primary" data-action="new-trip">＋　建立京都示範行程</button></div>${scheduleTable(trip)}<section class="dashboard-notes"><div class="panel"><div class="eyebrow">DEMO FLOW</div><h3>示範流程</h3><p>設定旅程 → 挑選景點 → 產生行程表</p></div><div class="panel"><div class="eyebrow">DATA MODE</div><h3>固定資料展示</h3><p>不會呼叫 Firebase AI Logic 或消耗 Gemini 配額。</p></div></section></main>`;
}

function newTripView() {
  return `${header()}<main class="container"><button class="btn btn-plain btn-sm" data-action="home">←　返回主頁</button><div class="hero-row" style="margin:19px 0 22px"><div class="hero-copy"><div class="eyebrow">NEW JOURNEY</div><h1>設定京都示範旅程</h1><p>簡單設定旅遊天數與節奏，接著挑選想去的地方。</p></div></div><div class="wizard-layout"><section class="panel"><h3>行程基本設定</h3><p class="small subtle">這個版本固定使用日本京都的示範景點。</p><form id="trip-form" novalidate><div class="field"><label for="destination">目的地</label><input id="destination" value="日本京都" readonly /></div><div class="field"><label for="days">旅遊天數 *</label><input id="days" name="daysCount" type="number" min="1" max="30" value="5" required /></div><div class="field"><label for="transport">主要交通偏好</label><select id="transport" name="preferredTransport"><option value="transit">大眾運輸</option><option value="mixed">混合</option><option value="walking">步行</option><option value="driving">開車</option></select></div><div class="field"><label for="pace">行程節奏</label><select id="pace" name="pacePreference"><option value="balanced">適中</option><option value="relaxed">輕鬆</option><option value="packed">緊湊</option></select></div><button class="btn btn-primary" style="width:100%" type="submit">開始探索京都景點　→</button></form></section><section class="panel" style="min-height:370px"><div class="eyebrow">HOW IT WORKS</div><h2 style="margin:9px 0">先選景點，再看行程表。</h2><p class="subtle" style="line-height:1.8">下一步會在旅遊靈感對話中直接顯示四個京都景點。選好後，網站會立即產生固定的示範時間表。</p><div class="stat-row"><span>01　探索靈感</span><span>京都景點清單</span></div><div class="stat-row"><span>02　挑選景點</span><span>可自行勾選</span></div><div class="stat-row"><span>03　查看行程</span><span>回到主頁呈現</span></div><p class="demo-note">全程使用本機固定資料，無須等待 AI 回覆。</p></section></div></main>`;
}

function candidateCard(spot, index) {
  const selected = state.selected.has(spot.name);
  return `<article class="candidate-card"><div class="flex-between"><div><span class="badge">京都景點 ${index + 1}</span><h3 style="margin-top:8px">${escape(spot.name)}</h3></div><button class="btn ${selected ? 'btn-soft' : 'btn-outline'} btn-sm" data-action="toggle-candidate" data-name="${escape(spot.name)}">${selected ? '✓ 已加入' : '＋ 加入行程'}</button></div><p>${escape(spot.description)}</p><div class="meta-line">⌖ ${escape(spot.locationText)}</div></article>`;
}

function newExploreView() {
  return `${header()}<main class="container"><button class="btn btn-plain btn-sm" data-action="back-to-setup">←　返回旅程設定</button><div class="hero-row" style="margin:15px 0 20px"><div class="hero-copy"><div class="eyebrow">EXPLORE KYOTO</div><h1>${escape(state.trip.title)}</h1><p>挑選想加入的景點，再產生示範行程。</p></div><div class="save-row"><span class="badge">AI 示範模式</span><button class="btn btn-primary" data-action="make-schedule" ${state.selected.size ? '' : 'disabled'}>依已選景點產生行程表　→</button></div></div><div class="wizard-layout"><aside class="panel"><div class="eyebrow">TRIP BRIEF</div><h3 style="margin-top:8px">旅程摘要</h3><p class="small subtle" style="line-height:1.7">想看寺院、傳統街區和自然景觀，這裡先列出幾個京都景點供挑選。</p><div class="stat-row"><span>目的地</span><b>日本京都</b></div><div class="stat-row"><span>旅遊天數</span><b>${state.trip.daysCount} 天</b></div><div class="stat-row"><span>已選景點</span><b>${state.selected.size} 個</b></div><div class="review-box"><span class="small">示範資料</span><p class="small subtle" style="margin:7px 0 0;line-height:1.6">景點名稱與安排為固定展示內容，並非即時 AI 查詢。</p></div></aside><section class="panel chat-panel"><div class="chat-header"><div><b>旅遊靈感對話</b><div class="small subtle">京都景點示範流程</div></div><span class="badge">固定示範回覆</span></div><div class="chat-body" id="chat-body">${state.messages.map(message => `<div class="message ${message.role}">${escape(message.text)}</div>`).join('')}</div><div class="candidates"><div class="section-label"><b>京都候選景點</b><span class="small subtle">選取後產生行程</span></div><div class="candidate-grid">${state.candidates.map(candidateCard).join('')}</div><div class="small subtle" style="margin-top:12px">示範景點資訊，請以官方公告為準。</div></div></section></div></main>`;
}

function renderChat() {
  const root = document.querySelector('#ai-chat-root');
  if (!root || !state.user) return;
  root.innerHTML = `<button class="ai-chat-launcher" data-action="open-ai-chat" aria-label="開啟示範旅遊助理">✦ <span>旅遊助理示範</span></button>${state.chatOpen ? `<section class="ai-chat-panel" aria-label="示範旅遊助理對話"><header><div><strong>旅遊助理示範</strong><small>固定回覆・不連線 Gemini</small></div><button class="ai-chat-close" data-action="close-ai-chat" aria-label="關閉對話">×</button></header><div class="ai-chat-messages" id="ai-chat-messages">${state.chatMessages.map(message => `<div class="ai-chat-message ${message.role}">${escape(message.text)}</div>`).join('')}</div><form id="ai-chat-form"><textarea name="message" rows="2" maxlength="500" placeholder="試試輸入：京都有哪些景點？" required></textarea><button class="btn btn-primary">送出</button></form></section>` : ''}`;
  const messages = root.querySelector('#ai-chat-messages');
  if (messages) messages.scrollTop = messages.scrollHeight;
}

function render() {
  if (!state.user) app.innerHTML = viewLogin();
  else if (state.screen === 'setup') app.innerHTML = newTripView();
  else if (state.screen === 'explore') app.innerHTML = newExploreView();
  else app.innerHTML = viewDashboard();
  renderChat();
}

async function refreshTrips() { state.trips = await repo.list(); }
function toast(message, isError = false) {
  const node = document.createElement('div');
  node.className = `toast ${isError ? 'error' : ''}`;
  node.textContent = message;
  document.querySelector('#toast-root').append(node);
  setTimeout(() => node.remove(), 3000);
}

function startTrip() {
  state.trip = { id: crypto.randomUUID(), title: '日本京都 5 日遊', destination: '日本京都', daysCount: 5, preferredTransport: 'transit', pacePreference: 'balanced', items: [] };
  state.screen = 'setup';
  render();
}

function createSchedule(trip, selectedSpots) {
  const dailyCounts = new Map();
  return selectedSpots.map((spot, index) => {
    const dayNumber = Math.min(spot.planDay, trip.daysCount);
    const slotIndex = dailyCounts.get(dayNumber) || 0;
    dailyCounts.set(dayNumber, slotIndex + 1);
    const times = [['09:00', '11:00'], ['13:30', '15:00'], ['15:30', '17:00'], ['17:30', '18:30']][slotIndex] || ['09:00', '10:30'];
    return {
      id: crypto.randomUUID(), placeName: spot.name, description: spot.description,
      locationText: spot.locationText, dayNumber, sortOrder: index,
      startTime: times[0], endTime: times[1], aiReason: '京都行程示範安排。',
      priceAmount: null, currency: null, priceSourceUrl: null,
    };
  });
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;

  if (action === 'login') {
    try { state.user = await auth.signIn(); await refreshTrips(); state.screen = 'dashboard'; render(); }
    catch (error) { toast(error.message || 'Google 登入失敗，請重試。', true); }
  } else if (action === 'guest-demo') {
    state.user = { displayName: '示範旅人', isGuestDemo: true };
    await refreshTrips();
    state.screen = 'dashboard';
    render();
  } else if (action === 'logout') {
    if (!state.user.isGuestDemo) await auth.signOut();
    state.user = null; state.screen = 'dashboard'; state.chatOpen = false; render();
  } else if (action === 'home') {
    state.screen = 'dashboard'; state.activeTripId = null; await refreshTrips(); render();
  } else if (action === 'new-trip') {
    startTrip();
  } else if (action === 'back-to-setup') {
    state.screen = 'setup'; render();
  } else if (action === 'toggle-candidate') {
    const name = button.dataset.name;
    if (state.selected.has(name)) state.selected.delete(name); else state.selected.add(name);
    render();
  } else if (action === 'make-schedule') {
    const selectedSpots = state.candidates.filter(spot => state.selected.has(spot.name));
    if (!selectedSpots.length) return;
    state.trip.items = createSchedule(state.trip, selectedSpots);
    try {
      state.trip = await repo.save(state.trip);
      await refreshTrips();
      state.activeTripId = state.trip.id;
      state.screen = 'dashboard';
      render();
      toast('京都示範行程已產生並保存。');
    } catch (error) { toast(error.message || '無法保存示範行程。', true); }
  } else if (action === 'open-trip') {
    state.activeTripId = button.dataset.id; state.screen = 'dashboard'; render();
  } else if (action === 'delete-trip') {
    await repo.remove(button.dataset.id); await refreshTrips(); state.activeTripId = null; render();
  } else if (action === 'open-ai-chat') {
    state.chatOpen = true;
    if (!state.chatMessages.length) state.chatMessages = [{ role: 'model', text: '你好！我是旅遊助理示範。這裡可以試看京都景點與行程的固定回覆。' }];
    renderChat();
  } else if (action === 'close-ai-chat') {
    state.chatOpen = false; renderChat();
  }
});

document.addEventListener('submit', async event => {
  if (event.target.id === 'trip-form') {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.target));
    const days = Number(form.daysCount);
    if (!Number.isInteger(days) || days < 1 || days > 30) { toast('請輸入 1–30 天。', true); return; }
    state.trip.daysCount = days;
    state.trip.title = `日本京都 ${days} 日遊`;
    state.trip.preferredTransport = form.preferredTransport;
    state.trip.pacePreference = form.pacePreference;
    state.candidates = kyotoSpots.map(spot => ({ ...spot }));
    state.selected = new Set();
    state.messages = [
      { role: 'assistant', text: '你好！準備一起探索日本京都。你喜歡寺院、傳統街區，還是自然景觀？' },
      { role: 'user', text: '我想看看寺院、傳統街區和自然景觀。' },
      { role: 'assistant', text: '這裡先準備了幾個京都景點供你挑選。選好後就能在主頁看到簡易行程表。' },
    ];
    state.screen = 'explore';
    render();
  } else if (event.target.id === 'ai-chat-form') {
    event.preventDefault();
    const field = event.target.elements.message;
    const question = field.value.trim();
    if (!question) return;
    state.chatMessages.push({ role: 'user', text: question });
    state.chatMessages.push({ role: 'model', text: '京都示範景點包含清水寺、祇園白川、伏見稻荷大社和嵐山竹林。這是固定展示回覆，不會呼叫 Gemini。' });
    renderChat();
  }
});

if (state.user) { state.screen = 'dashboard'; refreshTrips().then(render); }
render();
