/* Flipkart Sniper Dashboard — Frontend */
"use strict";

// ─── Socket ──────────────────────────────────────────────────────────────────
const socket = io({ transports: ["websocket"], reconnectionDelay: 1000 });

// ─── State ───────────────────────────────────────────────────────────────────
let isRunning   = false;
let currentProv = "meow";  // "meow" | "firebase"
let currentSpeed = "normal";
let currentScan  = "deep";
let tabsCount    = 2;
const orders = {};          // order_id → card element

// ─── DOM refs ────────────────────────────────────────────────────────────────
const connDot       = document.querySelector('#connectionStatus .dot');
const connText      = document.querySelector('#connectionStatus span:last-child');
const cardsGrid     = document.getElementById('cardsGrid');
const cardsEmpty    = document.getElementById('cardsEmpty');
const logBody       = document.getElementById('logBody');
const btnStart      = document.getElementById('btnStart');
const cpuFill       = document.getElementById('cpuFill');
const cpuValue      = document.getElementById('cpuValue');
const ramFill       = document.getElementById('ramFill');
const ramValue      = document.getElementById('ramValue');
const browsersOpen  = document.getElementById('browsersOpen');
const statFetched   = document.getElementById('statFetched');
const statNumbers   = document.getElementById('statNumbers');
const statOtp       = document.getElementById('statOtp');
const statLogin     = document.getElementById('statLogin');
const statUsed      = document.getElementById('statUsed');
const usedCount     = document.getElementById('usedCount');
const balanceVal    = document.getElementById('balanceVal');
const scanModeRow   = document.getElementById('scanModeRow');
const failureCont   = document.getElementById('failureDialogs');

// ─── Gauge helper ─────────────────────────────────────────────────────────────
function setGauge(fillEl, valueEl, pct) {
    fillEl.setAttribute('stroke-dasharray', `${pct}, 100`);
    valueEl.textContent = Math.round(pct);
}

// ─── Log helper ──────────────────────────────────────────────────────────────
function addLog(msg, level = 'info') {
    const empty = logBody.querySelector('.log-empty');
    if (empty) empty.remove();
    const el = document.createElement('div');
    el.className = `log-entry log-${level}`;
    const t = new Date().toLocaleTimeString('en-IN', { hour12: false });
    el.textContent = `[${t}] ${msg}`;
    logBody.appendChild(el);
    logBody.scrollTop = logBody.scrollHeight;
    while (logBody.children.length > 600) logBody.removeChild(logBody.firstChild);
}

// ─── Order card ──────────────────────────────────────────────────────────────
const STATUS_LABELS = {
    opening:        'Opening',
    entering_phone: 'Entering #',
    waiting_otp:    'Waiting OTP',
    entering_otp:   'Entering OTP',
    logging_in:     'Logging In',
    logged_in:      'Logged In ✓',
    submitted:      'Submitted ✓',
    otp_failed:     'OTP Failed ✗',
    failed:         'Failed ✗',
    stopped:        'Stopped',
};

const PROGRESS_PCT = {
    opening: 10, entering_phone: 20, waiting_otp: 40,
    entering_otp: 70, logging_in: 85,
    logged_in: 100, submitted: 100,
    otp_failed: 100, failed: 100, stopped: 100,
};

function upsertOrderCard(order) {
    const { id, phone, device_id, status, otp, attempts, error } = order;
    const statusLabel = STATUS_LABELS[status] || status;
    const pct         = PROGRESS_PCT[status] || 0;

    let metaHtml = '';
    if (device_id) metaHtml += `<span>Device: ${device_id.slice(0, 12)}…</span>`;
    const attemptText = attempts > 0 ? `Retry ${attempts}/${2}` : '';
    if (attemptText) metaHtml += `<span>${attemptText}</span>`;

    let otpHtml  = otp  ? `<div class="order-otp">OTP: ${otp}</div>` : '';
    let errHtml  = error ? `<div class="order-error">⚠ ${error}</div>` : '';

    if (orders[id]) {
        const card = orders[id];
        card.className = `order-card status-${status}`;
        card.querySelector('.order-badge').className = `order-badge badge-${status}`;
        card.querySelector('.order-badge').textContent = statusLabel;
        card.querySelector('.order-meta').innerHTML = metaHtml;
        const otpEl = card.querySelector('.order-otp-wrap');
        if (otpEl) otpEl.innerHTML = otpHtml + errHtml;
        const fill = card.querySelector('.order-progress-fill');
        if (fill) {
            fill.style.width = pct + '%';
            fill.className = `order-progress-fill fill-${status}`;
        }
    } else {
        if (cardsEmpty) cardsEmpty.remove();
        const card = document.createElement('div');
        card.className = `order-card status-${status}`;
        card.id = `card-${id}`;
        card.innerHTML = `
            <div class="order-card-top">
                <div class="order-phone">+91 ${phone}</div>
                <div class="order-badge badge-${status}">${statusLabel}</div>
            </div>
            <div class="order-meta">${metaHtml}</div>
            <div class="order-otp-wrap">${otpHtml}${errHtml}</div>
            <div class="order-progress">
                <div class="order-progress-fill fill-${status}" style="width:${pct}%"></div>
            </div>`;
        cardsGrid.appendChild(card);
        orders[id] = card;
    }
}

// ─── Failure dialog ──────────────────────────────────────────────────────────
function showFailureDialog(phone, deviceId, fbUrl) {
    const dlg = document.createElement('div');
    dlg.className = 'failure-dialog';
    dlg.innerHTML = `
        <div class="fd-titlebar">
            <div class="fd-title">❌ ${phone} failed</div>
            <div class="fd-controls">
                <button class="fd-btn minimize" title="Minimize">−</button>
                <button class="fd-btn close" title="Dismiss">✕</button>
            </div>
        </div>
        <div class="fd-body" id="fdbody-${phone}">
            <div class="fd-row">
                <span class="fd-key">Phone</span>
                <span class="fd-val">+91 ${phone}</span>
            </div>
            <div class="fd-row">
                <span class="fd-key">Firebase</span>
                <span class="fd-val">${fbUrl || '—'}</span>
            </div>
            <div class="fd-row">
                <span class="fd-key">Device ID</span>
                <span class="fd-val">${deviceId || '—'}</span>
            </div>
        </div>`;

    const body = dlg.querySelector('.fd-body');
    dlg.querySelector('.fd-btn.minimize').addEventListener('click', () => {
        body.style.display = body.style.display === 'none' ? '' : 'none';
    });
    dlg.querySelector('.fd-btn.close').addEventListener('click', () => dlg.remove());
    failureCont.appendChild(dlg);
}

// ─── Provider toggle ─────────────────────────────────────────────────────────
document.querySelectorAll('.provider-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (isRunning) return;
        currentProv = btn.dataset.prov;
        document.querySelectorAll('.provider-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        scanModeRow.style.display = currentProv === 'firebase' ? '' : 'none';
        socket.emit('update_config', { provider: currentProv });
    });
});

// ─── Tabs slider ─────────────────────────────────────────────────────────────
const tabsSlider = document.getElementById('tabsSlider');
const tabsVal    = document.getElementById('tabsVal');
const tabsHint   = document.getElementById('tabsHint');
tabsSlider.addEventListener('input', () => {
    tabsCount = parseInt(tabsSlider.value);
    tabsVal.textContent  = tabsCount;
    tabsHint.textContent = tabsCount;
    socket.emit('update_config', { tabs: tabsCount });
});

// ─── Speed buttons ────────────────────────────────────────────────────────────
document.querySelectorAll('.speed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        currentSpeed = btn.dataset.speed;
        document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        socket.emit('update_config', { speed: currentSpeed });
    });
});

// ─── Scan mode buttons ────────────────────────────────────────────────────────
document.querySelectorAll('.scan-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        currentScan = btn.dataset.scan;
        document.querySelectorAll('.scan-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        socket.emit('update_config', { scan_mode: currentScan });
    });
});

// ─── Start / Stop ─────────────────────────────────────────────────────────────
btnStart.addEventListener('click', () => {
    if (!isRunning) {
        // Clear cards
        cardsGrid.innerHTML = '';
        Object.keys(orders).forEach(k => delete orders[k]);
        isRunning = true;
        btnStart.classList.add('running');
        btnStart.textContent = '⏹ STOP';
        socket.emit('start');
    } else {
        socket.emit('stop');
    }
});

// ─── Balance ──────────────────────────────────────────────────────────────────
balanceVal.addEventListener('click', () => {
    balanceVal.textContent = '…';
    socket.emit('get_balance');
});

// ─── Clear used ──────────────────────────────────────────────────────────────
document.getElementById('btnClearUsed').addEventListener('click', () => {
    if (!confirm('Clear used.txt? This allows re-login on previously used accounts.')) return;
    socket.emit('clear_used');
});

// ─── Log clear ───────────────────────────────────────────────────────────────
document.getElementById('btnLogClear').addEventListener('click', () => {
    logBody.innerHTML = '<div class="log-empty">Log cleared.</div>';
});

// ─── Settings Modal ──────────────────────────────────────────────────────────
const settingsModal  = document.getElementById('settingsModal');
const cfgMeowKey     = document.getElementById('cfgMeowKey');
const cfgMeowService = document.getElementById('cfgMeowService');
const cfgMeowCountry = document.getElementById('cfgMeowCountry');
const cfgFbUrl       = document.getElementById('cfgFbUrl');

function openSettings() { settingsModal.classList.remove('hidden'); }
function closeSettings(){ settingsModal.classList.add('hidden'); }

document.getElementById('openSettings').addEventListener('click', openSettings);
document.getElementById('closeSettings').addEventListener('click', closeSettings);
document.getElementById('cancelSettings').addEventListener('click', closeSettings);
settingsModal.addEventListener('click', e => { if (e.target === settingsModal) closeSettings(); });

document.getElementById('saveSettings').addEventListener('click', () => {
    const data = {
        meow_api_key:  cfgMeowKey.value.trim(),
        meow_service:  cfgMeowService.value.trim() || 'fk',
        meow_country:  cfgMeowCountry.value.trim() || '22',
        firebase_url:  cfgFbUrl.value.trim(),
    };
    socket.emit('update_config', data);
    closeSettings();
});

function applyConfig(cfg) {
    if (!cfg) return;
    // Provider
    if (cfg.provider) {
        currentProv = cfg.provider;
        document.querySelectorAll('.provider-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.prov === currentProv);
        });
        scanModeRow.style.display = currentProv === 'firebase' ? '' : 'none';
    }
    // Tabs
    if (cfg.tabs) {
        tabsCount = cfg.tabs;
        tabsSlider.value = tabsCount;
        tabsVal.textContent  = tabsCount;
        tabsHint.textContent = tabsCount;
    }
    // Speed
    if (cfg.speed) {
        currentSpeed = cfg.speed;
        document.querySelectorAll('.speed-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.speed === currentSpeed);
        });
    }
    // Scan mode
    if (cfg.scan_mode) {
        currentScan = cfg.scan_mode;
        document.querySelectorAll('.scan-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.scan === currentScan);
        });
    }
    // Settings modal fields
    if (cfg.meow_api_key  !== undefined) cfgMeowKey.value     = cfg.meow_api_key;
    if (cfg.meow_service  !== undefined) cfgMeowService.value  = cfg.meow_service;
    if (cfg.meow_country  !== undefined) cfgMeowCountry.value  = cfg.meow_country;
    if (cfg.firebase_url  !== undefined) cfgFbUrl.value        = cfg.firebase_url;
}

// ─── Socket Events ────────────────────────────────────────────────────────────
socket.on('connect', () => {
    connDot.className  = 'dot dot-connected';
    connText.textContent = 'Connected';
    addLog('Connected to server.', 'success');
});

socket.on('disconnect', () => {
    connDot.className  = 'dot dot-disconnected';
    connText.textContent = 'Disconnected';
    addLog('Disconnected from server.', 'error');
});

socket.on('config', cfg => applyConfig(cfg));

socket.on('running_state', ({ running }) => {
    isRunning = running;
    btnStart.classList.toggle('running', running);
    btnStart.textContent = running ? '⏹ STOP' : '▶ START';
});

socket.on('resources', ({ cpu, ram, browsers }) => {
    setGauge(cpuFill, cpuValue, cpu);
    setGauge(ramFill, ramValue, ram);
    browsersOpen.textContent = browsers;
});

socket.on('log', ({ message, level }) => addLog(message, level));

socket.on('stats_update', stats => {
    statFetched.textContent = stats.fetched  ?? 0;
    statNumbers.textContent = stats.numbers  ?? 0;
    statOtp.textContent     = stats.otp      ?? 0;
    statLogin.textContent   = stats.login    ?? 0;
    statUsed.textContent    = stats.used_count ?? 0;
    usedCount.textContent   = stats.used_count ?? 0;
});

socket.on('order_update', order => upsertOrderCard(order));

socket.on('orders_clear', () => {
    cardsGrid.innerHTML = '';
    Object.keys(orders).forEach(k => delete orders[k]);
    cardsGrid.innerHTML = `
        <div class="cards-empty" id="cardsEmpty">
            <div class="cards-empty-icon">🛒</div>
            <div class="cards-empty-text">Configure a provider and click <strong>START</strong></div>
        </div>`;
});

socket.on('otp_failed_dialog', ({ phone, device_id, fb_url }) => {
    showFailureDialog(phone, device_id, fb_url);
    addLog(`❌ OTP FAILED — Phone: +91 ${phone} | Device: ${device_id}`, 'error');
});

socket.on('balance', ({ meow }) => {
    balanceVal.textContent = meow ? `₹ ${meow}` : '?';
});

socket.on('started', () => {
    isRunning = true;
    btnStart.classList.add('running');
    btnStart.textContent = '⏹ STOP';
    connDot.className = 'dot dot-running';
    connText.textContent = 'Running';
});

socket.on('stopped', () => {
    isRunning = false;
    btnStart.classList.remove('running');
    btnStart.textContent = '▶ START';
    connDot.className = 'dot dot-connected';
    connText.textContent = 'Connected';
});

socket.on('batch_done', () => {
    isRunning = false;
    btnStart.classList.remove('running');
    btnStart.textContent = '▶ START';
    connDot.className = 'dot dot-connected';
    connText.textContent = 'Ready';
});
