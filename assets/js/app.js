/* global L, jQuery */
(function ($) {
  'use strict';

  const APP_CONFIG = {
    // 正式上線時，請將後端 Proxy 實作成此端點。不要把 TDX Client Secret 放在瀏覽器端。
    apiEndpoint: '/api/parking',
    useLiveApi: true,
    defaultCenter: { lat: 22.7542486, lng: 120.3290950, label: '國立高雄科技大學第一校區' },
    defaultZoom: 14
  };

  const places = {
    '台北': [25.0478, 121.5170], '台北車站': [25.0478, 121.5170], '臺北': [25.0478, 121.5170],
    '新北': [25.0120, 121.4657], '桃園': [24.9537, 121.2258], '新竹': [24.8016, 120.9717],
    '台中': [24.1372, 120.6869], '臺中': [24.1372, 120.6869], '彰化': [24.0756, 120.5440],
    '嘉義': [23.4793, 120.4410], '台南': [22.9971, 120.2123], '臺南': [22.9971, 120.2123],
    '高雄': [22.6273, 120.3014], '高雄車站': [22.6382, 120.3020], '中央公園': [22.6245, 120.3012],
    '左營': [22.6877, 120.2946], '屏東': [22.6697, 120.4862], '宜蘭': [24.7570, 121.7533],
    '花蓮': [23.9911, 121.6112], '台東': [22.7554, 121.1500], '臺東': [22.7554, 121.1500]
  };

  const cityCenters = [
    { code: 'Taipei', name: '臺北市', lat: 25.0375, lng: 121.5637 },
    { code: 'NewTaipei', name: '新北市', lat: 25.0169, lng: 121.4628 },
    { code: 'Taoyuan', name: '桃園市', lat: 24.9937, lng: 121.3010 },
    { code: 'Taichung', name: '臺中市', lat: 24.1477, lng: 120.6736 },
    { code: 'Tainan', name: '臺南市', lat: 22.9997, lng: 120.2270 },
    { code: 'Kaohsiung', name: '高雄市', lat: 22.6273, lng: 120.3014 },
    { code: 'Keelung', name: '基隆市', lat: 25.1276, lng: 121.7392 },
    { code: 'Hsinchu', name: '新竹市', lat: 24.8138, lng: 120.9675 },
    { code: 'HsinchuCounty', name: '新竹縣', lat: 24.8390, lng: 121.0177 },
    { code: 'MiaoliCounty', name: '苗栗縣', lat: 24.5602, lng: 120.8214 },
    { code: 'ChanghuaCounty', name: '彰化縣', lat: 24.0756, lng: 120.5440 },
    { code: 'NantouCounty', name: '南投縣', lat: 23.9609, lng: 120.9719 },
    { code: 'YunlinCounty', name: '雲林縣', lat: 23.7092, lng: 120.4313 },
    { code: 'Chiayi', name: '嘉義市', lat: 23.4801, lng: 120.4491 },
    { code: 'ChiayiCounty', name: '嘉義縣', lat: 23.4518, lng: 120.2555 },
    { code: 'PingtungCounty', name: '屏東縣', lat: 22.5519, lng: 120.5488 },
    { code: 'YilanCounty', name: '宜蘭縣', lat: 24.7021, lng: 121.7378 },
    { code: 'HualienCounty', name: '花蓮縣', lat: 23.9872, lng: 121.6015 },
    { code: 'TaitungCounty', name: '臺東縣', lat: 22.7554, lng: 121.1500 },
    { code: 'PenghuCounty', name: '澎湖縣', lat: 23.5712, lng: 119.5793 },
    { code: 'KinmenCounty', name: '金門縣', lat: 24.4494, lng: 118.3767 },
    { code: 'LienchiangCounty', name: '連江縣', lat: 26.1605, lng: 119.9517 }
  ];

  const placeDirectory = [
    { label: '高雄火車站', detail: '高雄市三民區', lat: 22.6382, lng: 120.3020, city: 'Kaohsiung' },
    { label: '高雄中央公園', detail: '高雄市前金區', lat: 22.6245, lng: 120.3012, city: 'Kaohsiung' },
    { label: '台北車站', detail: '臺北市中正區', lat: 25.0478, lng: 121.5170, city: 'Taipei' },
    { label: '台中市政府', detail: '臺中市西屯區', lat: 24.1618, lng: 120.6466, city: 'Taichung' },
    { label: '台南火車站', detail: '臺南市東區', lat: 22.9971, lng: 120.2123, city: 'Tainan' },
    { label: '桃園火車站', detail: '桃園市桃園區', lat: 24.9892, lng: 121.3140, city: 'Taoyuan' },
    { label: '新竹火車站', detail: '新竹市東區', lat: 24.8016, lng: 120.9717, city: 'Hsinchu' },
    { label: '嘉義火車站', detail: '嘉義市西區', lat: 23.4793, lng: 120.4410, city: 'Chiayi' },
    { label: '屏東火車站', detail: '屏東縣屏東市', lat: 22.6697, lng: 120.4862, city: 'PingtungCounty' },
    { label: '花蓮火車站', detail: '花蓮縣花蓮市', lat: 23.9938, lng: 121.6015, city: 'HualienCounty' }
  ];

  const seedParking = [
    { id: 'KHH001', name: '中央公園地下停車場', type: 'offstreet', address: '高雄市前金區中山一路 11 號', lat: 22.6243, lng: 120.3017, available: 42, total: 320, price: 30, fare: '每小時 30 元', open: '24 小時營業', source: 'TDX 示範資料' },
    { id: 'KHH002', name: '大同醫院停車場', type: 'offstreet', address: '高雄市前金區中華三路 68 號', lat: 22.6268, lng: 120.2968, available: 18, total: 116, price: 30, fare: '每小時 30 元', open: '24 小時營業', source: 'TDX 示範資料' },
    { id: 'KHH003', name: '中正一路路邊停車格', type: 'curb', address: '高雄市新興區中正三路', lat: 22.6302, lng: 120.3073, available: 7, total: 28, price: 20, fare: '每半小時 10 元', open: '08:00–22:00', source: 'TDX 示範資料' },
    { id: 'KHH004', name: '新堀江商圈停車場', type: 'offstreet', address: '高雄市新興區五福二路 198 號', lat: 22.6234, lng: 120.3050, available: 3, total: 85, price: 40, fare: '每小時 40 元', open: '10:00–02:00', source: 'TDX 示範資料' },
    { id: 'KHH005', name: '民生二路路邊停車格', type: 'curb', address: '高雄市前金區民生二路', lat: 22.6248, lng: 120.2948, available: 0, total: 19, price: 20, fare: '每半小時 10 元', open: '08:00–20:00', source: 'TDX 示範資料' },
    { id: 'KHH006', name: '高雄文學館停車場', type: 'offstreet', address: '高雄市前金區民生二路 39 號', lat: 22.6259, lng: 120.2992, available: null, total: 48, price: 25, fare: '每小時 25 元', open: '07:00–23:00', source: 'TDX 示範資料' },
    { id: 'KHH007', name: '六合夜市公有停車場', type: 'offstreet', address: '高雄市新興區六合二路', lat: 22.6321, lng: 120.3004, available: 29, total: 132, price: 30, fare: '每小時 30 元', open: '24 小時營業', source: 'TDX 示範資料' },
    { id: 'KHH008', name: '青年一路路邊停車格', type: 'curb', address: '高雄市苓雅區青年一路', lat: 22.6201, lng: 120.3094, available: 12, total: 35, price: 20, fare: '每半小時 10 元', open: '08:00–22:00', source: 'TDX 示範資料' }
  ];

  let currentCenter = { ...APP_CONFIG.defaultCenter };
  let recenterTarget = { ...APP_CONFIG.defaultCenter };
  let currentData = [];
  let filteredData = [];
  let map = null;
  let homeDemoMap = null;
  const basemapStates = new WeakMap();
  let homeDemoMarkers = [];
  let userMarker = null;
  let radiusCircle = null;
  let markers = [];
  let selectedId = null;
  let currentType = 'all';
  let toastTimer = null;
  let parkingAbortController = null;
  let requestSequence = 0;
  let mapFetchTimer = null;
  let ignoreMapZoomUntil = 0;
  let suggestionTimer = null;
  let activeSuggestionIndex = -1;
  let visibleSuggestions = [];
  let accountSession = null;
  let accountData = { favorites: [], savedPlaces: [], alerts: [], searchHistory: [] };
  const GUEST_DATA_KEY = 'parkly_guest_data_v1';
  const CURRENT_VIEW_KEY = 'parkly_current_view_v1';
  const favoriteIds = new Set();
  const parkingResponseCache = new Map();
  const citySnapshotCache = new Map();

  const escapeHtml = (text) => $('<div>').text(text == null ? '' : String(text)).html();
  const isTaiwanCoordinate = (lat, lng) => Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
    && Number(lat) >= 20.5 && Number(lat) <= 26.5 && Number(lng) >= 118 && Number(lng) <= 123;

  function readGuestData() {
    try {
      const stored = JSON.parse(localStorage.getItem(GUEST_DATA_KEY) || '{}');
      return {
        favorites: Array.isArray(stored.favorites) ? stored.favorites : [],
        savedPlaces: Array.isArray(stored.savedPlaces) ? stored.savedPlaces : [],
        alerts: [],
        searchHistory: Array.isArray(stored.searchHistory) ? stored.searchHistory.slice(0, 20) : []
      };
    } catch {
      return { favorites: [], savedPlaces: [], alerts: [], searchHistory: [] };
    }
  }

  function saveGuestData() {
    localStorage.setItem(GUEST_DATA_KEY, JSON.stringify({
      favorites: accountData.favorites,
      savedPlaces: accountData.savedPlaces,
      searchHistory: accountData.searchHistory.slice(0, 20)
    }));
  }

  function rememberCurrentView() {
    if (!isTaiwanCoordinate(currentCenter.lat, currentCenter.lng)) return;
    localStorage.setItem(CURRENT_VIEW_KEY, JSON.stringify({
      label: currentCenter.label || '地圖目前區域', lat: currentCenter.lat, lng: currentCenter.lng,
      radius: selectedRadiusKm(), savedAt: new Date().toISOString()
    }));
  }

  function hasDetailedAddress(address) {
    const value = String(address || '').trim();
    if (!value || value === '地址資料未提供' || value === '路邊停車路段') return false;
    return !/^[A-Za-z\s]+(?:City|County)?$/i.test(value);
  }

  function distanceKm(lat1, lon1, lat2, lon2) {
    const rad = (v) => v * Math.PI / 180;
    const earth = 6371;
    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return earth * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function inferCityCode(lat, lng) {
    return cityCenters.reduce((nearest, city) => {
      const distance = distanceKm(lat, lng, city.lat, city.lng);
      return !nearest || distance < nearest.distance ? { ...city, distance } : nearest;
    }, null);
  }

  function normalizeSearchText(value) {
    return String(value || '').trim().toLocaleLowerCase('zh-Hant-TW').replace(/臺/g, '台').replace(/[\s　-]/g, '');
  }

  function parkingCacheKey() {
    const city = inferCityCode(currentCenter.lat, currentCenter.lng)?.code || 'Kaohsiung';
    return [city, Number(currentCenter.lat).toFixed(3), Number(currentCenter.lng).toFixed(3), selectedRadiusKm()].join('|');
  }

  function formatDistance(km) {
    return km < 1 ? `${Math.round(km * 1000)} 公尺` : `${km.toFixed(1)} 公里`;
  }

  function showToast(message, kind = 'success') {
    clearTimeout(toastTimer);
    $('#toast-message').text(message);
    $('#toast-icon').text(kind === 'error' ? '!' : '✓');
    $('#toast').addClass('is-showing');
    toastTimer = setTimeout(() => $('#toast').removeClass('is-showing'), 2800);
  }

  function setLoading(isLoading) {
    const $btn = $('#locate-btn');
    $btn.prop('disabled', isLoading).toggleClass('is-loading', isLoading);
    $btn.find('span').text(isLoading ? '定位中…' : '取得目前位置');
  }

  function setMapFetchStatus(isLoading, message = '正在更新此區域…') {
    $('#map-fetch-text').text(message);
    $('#map-fetch-status').prop('hidden', !isLoading);
    $('#results-panel').attr('aria-busy', String(isLoading));
  }

  function closeCustomSelects(exceptMenu = null) {
    $('.custom-select__menu.is-open').each(function () {
      if (exceptMenu && this === exceptMenu) return;
      $(this).removeClass('is-open').prop('hidden', true);
    });
    $('.custom-select__trigger[aria-expanded="true"]').attr('aria-expanded', 'false');
  }

  function positionCustomMenu($trigger, $menu) {
    const rect = $trigger[0].getBoundingClientRect();
    const width = Math.max(rect.width, 148);
    const left = Math.max(10, Math.min(rect.left, window.innerWidth - width - 10));
    $menu.css({ top: `${rect.bottom + 8}px`, left: `${left}px`, width: `${width}px` });
  }

  function enhanceSelect($select) {
    if ($select.data('enhanced')) return;
    const $wrap = $select.closest('.select-wrap').addClass('is-enhanced');
    const menuId = `${$select.attr('id')}-menu`;
    const $trigger = $(`<button class="custom-select__trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="${menuId}"><span></span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg></button>`);
    const $menu = $(`<div class="custom-select__menu" id="${menuId}" role="listbox" tabindex="-1" hidden></div>`).appendTo('body');

    $select.find('option').each(function () {
      $('<button class="custom-select__option" type="button" role="option"></button>')
        .attr('data-value', this.value)
        .text($(this).text())
        .append('<span aria-hidden="true">✓</span>')
        .appendTo($menu);
    });

    const update = () => {
      const value = $select.val();
      const label = $select.find('option:selected').text();
      $trigger.find('span:first').text(label);
      $menu.find('.custom-select__option').each(function () {
        const selected = $(this).data('value') === value;
        $(this).toggleClass('is-selected', selected).attr('aria-selected', String(selected));
      });
    };

    const open = () => {
      closeCustomSelects($menu[0]);
      positionCustomMenu($trigger, $menu);
      $menu.prop('hidden', false).addClass('is-open');
      $trigger.attr('aria-expanded', 'true');
    };

    const close = () => {
      $menu.removeClass('is-open').prop('hidden', true);
      $trigger.attr('aria-expanded', 'false');
    };

    $trigger.on('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      $menu.hasClass('is-open') ? close() : open();
    }).on('keydown', function (event) {
      if (['ArrowDown', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        open();
        ($menu.find('.is-selected')[0] || $menu.find('.custom-select__option')[0])?.focus();
      }
    });

    $menu.on('click', '.custom-select__option', function () {
      $select.val($(this).data('value')).trigger('change');
      update();
      close();
      $trigger.trigger('focus');
    }).on('keydown', '.custom-select__option', function (event) {
      const $options = $menu.find('.custom-select__option');
      const index = $options.index(this);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        $options.eq((index + (event.key === 'ArrowDown' ? 1 : -1) + $options.length) % $options.length).trigger('focus');
      } else if (event.key === 'Escape') {
        close();
        $trigger.trigger('focus');
      }
    });

    $select.data('enhanced', true).attr('tabindex', '-1').attr('aria-hidden', 'true').after($trigger).on('change', update);
    $wrap.on('click', (event) => event.stopPropagation());
    update();
  }

  function enhanceSelects() {
    $('.select-wrap select').each(function () { enhanceSelect($(this)); });
    $(document).on('click', () => closeCustomSelects());
    $(window).on('resize scroll', () => closeCustomSelects());
  }

  const OPENFREEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
  let cleanBasemapStylePromise = null;

  function cleanOpenFreeMapStyle(sourceStyle) {
    const style = typeof structuredClone === 'function'
      ? structuredClone(sourceStyle)
      : JSON.parse(JSON.stringify(sourceStyle));
    const chineseRoadName = ['coalesce', ['get', 'name:nonlatin'], ['get', 'name']];
    const removableSourceLayers = new Set(['building', 'poi', 'aerodrome_label']);
    const usefulPlaceLabels = new Set([
      'label_town',
      'label_state',
      'label_city',
      'label_city_capital',
      'label_country_1',
      'label_country_2',
      'label_country_3'
    ]);

    style.name = 'Parkly clean roads';
    style.layers = (style.layers || []).filter((layer) => {
      const sourceLayer = String(layer['source-layer'] || '').toLowerCase();
      const id = String(layer.id || '').toLowerCase();
      if (layer.type === 'fill-extrusion') return false;
      if (removableSourceLayers.has(sourceLayer)) return false;
      if (id.includes('one_way_arrow') || id.includes('shield')) return false;
      if (layer.type === 'symbol' && !['transportation_name', 'place'].includes(sourceLayer)) return false;
      if (sourceLayer === 'place' && !usefulPlaceLabels.has(id)) return false;
      return true;
    }).map((layer) => {
      const sourceLayer = String(layer['source-layer'] || '').toLowerCase();
      if (layer.type === 'symbol' && ['transportation_name', 'place'].includes(sourceLayer)) {
        return {
          ...layer,
          layout: {
            ...(layer.layout || {}),
            'text-field': chineseRoadName
          }
        };
      }
      return layer;
    });
    return style;
  }

  async function loadCleanBasemapStyle() {
    if (!cleanBasemapStylePromise) {
      cleanBasemapStylePromise = fetch(OPENFREEMAP_STYLE_URL, { cache: 'force-cache' })
        .then((response) => {
          if (!response.ok) throw new Error(`OpenFreeMap style ${response.status}`);
          return response.json();
        })
        .then(cleanOpenFreeMapStyle)
        .catch((error) => {
          cleanBasemapStylePromise = null;
          throw error;
        });
    }
    const style = await cleanBasemapStylePromise;
    return typeof structuredClone === 'function'
      ? structuredClone(style)
      : JSON.parse(JSON.stringify(style));
  }

  function addRasterBasemap(targetMap, state) {
    if (!targetMap || state.rasterLayer) return state.rasterLayer;
    state.rasterLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
      className: 'simplified-road-tiles',
      maxNativeZoom: 19,
      maxZoom: 21,
      crossOrigin: true
    }).addTo(targetMap);
    return state.rasterLayer;
  }

  async function addSimplifiedBasemap(targetMap = map) {
    if (!targetMap) return null;
    const existingState = basemapStates.get(targetMap);
    if (existingState?.promise) return existingState.promise;

    const state = { vectorLayer: null, rasterLayer: null, ready: false, promise: null };
    basemapStates.set(targetMap, state);
    state.promise = Promise.all([
      window.loadMaplibreLayer(),
      loadCleanBasemapStyle()
    ]).then(([maplibreGL, style]) => new Promise((resolve, reject) => {
      let settled = false;
      const vectorLayer = maplibreGL({
        style,
        interactive: false,
        attributionControl: true,
        pitch: 0,
        bearing: 0,
        maxPitch: 0
      }).addTo(targetMap);
      const vectorMap = vectorLayer.getMaplibreMap();
      const finish = () => {
        if (settled) return;
        settled = true;
        state.vectorLayer = vectorLayer;
        state.ready = true;
        const mapElement = targetMap.getContainer();
        mapElement.dataset.basemap = 'openfreemap-clean-roads';
        resolve(vectorLayer);
      };
      const fail = (event) => {
        if (settled) return;
        settled = true;
        try { targetMap.removeLayer(vectorLayer); } catch (error) { /* ignore cleanup errors */ }
        reject(event?.error || new Error('OpenFreeMap vector layer failed'));
      };
      vectorMap.once('load', finish);
      vectorMap.once('error', fail);
      window.setTimeout(() => {
        if (vectorMap.loaded()) finish();
        else fail(new Error('OpenFreeMap vector layer timed out'));
      }, 12000);
    })).catch((error) => {
      console.warn('Clean vector basemap unavailable; using raster fallback.', error);
      const mapElement = targetMap.getContainer();
      mapElement.dataset.basemap = 'openstreetmap-fallback';
      state.ready = true;
      return addRasterBasemap(targetMap, state);
    });
    return state.promise;
  }

  function selectedRadiusKm() {
    return Math.max(0.3, Math.min(2, Number($('#radius-select').val()) || 0.5));
  }

  function radiusLabel(value) {
    const radius = Number(value) || 1;
    return radius < 1 ? `${Math.round(radius * 1000)} 公尺` : `${radius} 公里`;
  }

  function updateRadiusCircle({ fit = false } = {}) {
    if (!map || typeof L === 'undefined') return;
    const center = [currentCenter.lat, currentCenter.lng];
    const radiusMeters = selectedRadiusKm() * 1000;
    if (!radiusCircle) {
      radiusCircle = L.circle(center, {
        radius: radiusMeters,
        color: '#168d78',
        weight: 2,
        opacity: 0.78,
        fillColor: '#31c6a4',
        fillOpacity: 0.08,
        dashArray: '7 7',
        interactive: false
      }).addTo(map);
    } else {
      radiusCircle.setLatLng(center).setRadius(radiusMeters);
    }
    const mapElement = document.querySelector('#map');
    if (mapElement) {
      mapElement.dataset.radiusKm = String(selectedRadiusKm());
      mapElement.dataset.centerLat = Number(currentCenter.lat).toFixed(6);
      mapElement.dataset.centerLng = Number(currentCenter.lng).toFixed(6);
      mapElement.setAttribute('aria-label', `停車位置地圖，以目前中心顯示 ${selectedRadiusKm()} 公里範圍`);
    }
    if (fit) {
      ignoreMapZoomUntil = Date.now() + 1800;
      map.fitBounds(radiusCircle.getBounds(), { animate: true, padding: [42, 42], maxZoom: 20 });
    }
  }

  function ensureMap() {
    if (map || typeof L === 'undefined') return;
    map = L.map('map', {
      zoomControl: true,
      scrollWheelZoom: 'center',
      minZoom: 6,
      maxZoom: 21
    }).setView([currentCenter.lat, currentCenter.lng], APP_CONFIG.defaultZoom);
    addSimplifiedBasemap();
    updateRadiusCircle();
    userMarker = L.marker([currentCenter.lat, currentCenter.lng], {
      icon: L.divIcon({ className: 'user-marker', iconSize: [18, 18], iconAnchor: [9, 9] })
    }).addTo(map).bindTooltip(escapeHtml(currentCenter.label), { direction: 'top', offset: [0, -10] });
    map.zoomControl.setPosition('bottomright');
    map.on('dragend', scheduleMapAreaRefresh);
    map.on('zoomend', () => {
      document.querySelector('#map')?.setAttribute('data-zoom', String(map.getZoom()));
      if (filteredData.length) renderMarkers(filteredData);
      if (Date.now() >= ignoreMapZoomUntil) scheduleMapAreaRefresh();
    });
    map.on('popupopen', (event) => {
      bindMapPopupActions(event.popup);
      refreshOpenPopupLayout();
    });
    map.on('resize', syncPopupViewport);
  }

  function syncPopupViewport() {
    if (!map) return;
    const mapHeight = map.getContainer()?.clientHeight || 0;
    if (mapHeight) document.documentElement.style.setProperty('--map-popup-max-height', `${Math.max(180, mapHeight - 48)}px`);
  }

  function refreshOpenPopupLayout() {
    requestAnimationFrame(() => {
      syncPopupViewport();
      const popup = map?._popup;
      popup?.update?.();
      popup?._adjustPan?.();
    });
  }

  function bindMapPopupActions(popup) {
    const $popup = $(popup?.getElement?.());
    if (!$popup.length) return;
    $popup.find('[data-favorite-id]').off('click.parkly').on('click.parkly', function (event) {
      event.preventDefault();
      event.stopPropagation();
      toggleFavorite($(this).data('favorite-id'));
    });
    $popup.find('[data-nav-id]').off('click.parkly').on('click.parkly', function (event) {
      event.preventDefault();
      event.stopPropagation();
      navigateTo($(this).data('nav-id'));
    });
  }

  function stabilizeSearchMap() {
    if (!map || $('[data-page="search"]').prop('hidden')) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      map.invalidateSize({ animate: false, pan: false });
      syncPopupViewport();
      const state = basemapStates.get(map);
      if (!state?.vectorLayer && !state?.rasterLayer) addSimplifiedBasemap(map);
    }));
  }

  function scheduleMapAreaRefresh() {
    if (!map) return;
    clearTimeout(mapFetchTimer);
    setMapFetchStatus(true, '移動完成，正在更新此區域…');
    mapFetchTimer = setTimeout(() => {
      const center = map.getCenter();
      currentCenter = { lat: center.lat, lng: center.lng, label: '地圖目前區域' };
      rememberCurrentView();
      updateRadiusCircle();
      selectedId = null;
      refreshParking({ reason: 'map' });
    }, 220);
  }

  function setCenter(lat, lng, label, zoom = APP_CONFIG.defaultZoom) {
    currentCenter = { lat: Number(lat), lng: Number(lng), label: label || '搜尋位置' };
    rememberCurrentView();
    recenterTarget = { ...currentCenter };
    ensureMap();
    if (map) {
      ignoreMapZoomUntil = Date.now() + 900;
      map.setView([currentCenter.lat, currentCenter.lng], zoom, { animate: true });
      updateRadiusCircle({ fit: true });
      if (userMarker) map.removeLayer(userMarker);
      userMarker = L.marker([currentCenter.lat, currentCenter.lng], {
        icon: L.divIcon({ className: 'user-marker', iconSize: [18, 18], iconAnchor: [9, 9] })
      }).addTo(map).bindTooltip(escapeHtml(currentCenter.label), { direction: 'top', offset: [0, -10] });
    }
    refreshParking({ reason: 'location' });
  }

  async function fetchLiveParking({ signal } = {}) {
    const cacheKey = parkingCacheKey();
    const cached = parkingResponseCache.get(cacheKey);
    if (cached && Date.now() - cached.savedAt < 300000) return { ...cached.payload, fromCache: true };
    const city = inferCityCode(currentCenter.lat, currentCenter.lng);
    const url = new URL(APP_CONFIG.apiEndpoint, window.location.origin);
    // PostGIS 直接查詢目前地圖中心與半徑；三位小數快取格約 100 公尺。
    url.searchParams.set('lat', Number(currentCenter.lat).toFixed(4));
    url.searchParams.set('lon', Number(currentCenter.lng).toFixed(4));
    url.searchParams.set('radius', String(selectedRadiusKm()));
    url.searchParams.set('type', 'all');
    if (city) url.searchParams.set('city', city.code);
    const response = await fetch(url.toString(), { headers: { Accept: 'application/json' }, signal });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || `API ${response.status}`);
    const result = {
      data: Array.isArray(payload) ? payload : (payload.data || []),
      meta: Array.isArray(payload) ? {} : (payload.meta || {})
    };
    parkingResponseCache.set(cacheKey, { savedAt: Date.now(), payload: result });
    if (parkingResponseCache.size > 24) parkingResponseCache.delete(parkingResponseCache.keys().next().value);
    return result;
  }

  async function fetchCitySnapshot(cityCode) {
    if (citySnapshotCache.has(cityCode)) return citySnapshotCache.get(cityCode);
    const response = await fetch(`/data/parking/${encodeURIComponent(cityCode)}.json`, {
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error(`快取資料 ${response.status}`);
    const payload = await response.json();
    const result = {
      data: Array.isArray(payload.data) ? payload.data : [],
      meta: payload.meta || {}
    };
    citySnapshotCache.set(cityCode, result);
    return result;
  }

  function mergeParkingData(snapshotData, liveData) {
    const merged = new Map((snapshotData || []).map((item) => [item.id, item]));
    (liveData || []).forEach((item) => {
      const cached = merged.get(item.id);
      merged.set(item.id, cached ? { ...cached, ...item } : item);
    });
    return [...merged.values()];
  }

  function createDemoData() {
    // 將高雄示範點依目前搜尋中心平移，讓全台任一搜尋位置都可預覽完整互動。
    const latShift = currentCenter.lat - APP_CONFIG.defaultCenter.lat;
    const lngShift = currentCenter.lng - APP_CONFIG.defaultCenter.lng;
    return seedParking.map((item, index) => {
      const lat = item.lat + latShift + (index % 2 ? 0.00035 : 0);
      const lng = item.lng + lngShift + (index % 3 ? 0 : -0.0003);
      return { ...item, id: `${item.id}-${currentCenter.lat.toFixed(3)}`, lat, lng, distance: distanceKm(currentCenter.lat, currentCenter.lng, lat, lng) };
    });
  }

  async function refreshParking({ reason = 'manual' } = {}) {
    const sequence = ++requestSequence;
    if (parkingAbortController) parkingAbortController.abort();
    parkingAbortController = new AbortController();
    setMapFetchStatus(true, reason === 'map' ? '正在更新此區域…' : '正在載入停車資訊…');
    let data;
    let snapshotData = [];
    try {
      const city = inferCityCode(currentCenter.lat, currentCenter.lng);
      if (city) {
        const snapshot = await fetchCitySnapshot(city.code);
        if (sequence !== requestSequence) return;
        snapshotData = snapshot.data;
        data = snapshotData;
        $('#data-status').attr('title', `${city.name} Firebase 快取已載入，背景更新即時車位`).find('span:last').text(`${city.name}快取`);
      }
      if (APP_CONFIG.useLiveApi) {
        const live = await fetchLiveParking({ signal: parkingAbortController.signal });
        if (sequence !== requestSequence) return;
        // Neon 已經用 PostGIS 依地圖中心與半徑完成範圍查詢；直接採用結果，
        // 避免再合併整個縣市快取而一次繪製數千個無關標記。
        data = live.meta?.storage === 'neon'
          ? live.data
          : mergeParkingData(snapshotData, live.data);
        const cityName = live.meta.cityName || '全台';
        const sourceLabel = live.meta.source?.includes('政府') ? `${cityName}政府＋TDX` : `TDX ${cityName}`;
        $('#data-status').attr('title', `${sourceLabel}資料已連線｜全台 22 縣市`).find('span:last').text(sourceLabel);
      } else {
        data = createDemoData();
        $('#data-status').attr('title', '目前使用展示資料').find('span:last').text('展示資料');
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
      console.warn('Parking API unavailable, using cached data.', error);
      data = snapshotData.length ? snapshotData : createDemoData();
      const hasSnapshot = snapshotData.length > 0;
      $('#data-status').attr('title', hasSnapshot ? '即時資料暫時無法更新，目前使用全台快取' : 'TDX 與快取皆無法連線，目前使用展示資料').find('span:last').text(hasSnapshot ? '快取資料' : '展示資料');
      if (!hasSnapshot) showToast(`停車資料暫時無法連線：${error.message}`, 'error');
    } finally {
      if (sequence === requestSequence) setMapFetchStatus(false);
    }
    if (sequence !== requestSequence) return;
    currentData = (data || []).map((item) => ({
      ...item,
      distance: distanceKm(currentCenter.lat, currentCenter.lng, item.lat, item.lng)
    }));
    applyFilters();
    if (reason !== 'map') recordSearchHistory(reason);
  }

  function recommendationScore(item) {
    const radius = selectedRadiusKm();
    const distanceScore = Math.max(0, 1 - (Number(item.distance) || radius) / radius) * 38;
    const available = Number(item.available);
    const total = Number(item.total);
    const availabilityRatio = Number.isFinite(available) && total > 0
      ? Math.max(0, Math.min(1, available / total))
      : (Number.isFinite(available) && available > 0 ? Math.min(1, available / 20) : 0.15);
    const availabilityScore = availabilityRatio * 47;
    const price = Number(item.price);
    const priceScore = Number.isFinite(price) ? Math.max(0, 12 - Math.min(price, 120) / 10) : 3;
    const freshness = item.updatedAt && Date.now() - new Date(item.updatedAt).getTime() < 60 * 60 * 1000 ? 3 : 0;
    return Math.round(distanceScore + availabilityScore + priceScore + freshness);
  }

  function applyFilters() {
    const radius = Number($('#radius-select').val());
    const onlyAvailable = $('#available-only').is(':checked');
    const sort = $('#sort-select').val();
    let result = currentData.filter((item) => (currentType === 'all' || item.type === currentType) && item.distance <= radius && (!onlyAvailable || Number(item.available) > 0))
      .map((item) => ({ ...item, recommendationScore: recommendationScore(item) }));
    result.sort((a, b) => {
      if (sort === 'smart') return b.recommendationScore - a.recommendationScore || a.distance - b.distance;
      if (sort === 'available') return (b.available ?? -1) - (a.available ?? -1);
      if (sort === 'price') return (a.price ?? 9999) - (b.price ?? 9999);
      return a.distance - b.distance;
    });
    filteredData = result;
    renderList(result);
    renderMarkers(result);
    $('#result-count').text(`${result.length} 筆`);
    $('#search-summary').html(`${escapeHtml(currentCenter.label)}附近，共找到 <strong>${result.length}</strong> 個停車選擇`);
    $('#empty-state').prop('hidden', result.length > 0);
  }

  function availabilityState(item) {
    if (item.type === 'curb' && item.spotLevel) {
      if (item.available == null) return { cls: 'full', text: '即時狀態未知', number: '未知' };
      if (Number(item.available) > 0) return { cls: '', text: '目前沒有車輛', number: '可停' };
      return { cls: 'full', text: '目前車格有車', number: '已占用' };
    }
    if (item.available == null) return { cls: 'full', text: '無資料', number: '—' };
    if (item.available <= 0) return { cls: 'full', text: '目前已滿', number: '已滿' };
    if (item.available <= 5) return { cls: 'low', text: `共 ${item.total || '—'} 格`, number: item.available };
    return { cls: '', text: `共 ${item.total || '—'} 格`, number: item.available };
  }

  function curbOccupancyClass(item) {
    if (item.type !== 'curb' || item.available == null) return 'status-unknown';
    return Number(item.available) > 0 ? 'status-available' : 'status-occupied';
  }

  function renderList(data) {
    const cards = data.map((item, index) => {
      const state = availabilityState(item);
      const addressMarkup = hasDetailedAddress(item.address) ? `<p class="parking-address">${escapeHtml(item.address)}</p>` : '';
      const smartBadge = $('#sort-select').val() === 'smart' && index < 3 ? `<span class="smart-badge">智慧推薦 ${item.recommendationScore}</span>` : '';
      return `<article class="parking-card${selectedId === item.id ? ' is-selected' : ''}" data-id="${escapeHtml(item.id)}" tabindex="0" aria-label="${escapeHtml(item.name)}，${escapeHtml(state.number)}">
        <div class="parking-top">
          <div><span class="parking-kind ${item.type === 'curb' ? 'curb' : ''}">${item.type === 'curb' ? '路邊停車' : '停車場'}</span>${smartBadge}<h3>${escapeHtml(item.name)}</h3>${addressMarkup}</div>
          <div class="availability ${state.cls}"><b>${escapeHtml(state.number)}</b><span>${escapeHtml(state.text)}</span></div>
        </div>
        <div class="parking-meta">
          <div class="meta-item"><span>距離</span><strong>${formatDistance(item.distance)}</strong></div>
          <div class="meta-item meta-item--fare"><span>費率</span><strong>${escapeHtml(item.fare || '依現場公告')}</strong></div>
          <div class="parking-actions">
            <button class="card-action favorite-action${favoriteIds.has(String(item.id)) ? ' is-active' : ''}" type="button" data-favorite-id="${escapeHtml(item.id)}" aria-label="${favoriteIds.has(String(item.id)) ? '取消收藏' : '收藏'} ${escapeHtml(item.name)}" title="收藏"><span>♥</span></button>
            <button class="card-action alert-action" type="button" data-alert-id="${escapeHtml(item.id)}" aria-label="建立 ${escapeHtml(item.name)} 空位提醒" title="空位提醒"><span>鈴</span></button>
            <button class="nav-button" type="button" data-nav-id="${escapeHtml(item.id)}" aria-label="導航到 ${escapeHtml(item.name)}"><svg viewBox="0 0 24 24"><path d="m3 11 18-8-8 18-2-8-8-2Z"/></svg></button>
          </div>
        </div>
      </article>`;
    }).join('');
    $('#parking-list').html(cards);
  }

  function popupHtml(item) {
    const state = availabilityState(item);
    const isCurb = item.type === 'curb';
    const addressMarkup = hasDetailedAddress(item.address) ? `<p class="map-popup__address">${escapeHtml(item.address)}</p>` : '';
    return `<article class="map-popup">
      <header class="map-popup__header">
        <span class="map-popup__kind ${isCurb ? 'is-curb' : 'is-offstreet'}"><i>${isCurb ? '' : 'P'}</i>${isCurb ? '路邊停車' : '停車場'}</span>
        <h4>${escapeHtml(item.name)}</h4>
        ${addressMarkup}
      </header>
      <div class="map-popup__availability ${state.cls}">
        <div><strong>${escapeHtml(state.number)}</strong><span>${isCurb && item.spotLevel ? '車格狀態' : (item.available == null ? '空位資料' : '剩餘車格')}</span></div>
        <div><strong>${escapeHtml(item.total ?? '—')}</strong><span>總車格數</span></div>
        <div><strong>${escapeHtml(formatDistance(item.distance))}</strong><span>距離</span></div>
      </div>
      <section class="map-popup__fare"><span>收費方式</span><p>${escapeHtml(item.fare || '依現場公告')}</p></section>
      <section class="map-popup__insights"><button type="button" data-insights-id="${escapeHtml(item.id)}">查看空位趨勢</button><div class="insights-content" aria-live="polite"></div></section>
      <div class="map-popup__foot"><span>${escapeHtml(item.open || '營業時間依現場公告')}</span><div><button class="map-popup-save${favoriteIds.has(String(item.id)) ? ' is-active' : ''}" type="button" data-favorite-id="${escapeHtml(item.id)}">${favoriteIds.has(String(item.id)) ? '已收藏' : '收藏'}</button><button class="map-popup-nav" type="button" data-nav-id="${escapeHtml(item.id)}">開始導航</button></div></div>
    </article>`;
  }

  function groupMarkers(data, zoom) {
    if (zoom >= 15) return data.map((item) => ({ items: [item], lat: item.lat, lng: item.lng }));
    const cellSize = zoom <= 11 ? 110 : zoom === 12 ? 90 : zoom === 13 ? 72 : 58;
    const buckets = new Map();
    data.forEach((item) => {
      const point = map.project([item.lat, item.lng], zoom);
      const key = `${Math.floor(point.x / cellSize)}:${Math.floor(point.y / cellSize)}`;
      const bucket = buckets.get(key) || { items: [], latTotal: 0, lngTotal: 0 };
      bucket.items.push(item);
      bucket.latTotal += Number(item.lat);
      bucket.lngTotal += Number(item.lng);
      buckets.set(key, bucket);
    });
    return [...buckets.values()].map((bucket) => ({
      items: bucket.items,
      lat: bucket.latTotal / bucket.items.length,
      lng: bucket.lngTotal / bucket.items.length
    }));
  }

  function createParkingMarker(item) {
    const state = availabilityState(item);
    const isCurb = item.type === 'curb';
    const occupancyClass = isCurb ? curbOccupancyClass(item) : '';
    const icon = L.divIcon({
      className: `parking-marker parking-marker--${isCurb ? 'curb' : 'offstreet'} ${state.cls} ${occupancyClass}`,
      html: isCurb ? '<span aria-hidden="true"></span>' : '<span aria-hidden="true">P</span>',
      iconSize: isCurb ? [18, 18] : [38, 38],
      iconAnchor: isCurb ? [9, 9] : [19, 19],
      popupAnchor: isCurb ? [0, -12] : [0, -21]
    });
    const marker = L.marker([item.lat, item.lng], { icon, zIndexOffset: isCurb ? 0 : 200 }).addTo(map);
    marker.bindPopup(popupHtml(item), {
      className: 'parking-detail-popup',
      maxWidth: 380,
      minWidth: 300,
      autoPanPadding: [32, 32]
    });
    marker.on('click', () => selectParking(item.id, false));
    marker.parkingId = item.id;
    return marker;
  }

  function createClusterMarker(group) {
    const count = group.items.length;
    const size = count >= 100 ? 58 : count >= 10 ? 52 : 46;
    const icon = L.divIcon({
      className: 'parking-cluster',
      html: `<span>${count}</span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });
    const marker = L.marker([group.lat, group.lng], { icon, zIndexOffset: 400 }).addTo(map);
    marker.bindTooltip(`此區域共 ${count} 個停車資訊`, { direction: 'top', offset: [0, -size / 2] });
    marker.on('click', () => {
      const nextZoom = Math.min(20, Math.max(15, map.getZoom() + 2));
      const bounds = L.latLngBounds(group.items.map((item) => [item.lat, item.lng]));
      ignoreMapZoomUntil = Date.now() + 1200;
      if (bounds.isValid() && !bounds.getNorthEast().equals(bounds.getSouthWest())) {
        map.fitBounds(bounds, { animate: true, padding: [70, 70], maxZoom: nextZoom });
      } else {
        map.setView([group.lat, group.lng], nextZoom, { animate: true });
      }
    });
    return marker;
  }

  function renderMarkers(data) {
    ensureMap();
    if (!map) return;
    markers.forEach((marker) => map.removeLayer(marker));
    markers = groupMarkers(data, map.getZoom()).map((group) => (
      group.items.length > 1 ? createClusterMarker(group) : createParkingMarker(group.items[0])
    ));
  }

  function selectParking(id, pan = true) {
    selectedId = id;
    $('.parking-card').removeClass('is-selected').filter(`[data-id="${CSS.escape(id)}"]`).addClass('is-selected');
    const item = currentData.find((entry) => entry.id === id);
    if (item && map && pan) {
      ignoreMapZoomUntil = Date.now() + 900;
      let opened = false;
      const openSelectedPopup = () => {
        if (opened) return;
        const marker = markers.find((entry) => entry.parkingId === id);
        if (marker) {
          opened = true;
          marker.openPopup();
        }
      };
      map.once('moveend', openSelectedPopup);
      map.setView([item.lat, item.lng], Math.max(map.getZoom(), 16), { animate: true });
      setTimeout(openSelectedPopup, 450);
    }
  }

  function navigateTo(id) {
    const item = currentData.find((entry) => entry.id === id);
    if (!item) return;
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}&travelmode=driving`, '_blank', 'noopener');
  }

  async function parklyApi(path, options = {}) {
    if (!window.ParklyAuth?.configured) throw new Error('Neon Auth 尚未設定');
    return window.ParklyAuth.api(path, options);
  }

  async function recordSearchHistory(reason) {
    if (!['manual', 'location', 'radius', 'initial'].includes(reason)) return;
    if (!isTaiwanCoordinate(currentCenter.lat, currentCenter.lng)) return;
    rememberCurrentView();
    if (!accountSession?.user) {
      const key = `${Number(currentCenter.lat).toFixed(4)}|${Number(currentCenter.lng).toFixed(4)}|${selectedRadiusKm()}`;
      const entry = {
        id: key, label: currentCenter.label, latitude: currentCenter.lat, longitude: currentCenter.lng,
        radius_km: selectedRadiusKm(), result_count: filteredData.length, searched_at: new Date().toISOString()
      };
      accountData.searchHistory = [entry, ...accountData.searchHistory.filter((item) => String(item.id) !== key)].slice(0, 20);
      saveGuestData();
      return;
    }
    try {
      const entry = await parklyApi('/api/search-history', {
        method: 'POST',
        body: JSON.stringify({
          label: currentCenter.label,
          lat: currentCenter.lat,
          lng: currentCenter.lng,
          radius: selectedRadiusKm(),
          resultCount: filteredData.length
        })
      });
      accountData.searchHistory = [entry, ...accountData.searchHistory.filter((item) => item.id !== entry.id)].slice(0, 20);
      renderAccountData();
    } catch (error) {
      console.warn('搜尋紀錄暫時無法同步。', error);
    }
  }

  async function loadParkingInsights(button, placeId) {
    const $button = $(button);
    const $section = $button.closest('.map-popup__insights');
    const $content = $section.find('.insights-content');
    if ($button.data('loading')) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    $button.data('loading', true).prop('disabled', true).attr('aria-expanded', 'true').text('分析中…');
    $section.addClass('is-expanded');
    $content.html('<div class="insights-loading"><span></span><div><b>正在整理近 7 日空位</b><small>比較平均、最高空位與目前狀態</small></div></div>');
    refreshOpenPopupLayout();
    try {
      const response = await fetch(`/api/parking/insights?id=${encodeURIComponent(placeId)}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller.signal,
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || `API ${response.status}`);
      const insight = payload.data || payload;
      const confidence = { high: '高', medium: '中', low: '初步' }[insight.confidence] || '初步';
      const sampleCount = Number(insight.sampleCount) || 0;
      const range = sampleCount > 0
        ? `<div class="insights-metrics"><span><b>${escapeHtml(insight.averageAvailable ?? '—')}</b>平均空位</span><span><b>${escapeHtml(insight.maximumAvailable ?? '—')}</b>最高空位</span><span><b>${escapeHtml(insight.sampleCount)}</b>筆紀錄</span></div>`
        : '<div class="insights-empty"><b>尚無可分析的空位紀錄</b><p>此停車點目前沒有足夠的歷史樣本；系統會持續累積，之後才會產生趨勢。</p></div>';
      const hourly = Array.isArray(insight.hourly) ? insight.hourly.filter((row) => Number(row.samples) > 0) : [];
      const maximum = Math.max(1, ...hourly.map((row) => Number(row.average_available ?? row.averageAvailable) || 0));
      const chart = sampleCount > 0 && hourly.length
        ? `<div class="insights-chart" aria-label="各時段平均空位">${hourly.map((row) => {
          const hour = Number(row.hour) || 0;
          const average = Number(row.average_available ?? row.averageAvailable) || 0;
          const height = Math.max(8, Math.round((average / maximum) * 100));
          return `<span title="${escapeHtml(`${String(hour).padStart(2, '0')}:00，平均 ${average} 格`)}"><i style="height:${height}%"></i><small>${String(hour).padStart(2, '0')}</small></span>`;
        }).join('')}</div>`
        : '';
      const heading = sampleCount > 0 ? '近 7 日空位趨勢' : '空位趨勢尚在累積';
      $content.html(`<div class="insights-result"><strong>${heading}</strong><p>用歷史空位協助判斷較適合前往的時段，不代表預約或保證車位。</p></div>${range}${chart}<p class="insights-advice is-${escapeHtml(insight.level)}">${escapeHtml(insight.recommendation)}</p><small>${sampleCount > 0 ? `${confidence}信心度 · 依近 7 日已蒐集資料分析` : '目前僅能顯示資料來源狀態'}</small>`);
      $button.prop('disabled', false).text('重新整理趨勢');
      refreshOpenPopupLayout();
      window.setTimeout(() => {
        const popupBody = $section.closest('.map-popup').get(0);
        if (popupBody) popupBody.scrollTo({ top: $section.get(0)?.offsetTop || 0, behavior: 'smooth' });
      }, 80);
    } catch (error) {
      const message = error.name === 'AbortError' ? '分析逾時，請稍後再試。' : error.message;
      $content.html(`<div class="insights-empty is-error"><b>目前無法載入趨勢</b><p>${escapeHtml(message)}</p></div>`);
      $button.prop('disabled', false).text('重新載入趨勢');
      refreshOpenPopupLayout();
    } finally {
      clearTimeout(timeout);
      $button.data('loading', false);
    }
  }

  function setRadiusSelection(value) {
    const allowed = ['0.3', '0.5', '1', '2'];
    const normalized = allowed.includes(String(Number(value))) ? String(Number(value)) : '0.5';
    const $select = $('#radius-select').val(normalized);
    const label = $select.find('option:selected').text();
    $select.next('.custom-select__trigger').find('span:first').text(label);
    $(`#radius-select-menu .custom-select__option`).each(function () {
      const selected = String($(this).data('value')) === normalized;
      $(this).toggleClass('is-selected', selected).attr('aria-selected', String(selected));
    });
  }

  function setAccountDialog(open) {
    $('#account-dialog').prop('hidden', !open).toggleClass('is-open', open);
    $('body').toggleClass('account-dialog-open', open);
    if (open) setTimeout(() => $('#account-dialog .account-close').trigger('focus'), 40);
  }

  function setAuthView(view) {
    const signup = view === 'signup';
    $('[data-auth-view]').removeClass('is-active').attr('aria-selected', 'false')
      .filter(`[data-auth-view="${view}"]`).addClass('is-active').attr('aria-selected', 'true');
    $('#signin-form').prop('hidden', signup);
    $('#signup-form').prop('hidden', !signup);
    $('#auth-status').text('');
  }

  function favoriteSnapshot(row) {
    const snapshot = row?.snapshot && typeof row.snapshot === 'object' ? row.snapshot : {};
    return { ...snapshot, ...Object.fromEntries(Object.entries(row || {}).filter(([, value]) => value != null)) };
  }

  function renderAccountData() {
    favoriteIds.clear();
    accountData.favorites.forEach((row) => favoriteIds.add(String(row.place_id || row.id || '')));
    $('#favorite-count').text(`${accountData.favorites.length} 筆`);
    $('#saved-place-count').text(`${accountData.savedPlaces.length} 筆`);
    $('#alert-count').text(`${accountData.alerts.length} 筆`);

    $('#favorite-items').html(accountData.favorites.length ? accountData.favorites.map((row) => {
      const item = favoriteSnapshot(row);
      const id = row.place_id || item.id;
      return `<article class="account-item"><button class="account-item__main" type="button" data-open-favorite="${escapeHtml(id)}"><b>${escapeHtml(item.name || '收藏的停車資訊')}</b><span>${escapeHtml(item.address || item.fare || '點一下在地圖查看')}</span></button><button class="account-item__remove" type="button" data-remove-favorite="${escapeHtml(id)}" aria-label="取消收藏">×</button></article>`;
    }).join('') : '<p class="account-empty">尚未收藏停車資訊。</p>');

    $('#saved-place-items').html(accountData.savedPlaces.length ? accountData.savedPlaces.map((item) => `<article class="account-item"><button class="account-item__main" type="button" data-open-saved-place="${escapeHtml(item.id)}"><b>${escapeHtml(item.label)}</b><span>${escapeHtml(`${radiusLabel(item.radius_km)}範圍`)}</span></button><button class="account-item__remove" type="button" data-remove-saved-place="${escapeHtml(item.id)}" aria-label="刪除常用地點">×</button></article>`).join('') : '<p class="account-empty">尚未儲存常用地點。</p>');

    $('#alert-items').html(accountData.alerts.length ? accountData.alerts.map((item) => `<article class="account-item"><div class="account-item__main"><b>${escapeHtml(item.place_name || '停車資訊')}</b><span>剩餘至少 ${escapeHtml(item.min_available)} 格時提醒${item.available != null ? ` · 現在 ${escapeHtml(item.available)} 格` : ''}</span></div><button class="account-item__remove" type="button" data-remove-alert="${escapeHtml(item.id)}" aria-label="刪除空位提醒">×</button></article>`).join('') : '<p class="account-empty">可從停車卡片建立空位提醒。</p>');
    $('#search-history-items').html(accountData.searchHistory.length ? accountData.searchHistory.map((item) => `<article class="account-item"><button class="account-item__main" type="button" data-open-search-history="${escapeHtml(item.id)}"><b>${escapeHtml(item.label)}</b><span>${escapeHtml(`${radiusLabel(item.radius_km)} · ${item.result_count} 筆結果`)}</span></button></article>`).join('') : '<p class="account-empty">尚無搜尋紀錄。</p>');
    if (filteredData.length) { renderList(filteredData); renderMarkers(filteredData); }
  }

  async function refreshAccountData({ quiet = false } = {}) {
    if (!accountSession) return;
    try {
      const [favorites, savedPlaces, alerts, searchHistory] = await Promise.all([
        parklyApi('/api/favorites'), parklyApi('/api/saved-places'), parklyApi('/api/alerts'), parklyApi('/api/search-history')
      ]);
      accountData = { favorites, savedPlaces, alerts, searchHistory };
      renderAccountData();
      if (!quiet) showToast('個人停車資料已更新');
    } catch (error) {
      if (!quiet) showToast(error.message, 'error');
    }
  }

  async function updateAccountState({ open = false } = {}) {
    accountSession = await window.ParklyAuth?.session?.();
    const user = accountSession?.user;
    $('#account-auth').prop('hidden', Boolean(user));
    $('#account-dashboard').prop('hidden', !user);
    $('#account-button, #mobile-account-button').toggleClass('is-signed-in', Boolean(user));
    if (user) {
      $('#account-user-name').text(user.name || 'Parkly 使用者');
      $('#account-user-email').text(user.email || '');
      await refreshAccountData({ quiet: true });
    } else {
      accountData = readGuestData();
      renderAccountData();
    }
    if (open) setAccountDialog(true);
  }

  async function toggleFavorite(id) {
    const item = currentData.find((entry) => String(entry.id) === String(id));
    if (!accountSession?.user) {
      showToast('請先登入後再收藏停車資訊', 'error');
      setTimeout(() => { window.location.href = '/account.html?signin=1'; }, 450);
      return;
    }
    try {
      if (favoriteIds.has(String(id))) {
        await parklyApi(`/api/favorites?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        showToast('已取消收藏');
      } else {
        if (!item) throw new Error('找不到這筆停車資訊');
        await parklyApi('/api/favorites', { method: 'POST', body: JSON.stringify({ parking: item }) });
        showToast('已加入收藏');
      }
      await refreshAccountData({ quiet: true });
    } catch (error) { showToast(error.message, 'error'); }
  }

  async function createAvailabilityAlert(id) {
    const item = currentData.find((entry) => String(entry.id) === String(id));
    if (!accountSession?.user) {
      showToast('請先登入後再設定空位提醒', 'error');
      setTimeout(() => { window.location.href = '/account.html?signin=1'; }, 450);
      return;
    }
    if (!item) return;
    try {
      await parklyApi('/api/alerts', { method: 'POST', body: JSON.stringify({ placeId: item.id, name: item.name, minAvailable: 1 }) });
      await refreshAccountData({ quiet: true });
      showToast('已設定「有 1 格空位」提醒');
    } catch (error) { showToast(error.message, 'error'); }
  }

  function initAccountUI() {
    $(document).on('click', '[data-account-close]', () => setAccountDialog(false));
    $(document).on('keydown', (event) => { if (event.key === 'Escape' && $('#account-dialog').hasClass('is-open')) setAccountDialog(false); });
    $('[data-auth-view]').on('click', function () { setAuthView($(this).data('auth-view')); });
    $('[data-social-auth]').each(function () {
      const provider = $(this).data('social-auth');
      $(this).prop('disabled', !window.ParklyAuth?.providers?.[provider]);
    }).on('click', async function () {
      const provider = $(this).data('social-auth');
      const label = provider === 'guest' ? '訪客模式' : 'Google';
      const $button = $(this).prop('disabled', true);
      $('#auth-status').text(`正在開啟 ${label} 登入…`);
      try {
        await (provider === 'guest' ? window.ParklyAuth.signInAsGuest() : window.ParklyAuth.signInWithGoogle());
        await updateAccountState();
        $('#auth-status').text('登入成功');
        showToast(`已使用 ${label} 登入`);
      } catch (error) {
        $('#auth-status').text(error.message);
      } finally {
        $button.prop('disabled', !window.ParklyAuth?.providers?.[provider]);
      }
    });

    $('#signin-form').on('submit', async function (event) {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(this));
      const $submit = $(this).find('button[type="submit"]').prop('disabled', true).text('登入中…');
      try {
        await window.ParklyAuth.signIn(values);
        $('#auth-status').text('登入成功');
        await updateAccountState();
        showToast('歡迎回到 Parkly');
      } catch (error) { $('#auth-status').text(error.message); }
      finally { $submit.prop('disabled', false).text('登入'); }
    });

    $('#signup-form').on('submit', async function (event) {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(this));
      const $submit = $(this).find('button[type="submit"]').prop('disabled', true).text('建立中…');
      try {
        await window.ParklyAuth.signUp(values);
        $('#auth-status').text('帳號建立完成');
        await updateAccountState();
        showToast('Parkly 帳號已建立');
      } catch (error) { $('#auth-status').text(error.message); }
      finally { $submit.prop('disabled', false).text('建立帳號'); }
    });

    $('#signout-button').on('click', async () => {
      try { await window.ParklyAuth.signOut(); await updateAccountState(); showToast('已安全登出'); }
      catch (error) { showToast(error.message, 'error'); }
    });
    $('#refresh-account-data').on('click', () => refreshAccountData());
    $('#clear-search-history').on('click', async () => {
      try {
        await parklyApi('/api/search-history', { method: 'DELETE' });
        accountData.searchHistory = [];
        renderAccountData();
        showToast('已清除搜尋紀錄');
      } catch (error) { showToast(error.message, 'error'); }
    });
    $('#save-current-place').on('click', async () => {
      try {
        await parklyApi('/api/saved-places', { method: 'POST', body: JSON.stringify({ label: currentCenter.label, lat: currentCenter.lat, lng: currentCenter.lng, radius: selectedRadiusKm() }) });
        await refreshAccountData({ quiet: true }); showToast('已儲存目前地點');
      } catch (error) { showToast(error.message, 'error'); }
    });
    $('#report-form').on('submit', async function (event) {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(this));
      try {
        await parklyApi('/api/reports', { method: 'POST', body: JSON.stringify({ ...values, placeId: selectedId }) });
        this.reset(); showToast('感謝回報，我們會進行確認');
      } catch (error) { showToast(error.message, 'error'); }
    });

    $(document).on('click', '[data-favorite-id]', function (event) { event.stopPropagation(); toggleFavorite($(this).data('favorite-id')); });
    $(document).on('click', '[data-alert-id]', function (event) { event.stopPropagation(); createAvailabilityAlert($(this).data('alert-id')); });
    $(document).on('click', '[data-remove-favorite]', async function () { await parklyApi(`/api/favorites?id=${encodeURIComponent($(this).data('remove-favorite'))}`, { method: 'DELETE' }); await refreshAccountData({ quiet: true }); });
    $(document).on('click', '[data-remove-saved-place]', async function () { await parklyApi(`/api/saved-places?id=${encodeURIComponent($(this).data('remove-saved-place'))}`, { method: 'DELETE' }); await refreshAccountData({ quiet: true }); });
    $(document).on('click', '[data-remove-alert]', async function () { await parklyApi(`/api/alerts?id=${encodeURIComponent($(this).data('remove-alert'))}`, { method: 'DELETE' }); await refreshAccountData({ quiet: true }); });
    $(document).on('click', '[data-insights-id]', function (event) {
      event.preventDefault();
      event.stopPropagation();
      loadParkingInsights(this, $(this).data('insights-id'));
    });
    $(document).on('click', '[data-open-saved-place]', function () {
      const item = accountData.savedPlaces.find((entry) => String(entry.id) === String($(this).data('open-saved-place')));
      if (!item) return; setRadiusSelection(item.radius_km); setAccountDialog(false); showPage('search'); setCenter(item.latitude, item.longitude, item.label, 15);
    });
    $(document).on('click', '[data-open-search-history]', function () {
      const item = accountData.searchHistory.find((entry) => String(entry.id) === String($(this).data('open-search-history')));
      if (!item) return; setRadiusSelection(item.radius_km); setAccountDialog(false); showPage('search'); setCenter(item.latitude, item.longitude, item.label, 15);
    });
    $(document).on('click', '[data-open-favorite]', function () {
      const row = accountData.favorites.find((entry) => String(entry.place_id) === String($(this).data('open-favorite')));
      const item = favoriteSnapshot(row); if (!item.lat || !item.lng) return;
      setAccountDialog(false); showPage('search'); setCenter(item.lat, item.lng, item.name, 17);
    });

    if (!window.ParklyAuth?.configured) $('#auth-status').text('本機尚未設定 VITE_NEON_AUTH_URL');
    updateAccountState();
  }

  function locateUser() {
    if (!navigator.geolocation) {
      showToast('此瀏覽器不支援定位，請改用地址搜尋', 'error');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition((position) => {
      setLoading(false);
      $('#location-input').val('目前位置').trigger('input');
      setCenter(position.coords.latitude, position.coords.longitude, '目前位置', 16);
      showToast('已取得目前位置並更新附近車位');
    }, (error) => {
      setLoading(false);
      const message = error.code === 1 ? '定位權限未開啟，請允許定位或手動輸入地址' : '暫時無法取得位置，請改用地址搜尋';
      showToast(message, 'error');
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }

  function localSearchSuggestions(query) {
    const normalized = normalizeSearchText(query);
    if (!normalized) return [];
    const directory = [
      ...placeDirectory.map((item) => ({ ...item, kind: '地標' })),
      ...cityCenters.map((item) => ({ label: item.name, detail: '縣市中心', lat: item.lat, lng: item.lng, city: item.code, kind: '行政區' })),
      ...currentData.map((item) => ({ label: item.name, detail: item.address || '停車資訊', lat: item.lat, lng: item.lng, kind: item.type === 'curb' ? '路邊停車' : '停車場', parkingId: item.id }))
    ];
    const seen = new Set();
    return directory.filter((item) => {
      const matched = normalizeSearchText(`${item.label}${item.detail}`).includes(normalized);
      const key = `${normalizeSearchText(item.label)}|${Number(item.lat).toFixed(4)}|${Number(item.lng).toFixed(4)}`;
      if (!matched || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 8);
  }

  function hideSuggestions() {
    activeSuggestionIndex = -1;
    visibleSuggestions = [];
    $('#location-suggestions').prop('hidden', true).empty();
    $('#location-input').attr('aria-expanded', 'false').removeAttr('aria-activedescendant');
  }

  function renderSuggestions(items) {
    visibleSuggestions = items;
    if (!items.length) {
      hideSuggestions();
      return;
    }
    const markup = items.map((item, index) => `<button class="search-suggestion" id="location-suggestion-${index}" type="button" role="option" data-suggestion-index="${index}" aria-selected="false"><span class="search-suggestion__icon ${item.kind === '停車場' ? 'is-parking' : ''}">${item.kind === '停車場' ? 'P' : '⌖'}</span><span class="search-suggestion__copy"><strong>${escapeHtml(item.label)}</strong><small>${escapeHtml(item.detail || item.kind)}</small></span><em>${escapeHtml(item.kind)}</em></button>`).join('');
    $('#location-suggestions').html(markup).prop('hidden', false);
    $('#location-input').attr('aria-expanded', 'true');
  }

  function setActiveSuggestion(index) {
    if (!visibleSuggestions.length) return;
    activeSuggestionIndex = (index + visibleSuggestions.length) % visibleSuggestions.length;
    const $options = $('.search-suggestion');
    $options.removeClass('is-active').attr('aria-selected', 'false');
    const $active = $options.eq(activeSuggestionIndex).addClass('is-active').attr('aria-selected', 'true');
    $('#location-input').attr('aria-activedescendant', $active.attr('id'));
    $active.get(0)?.scrollIntoView({ block: 'nearest' });
  }

  function chooseSuggestion(index) {
    const item = visibleSuggestions[index];
    if (!item) return;
    $('#location-input').val(item.label);
    $('#clear-search').prop('hidden', false);
    hideSuggestions();
    setCenter(item.lat, item.lng, item.label, 15);
    showToast(`已移動到「${item.label}」附近`);
  }

  function queueSuggestions(query) {
    clearTimeout(suggestionTimer);
    const normalized = String(query || '').trim();
    if (normalized.length < 2) {
      hideSuggestions();
      return;
    }
    suggestionTimer = setTimeout(() => renderSuggestions(localSearchSuggestions(normalized)), 80);
  }

  async function geocode(query) {
    const local = localSearchSuggestions(query)[0];
    if (local) return { lat: local.lat, lng: local.lng, label: local.label };
    const matchedKey = Object.keys(places).find((key) => query.includes(key));
    if (matchedKey) return { lat: places[matchedKey][0], lng: places[matchedKey][1], label: query };
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=tw&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, { headers: { 'Accept-Language': 'zh-TW' } });
    if (!response.ok) throw new Error('Geocoding failed');
    const result = await response.json();
    if (!result.length) throw new Error('No result');
    return { lat: Number(result[0].lat), lng: Number(result[0].lon), label: result[0].display_name.split(',').slice(0, 2).join('，') };
  }

  async function searchLocation(query) {
    const normalized = String(query || '').trim();
    if (!normalized) {
      $('#location-input').trigger('focus');
      showToast('請輸入地址、地標或行政區', 'error');
      return;
    }
    $('.search-submit').prop('disabled', true).text('搜尋中…');
    hideSuggestions();
    try {
      const result = await geocode(normalized);
      setCenter(result.lat, result.lng, result.label, 15);
      showToast(`已移動到「${normalized}」附近`);
    } catch (error) {
      showToast('找不到這個地點，請輸入更完整的台灣地址', 'error');
    } finally {
      $('.search-submit').prop('disabled', false).text('搜尋');
    }
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function updateHomeDemoMap(example) {
    const canvas = document.querySelector('#feature-demo-map-canvas');
    if (!canvas || typeof L === 'undefined') return;
    if (!homeDemoMap) {
      homeDemoMap = L.map(canvas, {
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        tap: false
      }).setView(example.center, example.zoom);
      addSimplifiedBasemap(homeDemoMap);
      document.querySelector('#feature-search-demo')?.classList.add('has-live-map');
    }
    homeDemoMap.invalidateSize({ pan: false });
    homeDemoMap.flyTo(example.center, example.zoom, { animate: true, duration: .7 });
    homeDemoMarkers.forEach((marker) => homeDemoMap.removeLayer(marker));
    homeDemoMarkers = example.parkings.map((position, index) => L.marker(position, {
      interactive: false,
      icon: L.divIcon({ className: `demo-live-pin demo-live-pin--${index + 1}`, html: '<span>P</span>', iconSize: [30, 30], iconAnchor: [15, 15] })
    }).addTo(homeDemoMap));
    homeDemoMarkers.push(L.marker(example.user, {
      interactive: false,
      icon: L.divIcon({ className: 'demo-live-user', iconSize: [14, 14], iconAnchor: [7, 7] })
    }).addTo(homeDemoMap));
  }

  async function startHomeFeatureDemo() {
    const demo = document.querySelector('#feature-search-demo');
    if (!demo || demo.dataset.started === 'true') return;
    demo.dataset.started = 'true';
    const query = demo.querySelector('#feature-demo-query');
    const name = demo.querySelector('#feature-demo-result-name');
    const spaces = demo.querySelector('#feature-demo-result-spaces');
    const distance = demo.querySelector('#feature-demo-result-distance');
    const district = demo.querySelector('#feature-demo-district');
    const roadA = demo.querySelector('#feature-demo-road-a');
    const roadB = demo.querySelector('#feature-demo-road-b');
    const roadC = demo.querySelector('#feature-demo-road-c');
    const examples = [
      { scene: 'taipei', query: '台北車站', name: '台北車站地下停車場', spaces: '28', distance: '180m', district: '台北車站周邊', roads: ['忠孝西路', '館前路', '市民大道'], center: [25.0478, 121.5170], user: [25.0473, 121.5165], zoom: 15, parkings: [[25.0483, 121.5156], [25.0465, 121.5148], [25.0480, 121.5190]] },
      { scene: 'kaohsiung', query: '高雄中央公園', name: '中央公園地下停車場', spaces: '42', distance: '260m', district: '中央公園周邊', roads: ['中山一路', '五福二路', '民生一路'], center: [22.6245, 120.3012], user: [22.6248, 120.3010], zoom: 15, parkings: [[22.6243, 120.3017], [22.6262, 120.2991], [22.6229, 120.3038]] },
      { scene: 'taichung', query: '台中市政府', name: '市政公園停車場', spaces: '16', distance: '320m', district: '市政府周邊', roads: ['臺灣大道', '惠中路', '市政北一路'], center: [24.1618, 120.6466], user: [24.1613, 120.6461], zoom: 15, parkings: [[24.1602, 120.6461], [24.1632, 120.6432], [24.1590, 120.6494]] }
    ];

    const applyExample = (example) => {
      demo.dataset.scene = example.scene;
      name.textContent = example.name;
      spaces.textContent = example.spaces;
      distance.textContent = example.distance;
      district.textContent = example.district;
      [roadA, roadB, roadC].forEach((label, labelIndex) => { label.textContent = example.roads[labelIndex]; });
      updateHomeDemoMap(example);
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const example = examples[0];
      query.textContent = example.query;
      applyExample(example);
      demo.classList.add('is-results');
      return;
    }

    let index = 0;
    while (document.documentElement.contains(demo)) {
      const example = examples[index % examples.length];
      demo.classList.remove('is-results', 'is-searching');
      query.textContent = '';
      await wait(550);
      for (const character of example.query) {
        query.textContent += character;
        await wait(115);
      }
      await wait(420);
      demo.classList.add('is-searching');
      await wait(360);
      applyExample(example);
      demo.classList.add('is-results');
      demo.classList.remove('is-searching');
      await wait(2700);
      demo.classList.remove('is-results');
      await wait(650);
      index += 1;
    }
  }

  function initInterfaceMotion() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const header = document.querySelector('.site-header');
    const revealTargets = document.querySelectorAll([
      '.hero-copy > *', '.hero-visual', '.section-heading', '.feature-card',
      '.steps-grid > li', '.site-footer .footer-grid > div'
    ].join(','));

    revealTargets.forEach((element, index) => {
      element.classList.add('motion-reveal');
      element.style.setProperty('--reveal-delay', `${Math.min(index % 5, 4) * 70}ms`);
    });

    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealTargets.forEach((element) => element.classList.add('is-visible'));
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
      }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
      revealTargets.forEach((element) => observer.observe(element));
    }

    let scrollFrame = 0;
    const updateScrollEffects = () => {
      scrollFrame = 0;
      const scrollTop = window.scrollY || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      document.documentElement.style.setProperty('--page-progress', String(Math.min(1, scrollTop / max)));
      header?.classList.toggle('is-scrolled', scrollTop > 18);
    };
    window.addEventListener('scroll', () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollEffects);
    }, { passive: true });
    updateScrollEffects();

    if (!reduceMotion) {
      const heroVisual = document.querySelector('.hero-visual');
      heroVisual?.addEventListener('pointermove', (event) => {
        const rect = heroVisual.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        heroVisual.style.setProperty('--parallax-x', `${x * 14}px`);
        heroVisual.style.setProperty('--parallax-y', `${y * 14}px`);
      });
      heroVisual?.addEventListener('pointerleave', () => {
        heroVisual.style.setProperty('--parallax-x', '0px');
        heroVisual.style.setProperty('--parallax-y', '0px');
      });
      document.addEventListener('pointermove', (event) => {
        const card = event.target.closest?.('.feature-card, .parking-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
        card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
      }, { passive: true });
    }
  }

  function showPage(pageName, options = {}) {
    const name = pageName === 'search' ? 'search' : 'home';
    $('.page').prop('hidden', true).removeClass('is-active');
    $(`[data-page="${name}"]`).prop('hidden', false).addClass('is-active');
    $('[data-page-link]').removeClass('is-active').filter(`[data-page-link="${name}"]`).addClass('is-active');
    $('#mobile-nav').prop('hidden', true);
    $('#menu-toggle').attr('aria-expanded', 'false');
    if (!options.keepScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'search') {
      setTimeout(() => {
        ensureMap();
        stabilizeSearchMap();
        if (!currentData.length) refreshParking({ reason: 'initial' });
      }, 80);
    }
    $('.site-footer').toggle(name === 'home');
  }

  $(function () {
    enhanceSelects();
    initAccountUI();
    startHomeFeatureDemo();
    initInterfaceMotion();
    $(document).on('click', '[data-page-link]', function (event) {
      const page = $(this).data('page-link');
      if (page) {
        event.preventDefault();
        history.pushState(null, '', `#${page}`);
        showPage(page);
      }
    });

    window.addEventListener('popstate', () => showPage(location.hash.replace('#', ''), { keepScroll: true }));
    window.addEventListener('pageshow', () => {
      if (location.hash === '#search') stabilizeSearchMap();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && location.hash === '#search') stabilizeSearchMap();
    });
    showPage(location.hash === '#search' ? 'search' : 'home', { keepScroll: true });

    const sharedLocation = new URLSearchParams(location.search);
    const sharedLat = Number(sharedLocation.get('lat'));
    const sharedLng = Number(sharedLocation.get('lng'));
    if (sharedLocation.has('lat') && sharedLocation.has('lng') && isTaiwanCoordinate(sharedLat, sharedLng)) {
      setRadiusSelection(sharedLocation.get('radius') || '0.5');
      setTimeout(() => setCenter(sharedLat, sharedLng, sharedLocation.get('label') || '已儲存位置', 16), 100);
      history.replaceState(null, '', '#search');
    }

    $('#menu-toggle').on('click', function () {
      const expanded = $(this).attr('aria-expanded') === 'true';
      $(this).attr('aria-expanded', String(!expanded));
      $('#mobile-nav').prop('hidden', expanded);
    });

    $('#hero-locate').on('click', function () {
      history.pushState(null, '', '#search');
      showPage('search');
      setTimeout(locateUser, 150);
    });
    $('#locate-btn').on('click', locateUser);
    $('#map-recenter').on('click', () => setCenter(recenterTarget.lat, recenterTarget.lng, recenterTarget.label, 15));

    $('#location-input').on('input', function () {
      $('#clear-search').prop('hidden', !this.value);
      queueSuggestions(this.value);
    }).on('focus', function () {
      if (this.value.trim().length >= 2) renderSuggestions(localSearchSuggestions(this.value));
    }).on('keydown', function (event) {
      if (event.key === 'ArrowDown' && visibleSuggestions.length) {
        event.preventDefault();
        setActiveSuggestion(activeSuggestionIndex + 1);
      } else if (event.key === 'ArrowUp' && visibleSuggestions.length) {
        event.preventDefault();
        setActiveSuggestion(activeSuggestionIndex - 1);
      } else if (event.key === 'Enter' && activeSuggestionIndex >= 0) {
        event.preventDefault();
        chooseSuggestion(activeSuggestionIndex);
      } else if (event.key === 'Escape') {
        hideSuggestions();
      }
    });
    $('#clear-search').on('click', function () { hideSuggestions(); $('#location-input').val('').trigger('input').trigger('focus'); });
    $('#location-form').on('submit', function (event) { event.preventDefault(); searchLocation($('#location-input').val()); });
    $(document).on('click', '[data-suggestion-index]', function (event) {
      event.stopPropagation();
      chooseSuggestion(Number($(this).data('suggestion-index')));
    });
    $(document).on('click', function (event) {
      if (!$(event.target).closest('.search-combobox').length) hideSuggestions();
    });

    $(document).on('click', '.filter-chip', function () {
      $('.filter-chip[data-filter="type"]').removeClass('is-active');
      $(this).addClass('is-active');
      currentType = $(this).data('value');
      applyFilters();
    });
    $('#radius-select').on('change', () => {
      ensureMap();
      if (map) {
        const center = map.getCenter();
        currentCenter = { lat: center.lat, lng: center.lng, label: '地圖目前區域' };
        rememberCurrentView();
        selectedId = null;
        updateRadiusCircle({ fit: true });
      }
      applyFilters();
      refreshParking({ reason: 'radius' });
    });
    $('#available-only, #sort-select').on('change', applyFilters);

    $(document).on('click', '.parking-card', function (event) {
      if ($(event.target).closest('.parking-actions').length) return;
      selectParking($(this).data('id'));
    });
    $(document).on('keydown', '.parking-card', function (event) {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectParking($(this).data('id')); }
    });
    $(document).on('click', '.nav-button', function (event) { event.stopPropagation(); navigateTo($(this).data('nav-id')); });
    $(document).on('click', '.map-popup-nav', function (event) { event.stopPropagation(); navigateTo($(this).data('nav-id')); });

    $('[data-mobile-view]').on('click', function () {
      $('[data-mobile-view]').removeClass('is-active');
      $(this).addClass('is-active');
      const showMap = $(this).data('mobile-view') === 'map';
      $('.search-content').toggleClass('show-map', showMap);
      if (showMap) {
        requestAnimationFrame(() => {
          if (!map) return;
          map.invalidateSize({ pan: false });
          if (filteredData.length) renderMarkers(filteredData);
        });
        setTimeout(() => map && map.invalidateSize({ pan: false }), 260);
      }
    });
  });
})(jQuery);
