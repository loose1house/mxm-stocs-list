/**
 * Stocks Widget — самодостаточный виджет для Webflow
 *
 * Использование:
 *   1. Добавьте на страницу: <div id="stocks-widget"></div>
 *   2. Подключите скрипт (Custom Code → Before </body>):
 *      <script src="https://cdn.jsdelivr.net/gh/USERNAME/REPO@VERSION/stocks-widget.js"></script>
 *
 * Все стили изолированы под классом .stocks-widget — на другие элементы страницы не влияют.
 *   3. Опционально — ограничить категории через data-source:
 *      <script src="..." data-source="Stocks, ETF, Metals"></script>
 *   4. Опционально — задать количество строк по умолчанию через data-rows:
 *      <script src="..." data-rows="25"></script>
 *      Допустимые значения: 25, 50, 100, 250, 500 (по умолчанию 50)
 */

// document.currentScript доступен только во время синхронного выполнения скрипта,
// поэтому захватываем его ДО входа в IIFE.
const _widgetScript = document.currentScript;

(function () {
  'use strict';

  /* ─── Mount point ─────────────────────────────────────── */
  const W = document.getElementById('stocks-widget') || document.querySelector('[data-widget="stocks"]');
  if (!W) return;
  W.classList.add('stocks-widget');

  /* ─── Font ────────────────────────────────────────────── */
  if (!document.querySelector('link[href*="Poppins"]')) {
    const l = document.createElement('link');
    l.rel  = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap';
    document.head.appendChild(l);
  }

  /* ─── Styles ──────────────────────────────────────────── */
  const styleEl = document.createElement('style');
  styleEl.textContent = `
/* ── Variables & reset ── */
.stocks-widget {
  --sw-blue:        #204489;
  --sw-blue-light:  #2a57b0;
  --sw-blue-50:     #eef2fa;
  --sw-neutral-50:  #f8f9fa;
  --sw-neutral-100: #f4f5f6;
  --sw-neutral-300: #e8eaed;
  --sw-neutral-500: #9aa0ab;
  --sw-text:        #1a2340;
  --sw-text-muted:  #6b7280;
  --sw-border:      #e8eaed;
  --sw-white:       #ffffff;
  --sw-shadow-sm:   0 2px 8px #252C6120, 0 1px 3px #8890C220;
  --sw-shadow-md:   0 4px 20px #252C6126, 0 2px 8px #8890C233;
  --sw-radius:      12px;
  font-family: 'Poppins', sans-serif;
  color: var(--sw-text);
}
.stocks-widget *, .stocks-widget *::before, .stocks-widget *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* ── Tabs ── */
.stocks-widget .sw-tabs {
  display: flex;
  gap: 4px;
  background: var(--sw-white);
  border-radius: var(--sw-radius) var(--sw-radius) 0 0;
  padding: 8px 8px 0;
  border: 1px solid var(--sw-border);
  border-bottom: none;
  overflow-x: auto;
  scrollbar-width: none;
}
.stocks-widget .sw-tabs::-webkit-scrollbar { display: none; }
.stocks-widget .tab-btn {
  padding: 10px 20px;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  color: var(--sw-text-muted);
  border-radius: 8px 8px 0 0;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;
}
.stocks-widget .tab-btn:hover { background: var(--sw-blue-50); color: var(--sw-blue); }
.stocks-widget .tab-btn.active { background: var(--sw-blue); color: var(--sw-white); font-weight: 600; }
.stocks-widget .tab-btn .count {
  display: inline-block;
  background: rgba(255,255,255,0.2);
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  margin-left: 6px;
}
.stocks-widget .tab-btn:not(.active) .count { background: var(--sw-neutral-300); color: var(--sw-text-muted); }
.stocks-widget .tab-btn .count.loading {
  width: 32px; height: 16px; padding: 0; vertical-align: middle;
  background: linear-gradient(90deg, var(--sw-neutral-300) 25%, #e0e3e8 50%, var(--sw-neutral-300) 75%);
  background-size: 200px 100%;
  animation: sw-shimmer 1.4s infinite linear;
  color: transparent;
}
.stocks-widget .tab-btn.active .count.loading {
  background: linear-gradient(90deg, rgba(255,255,255,0.15) 25%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0.15) 75%);
  background-size: 200px 100%;
  animation: sw-shimmer 1.4s infinite linear;
}

/* ── Card ── */
.stocks-widget .sw-card {
  background: var(--sw-white);
  border: 1px solid var(--sw-border);
  border-top: none;
  border-radius: 0 0 var(--sw-radius) var(--sw-radius);
  box-shadow: var(--sw-shadow-sm);
  overflow: hidden;
}

/* ── Toolbar ── */
.stocks-widget .sw-toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--sw-border);
  flex-wrap: wrap;
}
.stocks-widget .search-wrap {
  position: relative;
  flex: 1;
  min-width: 200px;
  max-width: 340px;
}
.stocks-widget .search-wrap svg {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--sw-neutral-500);
  pointer-events: none;
}
.stocks-widget .search-input {
  width: 100%;
  padding: 9px 12px 9px 36px;
  border: 1.5px solid var(--sw-border);
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
  color: var(--sw-text);
  background: var(--sw-white);
  outline: none;
  transition: border-color 0.15s;
}
.stocks-widget .search-input:focus { border-color: var(--sw-blue); }
.stocks-widget .search-input::placeholder { color: var(--sw-neutral-500); }

.stocks-widget .filters-wrap { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.stocks-widget .filter-group { display: flex; align-items: center; gap: 8px; }
.stocks-widget .filter-group label { font-size: 13px; color: var(--sw-text-muted); white-space: nowrap; }

/* ── Multiselect ── */
.stocks-widget .multiselect { position: relative; display: inline-block; }
.stocks-widget .ms-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1.5px solid var(--sw-border);
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  color: var(--sw-text);
  background: var(--sw-white);
  cursor: pointer;
  outline: none;
  transition: border-color 0.15s;
  min-width: 120px;
  white-space: nowrap;
}
.stocks-widget .ms-btn:hover { border-color: var(--sw-blue); }
.stocks-widget .ms-btn.active { border-color: var(--sw-blue); background: var(--sw-blue-50); color: var(--sw-blue); }
.stocks-widget .ms-chevron { transition: transform 0.2s; flex-shrink: 0; color: var(--sw-text-muted); }
.stocks-widget .ms-btn.ms-open .ms-chevron { transform: rotate(180deg); }
.stocks-widget .ms-panel {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 9999;
  background: var(--sw-white);
  border: 1.5px solid var(--sw-border);
  border-radius: 8px;
  box-shadow: var(--sw-shadow-md);
  min-width: 180px;
  max-height: 260px;
  overflow-y: auto;
  padding: 4px 0;
}
.stocks-widget .ms-panel::-webkit-scrollbar { width: 4px; }
.stocks-widget .ms-panel::-webkit-scrollbar-thumb { background: var(--sw-neutral-300); border-radius: 4px; }
.stocks-widget .ms-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  cursor: pointer;
  font-size: 13px;
  color: var(--sw-text);
  transition: background 0.1s;
  user-select: none;
}
.stocks-widget .ms-option:hover { background: var(--sw-blue-50); color: var(--sw-blue); }
.stocks-widget .ms-option input[type="checkbox"] { cursor: pointer; accent-color: var(--sw-blue); flex-shrink: 0; }
.stocks-widget .ms-empty { padding: 12px; font-size: 13px; color: var(--sw-text-muted); text-align: center; }
.stocks-widget .ms-clear-row {
  padding: 6px 12px 4px;
  border-bottom: 1px solid var(--sw-border);
  margin-bottom: 2px;
}
.stocks-widget .ms-clear-one {
  background: none;
  border: none;
  font-family: inherit;
  font-size: 12px;
  color: var(--sw-text-muted);
  cursor: pointer;
  padding: 0;
  text-decoration: underline;
}
.stocks-widget .ms-clear-one:hover { color: var(--sw-blue); }

.stocks-widget .clear-all-btn {
  background: none;
  border: 1.5px solid var(--sw-border);
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  color: var(--sw-text-muted);
  cursor: pointer;
  padding: 7px 12px;
  transition: color 0.15s, border-color 0.15s;
  white-space: nowrap;
  visibility: hidden;
  pointer-events: none;
}
.stocks-widget .clear-all-btn.visible { visibility: visible; pointer-events: auto; }
.stocks-widget .clear-all-btn:hover { border-color: var(--sw-blue); color: var(--sw-blue); }

.stocks-widget .rows-select-wrap { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.stocks-widget .rows-select-wrap label { font-size: 13px; color: var(--sw-text-muted); white-space: nowrap; }
.stocks-widget .rows-select {
  padding: 8px 12px;
  border: 1.5px solid var(--sw-border);
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  color: var(--sw-text);
  background: var(--sw-white);
  cursor: pointer;
  outline: none;
  transition: border-color 0.15s;
}
.stocks-widget .rows-select:focus { border-color: var(--sw-blue); }

.stocks-widget .total-label {
  font-size: 13px;
  color: var(--sw-text-muted);
  white-space: nowrap;
  min-width: 160px;
}
.stocks-widget .total-label strong { color: var(--sw-text); font-weight: 600; }

/* ── Table ── */
.stocks-widget .sw-table-wrap { overflow-x: auto; }
.stocks-widget table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13.5px;
}
.stocks-widget thead tr th {
  background: var(--sw-neutral-100);
  padding: 14px 16px;
  text-align: left;
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--sw-text-muted);
  border-bottom: 2px solid var(--sw-border);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}
.stocks-widget thead tr th:hover { background: var(--sw-neutral-300); color: var(--sw-blue); }
.stocks-widget thead tr th.sort-asc,
.stocks-widget thead tr th.sort-desc { color: var(--sw-blue); background: var(--sw-blue-50); }
.stocks-widget thead tr th .sort-icon {
  display: inline-flex;
  flex-direction: column;
  gap: 1px;
  margin-left: 5px;
  vertical-align: middle;
  opacity: 0.35;
}
.stocks-widget thead tr th.sort-asc .sort-icon,
.stocks-widget thead tr th.sort-desc .sort-icon { opacity: 1; }
.stocks-widget thead tr th.sort-asc  .arr-up   { color: var(--sw-blue); }
.stocks-widget thead tr th.sort-asc  .arr-down { opacity: 0.25; }
.stocks-widget thead tr th.sort-desc .arr-up   { opacity: 0.25; }
.stocks-widget thead tr th.sort-desc .arr-down { color: var(--sw-blue); }
.stocks-widget tbody tr { transition: background 0.1s; }
.stocks-widget tbody tr:nth-child(even) { background: var(--sw-neutral-50); }
.stocks-widget tbody tr:hover { background: var(--sw-blue-50); }
.stocks-widget tbody td { padding: 13px 16px; border-bottom: 1px solid var(--sw-border); color: var(--sw-text); }
.stocks-widget .col-symbol { font-weight: 600; color: var(--sw-blue); font-size: 13px; }
.stocks-widget .col-desc   { max-width: 320px; }
.stocks-widget .col-currency {
  font-weight: 500;
  font-size: 12px;
  display: inline-block;
  background: var(--sw-neutral-100);
  border: 1px solid var(--sw-border);
  border-radius: 5px;
  padding: 2px 8px;
}
.stocks-widget .col-region {
  font-weight: 500;
  font-size: 12px;
  display: inline-block;
  background: var(--sw-blue-50);
  color: var(--sw-blue);
  border-radius: 5px;
  padding: 2px 8px;
}
.stocks-widget .col-exchange { font-size: 13px; color: var(--sw-text-muted); }
.stocks-widget .state-row td {
  text-align: center;
  padding: 60px 20px;
  color: var(--sw-text-muted);
  font-size: 14px;
}

/* ── Skeleton ── */
@keyframes sw-shimmer {
  0%   { background-position: -600px 0; }
  100% { background-position:  600px 0; }
}
.stocks-widget .skeleton-row td { padding: 13px 16px; border-bottom: 1px solid var(--sw-border); }
.stocks-widget .skeleton-row:nth-child(even) { background: var(--sw-neutral-50); }
.stocks-widget .skel {
  display: inline-block;
  height: 13px;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--sw-neutral-300) 25%, #e0e3e8 50%, var(--sw-neutral-300) 75%);
  background-size: 600px 100%;
  animation: sw-shimmer 1.4s infinite linear;
}
.stocks-widget .skel-sm  { width: 60px; }
.stocks-widget .skel-md  { width: 130px; }
.stocks-widget .skel-lg  { width: 260px; }
.stocks-widget .skel-xl  { width: 90px;  height: 20px; border-radius: 5px; }
.stocks-widget .skel-tag { width: 42px;  height: 20px; border-radius: 5px; }

/* ── Tabs scroll indicator ── */
.stocks-widget .sw-tabs-scroll-bar {
  margin-top: 2px;
  height: 3px;
  background: var(--sw-neutral-300);
  border-left: 1px solid var(--sw-border);
  border-right: 1px solid var(--sw-border);
  display: none;
  overflow: hidden;
}
.stocks-widget .sw-tabs-scroll-bar.visible { display: block; }
.stocks-widget .sw-tabs-scroll-thumb {
  height: 100%;
  background: var(--sw-blue);
  border-radius: 0 0 2px 2px;
  will-change: width, transform;
}

/* ── Pagination ── */
.stocks-widget .sw-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-top: 1px solid var(--sw-border);
  flex-wrap: wrap;
  gap: 10px;
}
.stocks-widget .page-info { font-size: 13px; color: var(--sw-text-muted); }
.stocks-widget .page-info strong { color: var(--sw-text); }
.stocks-widget .page-controls { display: flex; align-items: center; gap: 4px; }
.stocks-widget .page-btn {
  min-width: 34px;
  height: 34px;
  padding: 0 10px;
  border: 1.5px solid var(--sw-border);
  background: var(--sw-white);
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--sw-text);
  cursor: pointer;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
}
.stocks-widget .page-btn:hover:not(:disabled) { border-color: var(--sw-blue); color: var(--sw-blue); background: var(--sw-blue-50); }
.stocks-widget .page-btn.active { background: var(--sw-blue); border-color: var(--sw-blue); color: var(--sw-white); font-weight: 600; }
.stocks-widget .page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.stocks-widget .page-btn.ellipsis { border: none; cursor: default; }
.stocks-widget .page-btn.ellipsis:hover { background: transparent; color: var(--sw-text); }
`;
  document.head.appendChild(styleEl);

  /* ─── HTML ────────────────────────────────────────────── */
  W.innerHTML = `
<div class="sw-tabs" id="sw-tabNav"></div>
<div class="sw-tabs-scroll-bar" id="sw-tabsScrollBar"><div class="sw-tabs-scroll-thumb" id="sw-tabsScrollThumb"></div></div>
<div class="sw-card">
  <div class="sw-toolbar">
    <div class="search-wrap">
      <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
      <input class="search-input" id="sw-searchInput" type="text" placeholder="Search symbol or description…">
    </div>
    <div class="filters-wrap">
      <div class="filter-group">
        <label>Currency</label>
        <div class="multiselect" id="sw-filterCurrency">
          <button class="ms-btn" type="button">
            <span class="ms-label">All</span>
            <svg class="ms-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"><polyline points="2,4 6,8 10,4"/></svg>
          </button>
          <div class="ms-panel" hidden></div>
        </div>
      </div>
      <div class="filter-group">
        <label>Region</label>
        <div class="multiselect" id="sw-filterRegion">
          <button class="ms-btn" type="button">
            <span class="ms-label">All</span>
            <svg class="ms-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"><polyline points="2,4 6,8 10,4"/></svg>
          </button>
          <div class="ms-panel" hidden></div>
        </div>
      </div>
      <div class="filter-group">
        <label>Exchange</label>
        <div class="multiselect" id="sw-filterExchange">
          <button class="ms-btn" type="button">
            <span class="ms-label">All</span>
            <svg class="ms-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"><polyline points="2,4 6,8 10,4"/></svg>
          </button>
          <div class="ms-panel" hidden></div>
        </div>
      </div>
      <button class="clear-all-btn" id="sw-clearAllFilters">Clear all</button>
    </div>
    <span class="total-label" id="sw-totalLabel"></span>
    <div class="rows-select-wrap">
      <label for="sw-rowsSelect">Show</label>
      <select class="rows-select" id="sw-rowsSelect">
        <option value="25">25 rows</option>
        <option value="50">50 rows</option>
        <option value="100">100 rows</option>
        <option value="250">250 rows</option>
        <option value="500">500 rows</option>
      </select>
    </div>
  </div>
  <div class="sw-table-wrap">
    <table>
      <thead>
        <tr>
          <th data-col="SYMBOL">Symbol<span class="sort-icon"><span class="arr-up">▲</span><span class="arr-down">▼</span></span></th>
          <th data-col="DESCRIPTION">Description<span class="sort-icon"><span class="arr-up">▲</span><span class="arr-down">▼</span></span></th>
          <th data-col="CURRENCY">Currency<span class="sort-icon"><span class="arr-up">▲</span><span class="arr-down">▼</span></span></th>
          <th data-col="REGION">Region<span class="sort-icon"><span class="arr-up">▲</span><span class="arr-down">▼</span></span></th>
          <th data-col="EXCHANGE">Exchange<span class="sort-icon"><span class="arr-up">▲</span><span class="arr-down">▼</span></span></th>
        </tr>
      </thead>
      <tbody id="sw-tableBody"></tbody>
    </table>
  </div>
  <div class="sw-pagination">
    <span class="page-info" id="sw-pageInfo"></span>
    <div class="page-controls" id="sw-pageControls"></div>
  </div>
</div>`;

  /* ─── Config ──────────────────────────────────────────── */
  const ALL_TABS = [
    { label: 'Stocks',          file: 'https://pub-d291625fc8bc4c62a84c320d93b8daa9.r2.dev/stocks.json'          },
    { label: 'ETF',             file: 'https://pub-d291625fc8bc4c62a84c320d93b8daa9.r2.dev/etf.json'             },
    { label: 'Options',         file: 'https://pub-d291625fc8bc4c62a84c320d93b8daa9.r2.dev/options.json'         },
    { label: 'Futures',         file: 'https://pub-d291625fc8bc4c62a84c320d93b8daa9.r2.dev/futures.json'         },
    { label: 'Futures Options', file: 'https://pub-d291625fc8bc4c62a84c320d93b8daa9.r2.dev/futures_options.json' },
    { label: 'Warrants',        file: 'https://pub-d291625fc8bc4c62a84c320d93b8daa9.r2.dev/warrants.json'        },
    { label: 'Metals',          file: 'https://pub-d291625fc8bc4c62a84c320d93b8daa9.r2.dev/metals.json'          },
  ];

  // Читаем data-source из тега <script>. Если атрибут отсутствует или пуст — показываем все категории.
  const _rawRows   = _widgetScript && parseInt(_widgetScript.dataset.rows, 10);
  const _initRows  = [25, 50, 100, 250, 500].includes(_rawRows) ? _rawRows : 50;

  const _rawSource = _widgetScript && _widgetScript.dataset.source;
  const _allowedSources = _rawSource
    ? new Set(_rawSource.split(',').map(s => s.trim()).filter(Boolean))
    : null;
  const TABS = _allowedSources ? ALL_TABS.filter(t => _allowedSources.has(t.label)) : ALL_TABS;

  const ALLOWED_CURRENCIES = new Set([
    'EUR', 'USD', 'CAD', 'CHF', 'CNH', 'CZK', 'DKK', 'GBP', 'HKD', 'HUF',
    'ILS', 'INR', 'JPY', 'MXN', 'MYR', 'SEK', 'SAR', 'AUD', 'PLN',
  ]);

  const COUNTRY_NAMES = {
    US:'United States', GB:'United Kingdom', DE:'Germany', FR:'France',
    NL:'Netherlands', BE:'Belgium', CH:'Switzerland', AT:'Austria',
    SE:'Sweden', NO:'Norway', DK:'Denmark', FI:'Finland', IT:'Italy',
    ES:'Spain', PT:'Portugal', GR:'Greece', IE:'Ireland', PL:'Poland',
    CZ:'Czech Republic', HK:'Hong Kong', CN:'China', JP:'Japan',
    SG:'Singapore', IN:'India', KR:'South Korea', TW:'Taiwan',
    MY:'Malaysia', TH:'Thailand', PH:'Philippines', ID:'Indonesia',
    VN:'Vietnam', AU:'Australia', NZ:'New Zealand', CA:'Canada',
    MX:'Mexico', BR:'Brazil', AR:'Argentina', CL:'Chile',
    ZA:'South Africa', AE:'United Arab Emirates', SA:'Saudi Arabia',
    RU:'Russia', TR:'Turkey', IL:'Israel',
  };

  /* ─── Element references ──────────────────────────────── */
  const tabNav           = W.querySelector('#sw-tabNav');
  const tableBody        = W.querySelector('#sw-tableBody');
  const totalLabel       = W.querySelector('#sw-totalLabel');
  const pageInfo         = W.querySelector('#sw-pageInfo');
  const pageControls     = W.querySelector('#sw-pageControls');
  const searchInput      = W.querySelector('#sw-searchInput');
  const filterCurrencyEl = W.querySelector('#sw-filterCurrency');
  const filterRegionEl   = W.querySelector('#sw-filterRegion');
  const filterExchangeEl = W.querySelector('#sw-filterExchange');
  const clearAllBtn      = W.querySelector('#sw-clearAllFilters');
  const rowsSelect       = W.querySelector('#sw-rowsSelect');
  rowsSelect.value = String(_initRows);

  /* ─── State ───────────────────────────────────────────── */
  const state = {
    activeTab:      0,
    cache:          {},
    data:           [],
    filtered:       [],
    sortCol:        'SYMBOL',
    sortDir:        'asc',
    page:           1,
    rowsPerPage:    _initRows,
    query:          '',
    filterCurrency: new Set(),
    filterRegion:   new Set(),
    filterExchange: new Set(),
  };

  const MIN_SKELETON_MS = 600;

  /* ─── Build tabs ──────────────────────────────────────── */
  TABS.forEach((t, i) => {
    const btn = document.createElement('button');
    btn.className = 'tab-btn' + (i === 0 ? ' active' : '');
    btn.dataset.index = i;
    btn.innerHTML = `${t.label}<span class="count loading" id="sw-count-${i}"></span>`;
    btn.addEventListener('click', () => switchTab(i));
    tabNav.appendChild(btn);
  });

  /* ─── Helpers ─────────────────────────────────────────── */
  function esc(str) {
    return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function splitVals(str) {
    return (str || '').split(',').map(v => v.trim()).filter(Boolean);
  }

  function getUniqueValues(data, field) {
    const set = new Set();
    data.forEach(r => splitVals(r[field]).forEach(v => set.add(v)));
    return [...set].sort();
  }

  /* ─── Skeleton ────────────────────────────────────────── */
  function showSkeleton(rows = 12) {
    const widths = [
      ['skel-sm','skel-lg','skel-sm','skel-tag','skel-md'],
      ['skel-md','skel-xl','skel-sm','skel-tag','skel-sm'],
      ['skel-sm','skel-lg','skel-sm','skel-tag','skel-lg'],
    ];
    tableBody.innerHTML = Array.from({ length: rows }, (_, i) => {
      const w = widths[i % widths.length];
      return `<tr class="skeleton-row">
        <td><span class="skel ${w[0]}"></span></td>
        <td><span class="skel ${w[1]}"></span></td>
        <td><span class="skel ${w[2]}"></span></td>
        <td><span class="skel ${w[3]}"></span></td>
        <td><span class="skel ${w[4]}"></span></td>
      </tr>`;
    }).join('');
  }

  /* ─── Multiselect ─────────────────────────────────────── */
  function updateMultiselectLabel(el, stateSet) {
    const btn    = el.querySelector('.ms-btn');
    const labelEl = btn.querySelector('.ms-label');
    const size   = stateSet.size;
    if (size === 0) {
      labelEl.textContent = 'All';
      btn.classList.remove('active');
    } else if (size <= 2) {
      labelEl.textContent = [...stateSet].join(', ');
      btn.classList.add('active');
    } else {
      labelEl.textContent = `${size} selected`;
      btn.classList.add('active');
    }
  }

  function updateMultiselect(el, stateSet, values, isRegion = false) {
    for (const v of [...stateSet]) {
      if (!values.includes(v)) stateSet.delete(v);
    }
    const panel    = el.querySelector('.ms-panel');
    const clearRow = stateSet.size > 0
      ? '<div class="ms-clear-row"><button class="ms-clear-one" type="button">Clear selection</button></div>'
      : '';
    if (values.length === 0) {
      panel.innerHTML = clearRow + '<div class="ms-empty">No options</div>';
    } else {
      panel.innerHTML = clearRow + values.map(val => {
        const checked = stateSet.has(val) ? ' checked' : '';
        const label   = isRegion ? `${esc(val)} (${esc(COUNTRY_NAMES[val] || val)})` : esc(val);
        return `<label class="ms-option"><input type="checkbox" value="${esc(val)}"${checked}>${label}</label>`;
      }).join('');
    }
    const clearOneBtn = panel.querySelector('.ms-clear-one');
    if (clearOneBtn) {
      clearOneBtn.addEventListener('click', e => {
        e.stopPropagation();
        stateSet.clear();
        state.page = 1;
        populateFilters();
        applyFilter();
      });
    }
    panel.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) stateSet.add(cb.value);
        else            stateSet.delete(cb.value);
        updateMultiselectLabel(el, stateSet);
        state.page = 1;
        populateFilters();
        applyFilter();
      });
    });
    updateMultiselectLabel(el, stateSet);
  }

  function updateClearAllBtn() {
    const anyActive = state.filterCurrency.size > 0 || state.filterRegion.size > 0 || state.filterExchange.size > 0;
    clearAllBtn.classList.toggle('visible', anyActive);
  }

  function populateFilters() {
    const matchSet = (val, set) => !set.size || splitVals(val).some(v => set.has(v));
    const currencySource = state.data.filter(r => matchSet(r.REGION,   state.filterRegion)   && matchSet(r.EXCHANGE, state.filterExchange));
    const regionSource   = state.data.filter(r => matchSet(r.CURRENCY, state.filterCurrency) && matchSet(r.EXCHANGE, state.filterExchange));
    const exchangeSource = state.data.filter(r => matchSet(r.CURRENCY, state.filterCurrency) && matchSet(r.REGION,   state.filterRegion));
    const PRIORITY_CURRENCIES = ['EUR', 'USD'];
    const allCurrencies = getUniqueValues(currencySource, 'CURRENCY');
    const sortedCurrencies = [
      ...PRIORITY_CURRENCIES.filter(c => allCurrencies.includes(c)),
      ...allCurrencies.filter(c => !PRIORITY_CURRENCIES.includes(c)),
    ];
    updateMultiselect(filterCurrencyEl, state.filterCurrency, sortedCurrencies);
    const allRegions = getUniqueValues(regionSource, 'REGION');
    const sortedRegions = ['US', ...allRegions.filter(r => r !== 'US')];
    updateMultiselect(filterRegionEl,   state.filterRegion,   sortedRegions,   true);
    updateMultiselect(filterExchangeEl, state.filterExchange, getUniqueValues(exchangeSource, 'EXCHANGE'));
    updateClearAllBtn();
  }

  function clearFilters() {
    state.filterCurrency.clear();
    state.filterRegion.clear();
    state.filterExchange.clear();
    [filterCurrencyEl, filterRegionEl, filterExchangeEl].forEach(el => {
      el.querySelectorAll('.ms-option input').forEach(cb => { cb.checked = false; });
    });
    updateMultiselectLabel(filterCurrencyEl, state.filterCurrency);
    updateMultiselectLabel(filterRegionEl,   state.filterRegion);
    updateMultiselectLabel(filterExchangeEl, state.filterExchange);
    updateClearAllBtn();
  }

  /* ─── Tab switch ──────────────────────────────────────── */
  async function switchTab(index) {
    if (state.activeTab === index && state.data.length) return;
    state.activeTab = index;
    state.page      = 1;
    state.query     = '';
    searchInput.value = '';
    clearFilters();
    W.querySelectorAll('.tab-btn').forEach((b, i) => b.classList.toggle('active', i === index));

    const file = TABS[index].file;
    if (state.cache[file]) {
      state.data = state.cache[file];
      populateFilters();
      applyFilter();
      return;
    }

    showSkeleton();
    totalLabel.textContent  = '';
    pageInfo.textContent    = '';
    pageControls.innerHTML  = '';

    try {
      const [json] = await Promise.all([
        fetch(file).then(r => r.json()),
        new Promise(r => setTimeout(r, MIN_SKELETON_MS)),
      ]);
      const filtered = json.filter(r => splitVals(r.CURRENCY).some(c => ALLOWED_CURRENCIES.has(c)));
      state.cache[file] = filtered;
      state.data        = filtered;
      populateFilters();
      W.querySelector(`#sw-count-${index}`).textContent = filtered.length.toLocaleString();
    } catch {
      tableBody.innerHTML = `<tr class="state-row"><td colspan="5">Failed to load data. Check CORS settings in Cloudflare R2.</td></tr>`;
      return;
    }
    applyFilter();
  }

  /* ─── Filter & Sort ───────────────────────────────────── */
  function applyFilter() {
    const q        = state.query.toLowerCase().trim();
    const matchSet = (val, set) => !set.size || splitVals(val).some(v => set.has(v));
    state.filtered = state.data.filter(r => {
      if (q && !r.SYMBOL.toLowerCase().includes(q) && !r.DESCRIPTION.toLowerCase().includes(q)) return false;
      if (!matchSet(r.CURRENCY, state.filterCurrency)) return false;
      if (!matchSet(r.REGION,   state.filterRegion))   return false;
      if (!matchSet(r.EXCHANGE, state.filterExchange)) return false;
      return true;
    });
    applySort();
  }

  function applySort() {
    const { sortCol, sortDir } = state;
    state.filtered.sort((a, b) => {
      const av = (a[sortCol] || '').toString();
      const bv = (b[sortCol] || '').toString();
      return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
    });
    W.querySelectorAll('thead th').forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (th.dataset.col === sortCol)
        th.classList.add(sortDir === 'asc' ? 'sort-asc' : 'sort-desc');
    });
    if (state.page > totalPages()) state.page = 1;
    render();
  }

  /* ─── Render ──────────────────────────────────────────── */
  function totalPages() {
    return Math.max(1, Math.ceil(state.filtered.length / state.rowsPerPage));
  }

  function render() {
    const { page, rowsPerPage, filtered } = state;
    const total = filtered.length;
    const start = (page - 1) * rowsPerPage;
    const end   = Math.min(start + rowsPerPage, total);
    const slice = filtered.slice(start, end);

    totalLabel.innerHTML = total === state.data.length
      ? `<strong>${total.toLocaleString()}</strong> records`
      : `<strong>${total.toLocaleString()}</strong> of ${state.data.length.toLocaleString()} records`;

    if (slice.length === 0) {
      tableBody.innerHTML = `<tr class="state-row"><td colspan="5">No results found.</td></tr>`;
    } else {
      tableBody.innerHTML = slice.map(r => `
        <tr>
          <td><span class="col-symbol">${esc(r.SYMBOL)}</span></td>
          <td class="col-desc">${esc(r.DESCRIPTION)}</td>
          <td><span class="col-currency">${esc(r.CURRENCY)}</span></td>
          <td><span class="col-region">${esc(r.REGION)}</span></td>
          <td class="col-exchange">${esc(r.EXCHANGE)}</td>
        </tr>`).join('');
    }

    pageInfo.innerHTML = `Showing <strong>${start + 1}–${end}</strong> of <strong>${total.toLocaleString()}</strong>`;
    renderPagination(totalPages());
  }

  function renderPagination(tp) {
    const p    = state.page;
    const btns = [];
    const mkBtn = (label, pg, disabled = false, active = false, ellipsis = false) => {
      const cls = ['page-btn', active ? 'active' : '', ellipsis ? 'ellipsis' : ''].filter(Boolean).join(' ');
      return `<button class="${cls}" ${disabled ? 'disabled' : ''} ${ellipsis ? '' : `data-page="${pg}"`}>${label}</button>`;
    };
    btns.push(mkBtn('‹', p - 1, p === 1));
    const pages  = new Set([1, tp, p, p - 1, p + 1].filter(x => x >= 1 && x <= tp));
    const sorted = [...pages].sort((a, b) => a - b);
    let prev = 0;
    for (const pg of sorted) {
      if (prev && pg - prev > 1) btns.push(mkBtn('…', 0, true, false, true));
      btns.push(mkBtn(pg, pg, false, pg === p));
      prev = pg;
    }
    btns.push(mkBtn('›', p + 1, p === tp));
    pageControls.innerHTML = btns.join('');
    pageControls.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pg = +btn.dataset.page;
        if (pg >= 1 && pg <= tp && !btn.classList.contains('active')) {
          state.page = pg;
          render();
          W.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ─── Tabs scroll indicator ──────────────────────────── */
  const tabsScrollBar   = W.querySelector('#sw-tabsScrollBar');
  const tabsScrollThumb = W.querySelector('#sw-tabsScrollThumb');

  function updateTabsScroll() {
    const { scrollLeft, scrollWidth, clientWidth } = tabNav;
    if (scrollWidth <= clientWidth) {
      tabsScrollBar.classList.remove('visible');
      return;
    }
    tabsScrollBar.classList.add('visible');
    const thumbW    = (clientWidth / scrollWidth) * clientWidth;
    const maxScroll = scrollWidth - clientWidth;
    const thumbX    = maxScroll > 0 ? (scrollLeft / maxScroll) * (clientWidth - thumbW) : 0;
    tabsScrollThumb.style.width     = thumbW + 'px';
    tabsScrollThumb.style.transform = `translateX(${thumbX}px)`;
  }

  tabNav.addEventListener('scroll', updateTabsScroll);
  window.addEventListener('resize', updateTabsScroll);

  /* ─── Events ──────────────────────────────────────────── */
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    state.page  = 1;
    applyFilter();
  });

  [filterCurrencyEl, filterRegionEl, filterExchangeEl].forEach(el => {
    const btn   = el.querySelector('.ms-btn');
    const panel = el.querySelector('.ms-panel');
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const isOpen = !panel.hidden;
      W.querySelectorAll('.ms-panel').forEach(p => { p.hidden = true; });
      W.querySelectorAll('.ms-btn').forEach(b => b.classList.remove('ms-open'));
      if (!isOpen) { panel.hidden = false; btn.classList.add('ms-open'); }
    });
    panel.addEventListener('click', e => e.stopPropagation());
  });

  document.addEventListener('click', () => {
    W.querySelectorAll('.ms-panel').forEach(p => { p.hidden = true; });
    W.querySelectorAll('.ms-btn').forEach(b => b.classList.remove('ms-open'));
  });

  clearAllBtn.addEventListener('click', () => {
    clearFilters();
    state.page = 1;
    populateFilters();
    applyFilter();
  });

  rowsSelect.addEventListener('change', () => {
    state.rowsPerPage = +rowsSelect.value;
    state.page = 1;
    render();
  });

  W.querySelectorAll('thead th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (state.sortCol === col) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortCol = col;
        state.sortDir = 'asc';
      }
      state.page = 1;
      applySort();
    });
  });

  /* ─── Init ────────────────────────────────────────────── */
  showSkeleton();
  const initStart = Date.now();
  const fetches   = TABS.map((t, i) =>
    fetch(t.file).then(r => r.json()).then(json => ({ i, json }))
  );

  Promise.allSettled(fetches).then(results => {
    results.forEach((res, i) => {
      const badge = W.querySelector(`#sw-count-${i}`);
      badge.classList.remove('loading');
      if (res.status === 'fulfilled') {
        const filtered = res.value.json.filter(r => splitVals(r.CURRENCY).some(c => ALLOWED_CURRENCIES.has(c)));
        state.cache[TABS[i].file] = filtered;
        badge.textContent = filtered.length.toLocaleString();
        if (i === state.activeTab) {
          state.data = filtered;
          populateFilters();
        }
      } else {
        badge.textContent = '–';
      }
    });
    const delay = Math.max(0, MIN_SKELETON_MS - (Date.now() - initStart));
    setTimeout(() => applyFilter(), delay);
  });

})();
