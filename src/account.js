import $ from 'jquery';
import '../assets/scss/style.scss';

window.$ = window.jQuery = $;
await import('./auth.js');

const GUEST_KEY = 'parkly_guest_data_v1';
const CURRENT_VIEW_KEY = 'parkly_current_view_v1';
const emptyData = () => ({ favorites: [], savedPlaces: [], alerts: [], searchHistory: [] });

let session = null;
let localMode = false;
let data = emptyData();
let historyVisible = 6;
let toastTimer = null;

const escapeHtml = (value) => $('<div>').text(value == null ? '' : String(value)).html();
const asArray = (value) => Array.isArray(value) ? value : [];

function readGuestData() {
  try {
    const stored = JSON.parse(localStorage.getItem(GUEST_KEY) || '{}');
    return {
      favorites: asArray(stored.favorites),
      savedPlaces: asArray(stored.savedPlaces),
      alerts: [],
      searchHistory: asArray(stored.searchHistory).slice(0, 20),
    };
  } catch {
    return emptyData();
  }
}

function saveGuestData() {
  localStorage.setItem(GUEST_KEY, JSON.stringify({
    favorites: data.favorites,
    savedPlaces: data.savedPlaces,
    searchHistory: data.searchHistory.slice(0, 20),
  }));
}

function readCurrentView() {
  try {
    const item = JSON.parse(localStorage.getItem(CURRENT_VIEW_KEY) || 'null');
    const lat = Number(item?.lat);
    const lng = Number(item?.lng);
    const validTaiwanCoordinate = Number.isFinite(lat) && Number.isFinite(lng)
      && lat >= 20.5 && lat <= 26.5 && lng >= 118 && lng <= 123;
    if (!item || !validTaiwanCoordinate) {
      localStorage.removeItem(CURRENT_VIEW_KEY);
      return null;
    }
    return { ...item, lat, lng, radius: Number(item.radius) || 0.5 };
  } catch {
    return null;
  }
}

function showToast(message, kind = 'success') {
  clearTimeout(toastTimer);
  $('#toast-message').text(message);
  $('#toast-icon').text(kind === 'error' ? '!' : '✓');
  $('#toast').toggleClass('is-error', kind === 'error').addClass('is-showing');
  toastTimer = setTimeout(() => $('#toast').removeClass('is-showing'), 3000);
}

function radiusLabel(value) {
  const km = Number(value) || 0.5;
  return km < 1 ? `${Math.round(km * 1000)} 公尺` : `${km} 公里`;
}

function searchUrl(item) {
  const query = new URLSearchParams({
    lat: item.latitude ?? item.lat,
    lng: item.longitude ?? item.lng,
    label: item.label || item.name || '已儲存位置',
    radius: item.radius_km ?? item.radius ?? 0.5,
  });
  return `/?${query.toString()}#search`;
}

function favoriteSnapshot(row) {
  return { ...(row?.snapshot || {}), ...row };
}

function emptyState(message, action = '') {
  return `<div class="account-empty account-empty--page"><span aria-hidden="true">P</span><p>${escapeHtml(message)}</p>${action}</div>`;
}

function renderFavorites() {
  $('#favorite-items').html(data.favorites.length ? data.favorites.map((row) => {
    const item = favoriteSnapshot(row);
    const id = row.place_id || item.id;
    const hasLocation = Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng));
    const main = hasLocation
      ? `<a class="account-item__main" href="${searchUrl(item)}">`
      : '<div class="account-item__main">';
    const close = hasLocation ? '</a>' : '</div>';
    return `<article class="account-item">${main}<b>${escapeHtml(item.name || '收藏的停車資訊')}</b><span>${escapeHtml(item.address || item.fare || '停車資料')}</span>${close}<button class="account-item__remove" type="button" data-remove-favorite="${escapeHtml(id)}" aria-label="取消收藏">×</button></article>`;
  }).join('') : emptyState('尚未收藏停車資訊', '<a href="/#search">前往地圖收藏</a>'));
}

function renderSavedPlaces() {
  $('#saved-place-items').html(data.savedPlaces.length ? data.savedPlaces.map((item) => `<article class="account-item"><a class="account-item__main" href="${searchUrl(item)}"><b>${escapeHtml(item.label || '常用地點')}</b><span>${escapeHtml(radiusLabel(item.radius_km ?? item.radius))}範圍</span></a><button class="account-item__remove" type="button" data-remove-saved-place="${escapeHtml(item.id)}" aria-label="刪除常用地點">×</button></article>`).join('') : emptyState('尚未儲存常用地點'));
}

function renderAlerts() {
  $('#alert-items').html(data.alerts.length ? data.alerts.map((item) => `<article class="account-item"><div class="account-item__main"><b>${escapeHtml(item.place_name || '停車資訊')}</b><span>至少 ${escapeHtml(item.min_available)} 格時提醒${item.available != null ? ` · 現在 ${escapeHtml(item.available)} 格` : ''}</span></div><button class="account-item__remove" type="button" data-remove-alert="${escapeHtml(item.id)}" aria-label="刪除提醒">×</button></article>`).join('') : emptyState(localMode ? '登入後即可建立跨裝置空位提醒' : '可從停車卡片建立空位提醒'));
}

function renderHistory() {
  const visible = data.searchHistory.slice(0, historyVisible);
  $('#search-history-items').html(visible.length ? visible.map((item) => `<a class="account-history-item" href="${searchUrl(item)}"><span>⌖</span><div><b>${escapeHtml(item.label || '地圖目前區域')}</b><small>${escapeHtml(radiusLabel(item.radius_km ?? item.radius))} · ${escapeHtml(item.result_count ?? item.resultCount ?? 0)} 筆結果</small></div><time>${escapeHtml(formatDate(item.searched_at || item.searchedAt))}</time></a>`).join('') : emptyState('尚無搜尋紀錄', '<a href="/#search">開始第一次查詢</a>'));
  $('#load-more-history').prop('hidden', historyVisible >= data.searchHistory.length);
}

function formatDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '最近';
  return new Intl.DateTimeFormat('zh-TW', { month: 'numeric', day: 'numeric' }).format(date);
}

function renderAll() {
  $('#favorite-count').text(data.favorites.length);
  $('#saved-place-count').text(data.savedPlaces.length);
  $('#alert-count').text(data.alerts.length);
  $('#history-count').text(data.searchHistory.length);
  $('#favorite-card-count').text(`${data.favorites.length} 筆`);
  $('#place-card-count').text(`${data.savedPlaces.length} 筆`);
  $('#alert-card-count').text(`${data.alerts.length} 筆`);
  renderFavorites();
  renderSavedPlaces();
  renderAlerts();
  renderHistory();

  const view = readCurrentView();
  $('#save-current-place').prop('disabled', !view);
  $('#save-current-hint').text(view ? `${view.label || '地圖目前區域'} · ${radiusLabel(view.radius)}` : '尚無可儲存位置');
  $('#current-place-description').text(view
    ? `目前地圖停在「${view.label || '地圖目前區域'}」，可保存 ${radiusLabel(view.radius)} 的查詢範圍。`
    : '你尚未使用停車地圖，因此沒有位置可保存；先查詢後再回來即可。');
}

async function api(path, options = {}) {
  return window.ParklyAuth.api(path, options);
}

async function refreshRemote({ quiet = false } = {}) {
  if (!session?.user) return;
  try {
    const [favorites, savedPlaces, alerts, searchHistory] = await Promise.all([
      api('/api/favorites'), api('/api/saved-places'), api('/api/alerts'), api('/api/search-history'),
    ]);
    data = { favorites, savedPlaces, alerts, searchHistory };
    historyVisible = 6;
    renderAll();
    $('#sync-status').text(`更新於 ${new Intl.DateTimeFormat('zh-TW', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`);
    if (!quiet) showToast('個人資料已更新');
  } catch (error) {
    if (!quiet) showToast(error.message, 'error');
  }
}

async function mergeGuestData() {
  const guest = readGuestData();
  const count = guest.favorites.length + guest.savedPlaces.length + guest.searchHistory.length;
  if (!count || !session?.user) return;
  try {
    for (const row of guest.favorites) await api('/api/favorites', { method: 'POST', body: JSON.stringify({ parking: favoriteSnapshot(row) }) });
    for (const item of guest.savedPlaces) await api('/api/saved-places', { method: 'POST', body: JSON.stringify({ label: item.label, lat: item.latitude ?? item.lat, lng: item.longitude ?? item.lng, radius: item.radius_km ?? item.radius }) });
    for (const item of [...guest.searchHistory].reverse()) await api('/api/search-history', { method: 'POST', body: JSON.stringify({ label: item.label, lat: item.latitude ?? item.lat, lng: item.longitude ?? item.lng, radius: item.radius_km ?? item.radius, resultCount: item.result_count ?? item.resultCount }) });
    localStorage.removeItem(GUEST_KEY);
    showToast(`已把 ${count} 筆本機資料同步至帳號`);
  } catch (error) {
    console.warn('本機資料保留，稍後可再次同步。', error);
    showToast('部分資料尚未同步，本機副本已保留', 'error');
  }
}

function showDashboard(user = null) {
  $('#account-auth').prop('hidden', true);
  $('#account-dashboard').prop('hidden', false);
  const name = user?.name || (localMode ? '此裝置的 Parkly' : 'Parkly 使用者');
  $('#account-user-name').text(name);
  $('#account-user-email').text(user?.email || (localMode ? '資料只保存在這台瀏覽器' : '訪客帳號'));
  $('#account-user-mode').text(localMode ? '尚未啟用跨裝置同步' : '已啟用雲端同步');
  $('#account-avatar').text((name.trim()[0] || 'P').toUpperCase());
  $('#signout-button').text(localMode ? '登入同步' : '登出');
  $('#sync-status').text(localMode ? '本機保存' : '正在同步');
  renderAll();
}

function showAuth() {
  $('#account-dashboard').prop('hidden', true);
  $('#account-auth').prop('hidden', false);
  const guest = readGuestData();
  const count = guest.favorites.length + guest.savedPlaces.length + guest.searchHistory.length;
  $('#guest-storage-note').text(count ? `這台裝置已有 ${count} 筆資料，登入後會自動合併。` : '目前尚無本機暫存資料');
}

async function updateAccountState({ merge = false } = {}) {
  session = await window.ParklyAuth?.session?.();
  if (session?.user) {
    localMode = false;
    if (merge) await mergeGuestData();
    await refreshRemote({ quiet: true });
    showDashboard(session.user);
  } else if (localMode) {
    data = readGuestData();
    showDashboard();
  } else {
    showAuth();
  }
}

function setAuthView(view) {
  const signup = view === 'signup';
  $('[data-auth-view]').removeClass('is-active').attr('aria-selected', 'false').filter(`[data-auth-view="${view}"]`).addClass('is-active').attr('aria-selected', 'true');
  $('#signin-form').prop('hidden', signup);
  $('#signup-form').prop('hidden', !signup);
  $('#auth-status').text('');
}

async function removeItem(type, id) {
  if (localMode) {
    const key = { favorite: 'favorites', place: 'savedPlaces', alert: 'alerts' }[type];
    data[key] = data[key].filter((item) => String(type === 'favorite' ? (item.place_id || item.id) : item.id) !== String(id));
    saveGuestData();
    renderAll();
    showToast('已從此裝置移除');
    return;
  }
  const path = { favorite: 'favorites', place: 'saved-places', alert: 'alerts' }[type];
  await api(`/api/${path}?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  await refreshRemote({ quiet: true });
  showToast('已移除');
}

function initReportSelect() {
  const $trigger = $('.report-select-trigger');
  const $menu = $('.report-select-menu');
  const close = () => { $menu.prop('hidden', true); $trigger.attr('aria-expanded', 'false'); };
  $trigger.on('click', () => {
    const open = $trigger.attr('aria-expanded') === 'true';
    $menu.prop('hidden', open);
    $trigger.attr('aria-expanded', String(!open));
    if (!open) $menu.find('.is-selected').trigger('focus');
  });
  $menu.on('click', 'button', function () {
    const value = $(this).data('value');
    $('input[name="category"]').val(value);
    $('#report-category-value').text($(this).find('.report-option__label').text());
    $menu.find('button').removeClass('is-selected').attr('aria-selected', 'false');
    $(this).addClass('is-selected').attr('aria-selected', 'true');
    close();
    $trigger.trigger('focus');
  }).on('keydown', 'button', function (event) {
    const $options = $menu.find('button');
    const index = $options.index(this);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      $options.eq((index + (event.key === 'ArrowDown' ? 1 : -1) + $options.length) % $options.length).trigger('focus');
    } else if (event.key === 'Escape') { close(); $trigger.trigger('focus'); }
  });
  $(document).on('click', (event) => { if (!$(event.target).closest('.report-category').length) close(); });
}

function initAccountMotion() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = document.querySelectorAll('.account-page-intro > *, .account-sidebar > *, .account-content > *, .account-auth-page > *');
  targets.forEach((element, index) => {
    element.classList.add('motion-reveal');
    element.style.setProperty('--reveal-delay', `${Math.min(index % 5, 4) * 65}ms`);
  });
  if (reduceMotion || !('IntersectionObserver' in window)) {
    targets.forEach((element) => element.classList.add('is-visible'));
  } else {
    document.documentElement.classList.add('motion-ready');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
        window.setTimeout(() => {
          entry.target.classList.remove('motion-reveal', 'is-visible');
          entry.target.style.removeProperty('--reveal-delay');
        }, 1100);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
    targets.forEach((element) => observer.observe(element));
  }

  document.addEventListener('pointermove', (event) => {
    if (reduceMotion) return;
    const card = event.target.closest?.('.account-data-card, .account-stat-grid article, .account-overview-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  }, { passive: true });
}

$(async function () {
  initAccountMotion();
  $('[data-auth-view]').on('click', function () { setAuthView($(this).data('auth-view')); });
  $('[data-social-auth]').each(function () {
    const provider = $(this).data('social-auth');
    $(this).prop('disabled', !window.ParklyAuth?.providers?.[provider]);
  }).on('click', async function () {
    const provider = $(this).data('social-auth');
    const label = provider === 'guest' ? '訪客空間' : 'Google';
    const $button = $(this).prop('disabled', true);
    $('#auth-status').text(`正在開啟 ${label}…`);
    try {
      await (provider === 'guest' ? window.ParklyAuth.signInAsGuest() : window.ParklyAuth.signInWithGoogle());
      await updateAccountState({ merge: true });
    } catch (error) { $('#auth-status').text(error.message); }
    finally { $button.prop('disabled', false); }
  });

  $('#signin-form').on('submit', async function (event) {
    event.preventDefault();
    const $button = $(this).find('[type="submit"]').prop('disabled', true).text('登入中…');
    try { await window.ParklyAuth.signIn(Object.fromEntries(new FormData(this))); await updateAccountState({ merge: true }); }
    catch (error) { $('#auth-status').text(error.message); }
    finally { $button.prop('disabled', false).text('登入'); }
  });
  $('#signup-form').on('submit', async function (event) {
    event.preventDefault();
    const $button = $(this).find('[type="submit"]').prop('disabled', true).text('建立中…');
    try { await window.ParklyAuth.signUp(Object.fromEntries(new FormData(this))); await updateAccountState({ merge: true }); }
    catch (error) { $('#auth-status').text(error.message); }
    finally { $button.prop('disabled', false).text('建立帳號'); }
  });

  $('#signout-button').on('click', async () => {
    if (localMode) { localMode = false; showAuth(); return; }
    try { await window.ParklyAuth.signOut(); session = null; showAuth(); showToast('已安全登出'); }
    catch (error) { showToast(error.message, 'error'); }
  });
  $('#refresh-account-data').on('click', () => localMode ? (data = readGuestData(), renderAll(), showToast('本機資料已更新')) : refreshRemote());
  $('#save-current-place').on('click', async () => {
    const view = readCurrentView();
    if (!view) { showToast('請先到地圖查詢一個位置', 'error'); return; }
    try {
      if (localMode) {
        const duplicate = data.savedPlaces.find((item) => Math.abs(Number(item.latitude) - view.lat) < 0.0005 && Math.abs(Number(item.longitude) - view.lng) < 0.0005 && Number(item.radius_km) === view.radius);
        if (!duplicate) data.savedPlaces.unshift({ id: crypto.randomUUID(), label: view.label, latitude: view.lat, longitude: view.lng, radius_km: view.radius, created_at: new Date().toISOString() });
        saveGuestData(); renderAll();
      } else {
        await api('/api/saved-places', { method: 'POST', body: JSON.stringify({ label: view.label, lat: view.lat, lng: view.lng, radius: view.radius }) });
        await refreshRemote({ quiet: true });
      }
      showToast('已儲存目前地點');
    } catch (error) { showToast(error.message, 'error'); }
  });

  $('#clear-search-history').on('click', async () => {
    try {
      if (localMode) { data.searchHistory = []; saveGuestData(); }
      else { await api('/api/search-history', { method: 'DELETE' }); data.searchHistory = []; }
      historyVisible = 6; renderAll(); showToast('已清除搜尋紀錄');
    } catch (error) { showToast(error.message, 'error'); }
  });
  $('#load-more-history').on('click', () => { historyVisible += 6; renderHistory(); });

  $(document).on('click', '[data-remove-favorite]', async function () { try { await removeItem('favorite', $(this).data('remove-favorite')); } catch (error) { showToast(error.message, 'error'); } });
  $(document).on('click', '[data-remove-saved-place]', async function () { try { await removeItem('place', $(this).data('remove-saved-place')); } catch (error) { showToast(error.message, 'error'); } });
  $(document).on('click', '[data-remove-alert]', async function () { try { await removeItem('alert', $(this).data('remove-alert')); } catch (error) { showToast(error.message, 'error'); } });

  $('#report-form').on('submit', async function (event) {
    event.preventDefault();
    if (localMode || !session?.user) { showToast('登入後即可送出資料回報', 'error'); return; }
    const $button = $(this).find('[type="submit"]').prop('disabled', true).text('送出中…');
    try { await api('/api/reports', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(this))) }); this.reset(); showToast('感謝回報，我們會進行確認'); }
    catch (error) { showToast(error.message, 'error'); }
    finally { $button.prop('disabled', false).text('送出回報'); }
  });

  initReportSelect();
  if (!window.ParklyAuth?.configured) $('#auth-status').text('登入服務暫時無法使用，請稍後再試。');
  try {
    await updateAccountState({ merge: true });
  } catch (error) {
    console.warn('個人資料初始化失敗。', error);
    showAuth();
    $('#auth-status').text('暫時無法讀取登入狀態，請稍後再試。');
  } finally {
    $('#account-page-loader').prop('hidden', true);
  }
});
