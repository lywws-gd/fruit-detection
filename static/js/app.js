// ========== 果园成熟度检测系统 - 前端应用 ==========

const API = {
    login: '/api/login',
    register: '/api/register',
    logout: '/api/logout',
    user: '/api/user',
    detect: '/api/detect',
    videoDetect: '/api/video-detect',
    records: '/api/records',
    stats: '/api/stats',
    record: (id) => `/api/records/${id}`
};

let currentUser = null;
let currentPage = 'dashboard';

// ========== Init ==========
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    bindAuthEvents();
    bindNavEvents();
    bindLogout();
    bindMenuToggle();
    bindModalClose();
});

// ========== Auth Check ==========
async function checkSession() {
    try {
        const res = await fetch(API.user);
        if (res.ok) {
            currentUser = await res.json();
            showApp();
        } else {
            showAuth();
        }
    } catch {
        showAuth();
    }
}

function showAuth() {
    document.getElementById('auth-container').style.display = 'flex';
    document.getElementById('app-container').style.display = 'none';
}

function showApp() {
    document.getElementById('auth-container').style.display = 'none';
    document.getElementById('app-container').style.display = 'flex';
    updateUserInfo();
    navigateTo('dashboard');
}

function updateUserInfo() {
    if (!currentUser) return;
    document.getElementById('user-avatar').textContent = currentUser.name.charAt(0).toUpperCase();
    document.getElementById('user-name').textContent = currentUser.name;
    document.getElementById('user-role').textContent = currentUser.role === 'admin' ? '管理员' : '用户';
    document.getElementById('header-badge').textContent = currentUser.role === 'admin' ? '管理员' : '用户';
}

// ========== Auth Events ==========
function bindAuthEvents() {
    document.getElementById('show-register').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('login-form').classList.remove('active');
        document.getElementById('register-form').classList.add('active');
        clearAuthErrors();
    });

    document.getElementById('show-login').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('register-form').classList.remove('active');
        document.getElementById('login-form').classList.add('active');
        clearAuthErrors();
    });

    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
}

function clearAuthErrors() {
    document.getElementById('login-error').textContent = '';
    document.getElementById('register-error').textContent = '';
    document.querySelectorAll('#auth-container input').forEach(i => i.value = '');
}

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    const btn = e.target.querySelector('button');
    const btnText = btn.querySelector('.btn-text');
    const btnLoader = btn.querySelector('.btn-loader');

    errorEl.textContent = '';
    if (!username || !password) {
        errorEl.textContent = '请填写用户名和密码';
        return;
    }

    setBtnLoading(btn, btnText, btnLoader, true);
    try {
        const res = await fetch(API.login, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (res.ok) {
            currentUser = data.user;
            showApp();
        } else {
            errorEl.textContent = data.error || '登录失败';
        }
    } catch {
        errorEl.textContent = '网络错误，请稍后重试';
    }
    setBtnLoading(btn, btnText, btnLoader, false);
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const name = document.getElementById('reg-name').value.trim();
    const password = document.getElementById('reg-password').value;
    const password2 = document.getElementById('reg-password2').value;
    const errorEl = document.getElementById('register-error');
    const btn = e.target.querySelector('button');
    const btnText = btn.querySelector('.btn-text');
    const btnLoader = btn.querySelector('.btn-loader');

    errorEl.textContent = '';
    if (!username || !password) {
        errorEl.textContent = '请填写必填字段';
        return;
    }
    if (username.length < 3) {
        errorEl.textContent = '用户名至少3个字符';
        return;
    }
    if (password.length < 6) {
        errorEl.textContent = '密码至少6个字符';
        return;
    }
    if (password !== password2) {
        errorEl.textContent = '两次密码输入不一致';
        return;
    }

    setBtnLoading(btn, btnText, btnLoader, true);
    try {
        const res = await fetch(API.register, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, name })
        });
        const data = await res.json();
        if (res.ok) {
            showToast('注册成功，请登录', 'success');
            document.getElementById('register-form').classList.remove('active');
            document.getElementById('login-form').classList.add('active');
            document.querySelectorAll('#auth-container input').forEach(i => i.value = '');
        } else {
            errorEl.textContent = data.error || '注册失败';
        }
    } catch {
        errorEl.textContent = '网络错误，请稍后重试';
    }
    setBtnLoading(btn, btnText, btnLoader, false);
}

function setBtnLoading(btn, text, loader, loading) {
    if (loading) {
        btn.disabled = true;
        text.style.display = 'none';
        loader.style.display = 'inline-block';
    } else {
        btn.disabled = false;
        text.style.display = '';
        loader.style.display = 'none';
    }
}

// ========== Navigation ==========
function bindNavEvents() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            navigateTo(page);
        });
    });
}

async function navigateTo(page) {
    currentPage = page;

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (navItem) navItem.classList.add('active');

    const titles = { dashboard: '数据看板', detection: '成熟度检测', video: '视频检测', history: '检测记录', about: '关于系统' };
    document.getElementById('page-title').textContent = titles[page] || page;

    const content = document.getElementById('page-content');

    switch (page) {
        case 'dashboard': await renderDashboard(content); break;
        case 'detection': renderDetection(content); break;
        case 'video': renderVideoDetection(content); break;
        case 'history': await renderHistory(content); break;
        case 'about': renderAbout(content); break;
    }

    // close sidebar on mobile
    document.getElementById('sidebar').classList.remove('open');
}

function bindLogout() {
    document.getElementById('btn-logout').addEventListener('click', async () => {
        try {
            await fetch(API.logout, { method: 'POST' });
        } catch {}
        currentUser = null;
        showAuth();
    });
}

function bindMenuToggle() {
    document.getElementById('menu-toggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });
}

// ========== Toast ==========
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ========== Dashboard ==========
async function renderDashboard(container) {
    container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-light)">加载中...</div>';

    let stats;
    try {
        const res = await fetch(API.stats);
        stats = await res.json();
    } catch {
        container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--danger)">加载失败</div>';
        return;
    }

    const maturityColors = [
        { max: 40, color: '#4CAF50', bg: '#e8f5e9' },
        { max: 60, color: '#FF9800', bg: '#fff3e0' },
        { max: 80, color: '#FF5722', bg: '#fbe9e7' },
        { max: 101, color: '#F44336', bg: '#ffebee' }
    ];
    const mc = maturityColors.find(c => stats.avg_maturity_percent < c.max) || maturityColors[3];

    container.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon green">📊</div>
                <div>
                    <div class="stat-value">${stats.total}</div>
                    <div class="stat-label">检测总次数</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon orange">🍎</div>
                <div>
                    <div class="stat-value">${stats.avg_maturity_percent}%</div>
                    <div class="stat-label">平均成熟度</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon blue">📋</div>
                <div>
                    <div class="stat-value">${Object.keys(stats.by_fruit || {}).length}</div>
                    <div class="stat-label">检测水果种类</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon red" style="background:${mc.bg}">
                    <span style="color:${mc.color};font-size:1.3rem;font-weight:700">${stats.avg_maturity_percent}%</span>
                </div>
                <div>
                    <div class="stat-value" style="color:${mc.color}">${stats.avg_maturity_percent >= 70 ? '成熟' : stats.avg_maturity_percent >= 50 ? '半成熟' : '未成熟'}</div>
                    <div class="stat-label">果园整体状态</div>
                </div>
            </div>
        </div>

        <div class="charts-grid">
            <div class="chart-card">
                <h3>水果种类分布</h3>
                <div class="bar-chart" id="fruit-bar-chart">
                    ${renderBarChart(stats.by_fruit || {})}
                </div>
            </div>
            <div class="chart-card">
                <h3>成熟阶段分布</h3>
                <div class="donut-wrapper">
                    ${renderDonutChart(stats.by_stage || {})}
                </div>
            </div>
        </div>

        <div class="recent-section">
            <h3>最近检测</h3>
            <div class="recent-grid">
                ${(stats.recent || []).map(r => `
                    <div class="recent-card">
                        <img src="${r.image}" class="recent-img" alt="${r.fruit_name}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22><rect fill=%22%23e8f0e8%22 width=%2264%22 height=%2264%22/><text x=%2232%22 y=%2236%22 text-anchor=%22middle%22 font-size=%2220%22>🍎</text></svg>'">
                        <div class="recent-info">
                            <div class="fruit-name">${r.fruit_name}</div>
                            <div class="fruit-stage" style="color:${r.color}">${r.stage} · ${r.maturity_percent}%</div>
                            <div class="fruit-time">${formatTime(r.analyzed_at)}</div>
                        </div>
                    </div>
                `).join('') || '<p style="color:var(--text-light);grid-column:1/-1;text-align:center">暂无检测记录</p>'}
            </div>
        </div>
    `;
}

function renderBarChart(data) {
    const entries = Object.entries(data);
    if (entries.length === 0) return '<p style="color:var(--text-light);text-align:center">暂无数据</p>';
    const max = Math.max(...entries.map(([, v]) => v), 1);
    const colors = ['#4CAF50', '#FF9800', '#2196F3', '#F44336', '#9C27B0', '#00BCD4', '#FF5722', '#8BC34A'];
    return entries.map(([label, value], i) => `
        <div class="bar-row">
            <span class="bar-label">${label}</span>
            <div class="bar-track">
                <div class="bar-fill" style="width:${(value/max*100)}%;background:${colors[i%colors.length]}"></div>
            </div>
            <span class="bar-value">${value}</span>
        </div>
    `).join('');
}

function renderDonutChart(data) {
    const entries = Object.entries(data);
    if (entries.length === 0) return '<p style="color:var(--text-light);text-align:center">暂无数据</p>';

    const colors = { '未成熟': '#4CAF50', '半成熟': '#FF9800', '成熟': '#FF5722', '完熟': '#F44336' };
    const total = entries.reduce((sum, [, v]) => sum + v, 0);
    let cumulative = 0;
    const segments = entries.map(([label, value]) => {
        const start = cumulative;
        cumulative += (value / total) * 360;
        return { label, value, start, end: cumulative, deg: (value / total) * 360 };
    });

    const svgSize = 160;
    const r = 70;
    const cx = 80, cy = 80;

    let pathParts = '';
    if (segments.length === 1) {
        const s = segments[0];
        const startAngle = (-90) * Math.PI / 180;
        const endAngle = (270) * Math.PI / 180;
        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);
        pathParts = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[s.label] || '#9E9E9E'}" stroke-width="36" />`;
    } else {
        segments.forEach(s => {
            const startAngle = (s.start * Math.PI / 180 * (360 / cumulative * cumulative) / (cumulative || 1)) - Math.PI / 2;
            const actualDeg = s.end - s.start;
            const endAngle = startAngle + (actualDeg * Math.PI / 180);
            const largeArc = actualDeg > 180 ? 1 : 0;
            const x1 = cx + r * Math.cos(startAngle);
            const y1 = cy + r * Math.sin(startAngle);
            const x2 = cx + r * Math.cos(endAngle);
            const y2 = cy + r * Math.sin(endAngle);
            pathParts += `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z" fill="${colors[s.label] || '#9E9E9E'}" />`;
        });
    }

    return `
        <svg width="${svgSize}" height="${svgSize}" viewBox="0 0 ${svgSize} ${svgSize}">
            ${pathParts}
            <circle cx="${cx}" cy="${cy}" r="46" fill="white" />
            <text x="${cx}" y="${cy}" text-anchor="middle" dy="0.35em" font-size="16" font-weight="700" fill="#333">${total}</text>
        </svg>
        <div class="donut-legend">
            ${entries.map(([label, value]) => `
                <div class="legend-item">
                    <span class="legend-dot" style="background:${colors[label] || '#9E9E9E'}"></span>
                    <span>${label}: ${value} (${Math.round(value/total*100)}%)</span>
                </div>
            `).join('')}
        </div>
    `;
}

function formatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ========== Detection Page ==========
function renderDetection(container) {
    container.innerHTML = `
        <div class="detection-layout">
            <div class="upload-card">
                <div class="upload-area" id="upload-area">
                    <div class="upload-placeholder" id="upload-placeholder">
                        <div class="upload-icon">📸</div>
                        <p class="upload-text">点击或拖拽图片到此处</p>
                        <p class="upload-hint">支持 JPG / PNG / BMP / WebP 格式</p>
                    </div>
                    <img class="upload-preview" id="upload-preview" style="display:none" alt="预览">
                </div>
                <input type="file" id="file-input" accept="image/jpeg,image/png,image/bmp,image/webp">
                <div class="upload-actions">
                    <button class="btn btn-outline btn-sm" id="btn-reselect" style="display:none">重新选择</button>
                    <button class="btn btn-primary" id="btn-detect" disabled>
                        <span class="btn-text">🔍 开始检测</span>
                        <span class="btn-loader" style="display:none"></span>
                    </button>
                </div>
            </div>
            <div class="result-card" id="result-card">
                <div class="result-placeholder" id="result-placeholder">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    <p>请上传水果图片开始检测</p>
                </div>
                <div class="result-content" id="result-content"></div>
            </div>
        </div>
    `;

    bindDetectionEvents();
}

function bindDetectionEvents() {
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    const preview = document.getElementById('upload-preview');
    const placeholder = document.getElementById('upload-placeholder');
    const btnReselect = document.getElementById('btn-reselect');
    const btnDetect = document.getElementById('btn-detect');

    let selectedFile = null;

    uploadArea.addEventListener('click', () => fileInput.click());

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
    });

    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (file) handleFile(file);
    });

    function handleFile(file) {
        if (!file.type.match(/image\/(jpeg|png|bmp|webp)/)) {
            showToast('不支持的图片格式', 'error');
            return;
        }
        selectedFile = file;
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.src = e.target.result;
            preview.style.display = 'block';
            placeholder.style.display = 'none';
            uploadArea.classList.add('has-image');
            btnReselect.style.display = '';
            btnDetect.disabled = false;
        };
        reader.readAsDataURL(file);
    }

    btnReselect.addEventListener('click', () => {
        selectedFile = null;
        preview.style.display = 'none';
        placeholder.style.display = '';
        uploadArea.classList.remove('has-image');
        btnReselect.style.display = 'none';
        btnDetect.disabled = true;
        fileInput.value = '';
        resetResult();
    });

    btnDetect.addEventListener('click', async () => {
        if (!selectedFile) return;
        const btnText = btnDetect.querySelector('.btn-text');
        const btnLoader = btnDetect.querySelector('.btn-loader');
        setBtnLoading(btnDetect, btnText, btnLoader, true);
        btnDetect.querySelector('.btn-text').textContent = '检测中...';

        try {
            const formData = new FormData();
            formData.append('image', selectedFile);
            const res = await fetch(API.detect, { method: 'POST', body: formData });
            const data = await res.json();
            if (res.ok) {
                showResult(data.result);
                showToast('检测完成', 'success');
            } else {
                showToast(data.error || '检测失败', 'error');
            }
        } catch {
            showToast('网络错误', 'error');
        }

        setBtnLoading(btnDetect, btnText, btnLoader, false);
        btnDetect.querySelector('.btn-text').textContent = '🔍 开始检测';
    });
}

function showResult(result) {
    document.getElementById('result-placeholder').style.display = 'none';
    const content = document.getElementById('result-content');
    content.className = 'result-content active';

    const fruitEmojis = {
        'apple': '🍎', 'orange': '🍊', 'peach': '🍑', 'pear': '🍐',
        'grape': '🍇', 'jujube': '🫐', 'persimmon': '🟠', 'pomegranate': '🔴'
    };

    content.innerHTML = `
        <div class="result-header">
            <span class="result-fruit-icon">${fruitEmojis[result.fruit_type] || '🍎'}</span>
            <div>
                <div class="result-fruit-name">${result.fruit_name}</div>
                <span class="result-stage-badge" style="background:${result.color}">${result.stage}</span>
            </div>
        </div>
        <div class="maturity-gauge">
            <div class="gauge-label">
                <span>成熟度指数</span>
                <span style="color:${result.color};font-weight:700">${result.maturity_percent}%</span>
            </div>
            <div class="gauge-track">
                <div class="gauge-fill" style="width:${result.maturity_percent}%"></div>
            </div>
        </div>
        <div class="result-details">
            <div class="detail-item">
                <div class="detail-value">${result.sugar_content}%</div>
                <div class="detail-label">含糖量</div>
            </div>
            <div class="detail-item">
                <div class="detail-value">${result.estimated_weight}g</div>
                <div class="detail-label">预估重量</div>
            </div>
            <div class="detail-item">
                <div class="detail-value">${result.estimated_diameter}cm</div>
                <div class="detail-label">预估直径</div>
            </div>
            <div class="detail-item">
                <div class="detail-value">${result.quality}</div>
                <div class="detail-label">品质等级</div>
            </div>
            <div class="detail-item">
                <div class="detail-value">${Math.round(result.color_score*100)}%</div>
                <div class="detail-label">色泽评分</div>
            </div>
            <div class="detail-item">
                <div class="detail-value">${Math.round(result.size_score*100)}%</div>
                <div class="detail-label">大小评分</div>
            </div>
        </div>
        <div class="result-suggestion">
            <p>💡 <strong>建议：</strong>${result.suggestion}</p>
        </div>
    `;
}

function resetResult() {
    document.getElementById('result-placeholder').style.display = '';
    document.getElementById('result-content').className = 'result-content';
}

// ========== Video Detection Page ==========
function renderVideoDetection(container) {
    container.innerHTML = `
        <div class="video-tabs">
            <button class="video-tab active" data-vtab="upload">📁 上传视频文件</button>
            <button class="video-tab" data-vtab="webcam">📹 摄像头实时采集</button>
        </div>
        <div id="video-tab-content"></div>
        <div id="video-result-area"></div>
    `;

    renderVideoUploadTab();
    bindVideoTabEvents();
}

function bindVideoTabEvents() {
    document.querySelectorAll('.video-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.video-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const mode = tab.dataset.vtab;
            if (mode === 'upload') renderVideoUploadTab();
            else renderWebcamTab();
        });
    });
}

// ---------- Upload tab ----------
function renderVideoUploadTab() {
    const content = document.getElementById('video-tab-content');
    content.innerHTML = `
        <div class="video-layout">
            <div class="video-upload-card">
                <div class="video-upload-area" id="video-upload-area">
                    <div id="video-upload-placeholder">
                        <div class="video-upload-icon">🎬</div>
                        <p class="video-upload-text">点击或拖拽视频文件到此处</p>
                        <p class="video-upload-hint">支持 MP4 / AVI / MOV / MKV / WebM 格式</p>
                    </div>
                    <div class="video-preview-wrap" id="video-preview-wrap" style="display:none">
                        <video id="video-preview" muted></video>
                        <div class="video-preview-overlay" id="video-preview-overlay">▶</div>
                    </div>
                </div>
                <input type="file" id="video-input" accept="video/*">
                <div class="video-upload-actions">
                    <button class="btn btn-outline btn-sm" id="btn-video-reselect" style="display:none">重新选择</button>
                    <button class="btn btn-primary" id="btn-video-detect" disabled>
                        <span class="btn-text">🔍 开始视频检测</span>
                        <span class="btn-loader" style="display:none"></span>
                    </button>
                </div>
            </div>
            <div class="video-result-card" id="video-info-card">
                <div class="result-placeholder" id="video-result-placeholder">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
                    <p>请上传视频文件开始检测</p>
                    <p style="font-size:0.8rem;margin-top:8px">系统将逐帧分析视频中的水果成熟度</p>
                </div>
            </div>
        </div>
    `;
    bindVideoUploadEvents();
}

function bindVideoUploadEvents() {
    const uploadArea = document.getElementById('video-upload-area');
    const fileInput = document.getElementById('video-input');
    const previewWrap = document.getElementById('video-preview-wrap');
    const videoPreview = document.getElementById('video-preview');
    const previewOverlay = document.getElementById('video-preview-overlay');
    const placeholder = document.getElementById('video-upload-placeholder');
    const btnReselect = document.getElementById('btn-video-reselect');
    const btnDetect = document.getElementById('btn-video-detect');

    let selectedVideoFile = null;

    uploadArea.addEventListener('click', () => fileInput.click());

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) handleVideoFile(file);
    });

    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (file) handleVideoFile(file);
    });

    previewOverlay.addEventListener('click', (e) => {
        e.stopPropagation();
        if (videoPreview.paused) {
            videoPreview.play();
            previewOverlay.style.opacity = '0';
        } else {
            videoPreview.pause();
            previewOverlay.style.opacity = '1';
        }
    });

    videoPreview.addEventListener('play', () => { previewOverlay.style.opacity = '0'; });
    videoPreview.addEventListener('pause', () => { previewOverlay.style.opacity = '1'; });
    videoPreview.addEventListener('ended', () => { previewOverlay.style.opacity = '1'; });

    function handleVideoFile(file) {
        if (!file.type.match(/video\//)) {
            showToast('请选择有效的视频文件', 'error');
            return;
        }
        if (file.size > 200 * 1024 * 1024) {
            showToast('视频文件不能超过200MB', 'warning');
            return;
        }
        selectedVideoFile = file;
        const url = URL.createObjectURL(file);
        videoPreview.src = url;
        previewWrap.style.display = 'block';
        placeholder.style.display = 'none';
        btnReselect.style.display = '';
        btnDetect.disabled = false;
    }

    btnReselect.addEventListener('click', () => {
        selectedVideoFile = null;
        if (videoPreview.src) URL.revokeObjectURL(videoPreview.src);
        videoPreview.src = '';
        previewWrap.style.display = 'none';
        placeholder.style.display = '';
        btnReselect.style.display = 'none';
        btnDetect.disabled = true;
        fileInput.value = '';
        resetVideoResult();
    });

    btnDetect.addEventListener('click', async () => {
        if (!selectedVideoFile) return;
        await processVideoFile(selectedVideoFile, btnDetect);
    });
}

async function processVideoFile(file, btnDetect) {
    const btnText = btnDetect.querySelector('.btn-text');
    const btnLoader = btnDetect.querySelector('.btn-loader');
    setBtnLoading(btnDetect, btnText, btnLoader, true);
    btnDetect.querySelector('.btn-text').textContent = '检测中...';

    showProcessingOverlay();

    try {
        const formData = new FormData();
        formData.append('video', file);
        const res = await fetch(API.videoDetect, { method: 'POST', body: formData });
        const data = await res.json();
        hideProcessingOverlay();

        if (res.ok) {
            showVideoResult(data.result);
            showToast('视频检测完成', 'success');
        } else {
            showToast(data.error || '检测失败', 'error');
        }
    } catch {
        hideProcessingOverlay();
        showToast('网络错误', 'error');
    }

    setBtnLoading(btnDetect, btnText, btnLoader, false);
    btnDetect.querySelector('.btn-text').textContent = '🔍 开始视频检测';
}

function showProcessingOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'video-processing-overlay';
    overlay.id = 'processing-overlay';
    overlay.innerHTML = `
        <div class="video-processing-card">
            <div class="spinner"></div>
            <p>正在分析视频中的水果成熟度...</p>
            <p style="font-size:0.8rem;color:var(--text-light);margin-top:4px">正在逐帧提取和分析，请稍候</p>
            <div class="progress-bar-wrap">
                <div class="progress-bar-fill" id="progress-bar-fill" style="width:0%"></div>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    // simulate progress
    let p = 0;
    const interval = setInterval(() => {
        p += Math.random() * 15;
        if (p > 90) p = 90;
        const fill = document.getElementById('progress-bar-fill');
        if (fill) fill.style.width = Math.round(p) + '%';
    }, 400);
    overlay._interval = interval;
}

function hideProcessingOverlay() {
    const overlay = document.getElementById('processing-overlay');
    if (overlay) {
        clearInterval(overlay._interval);
        overlay.remove();
    }
}

function showVideoResult(result) {
    const container = document.getElementById('video-result-area');
    container.innerHTML = `
        <div class="video-result-card" style="margin-top:24px">
            <div class="result-header">
                <span class="result-fruit-icon">🎬</span>
                <div>
                    <div class="result-fruit-name">${result.fruit_name} · 视频分析报告</div>
                    <span class="result-stage-badge" style="background:${result.overall_color}">${result.overall_stage}</span>
                </div>
            </div>
            <div class="maturity-gauge">
                <div class="gauge-label">
                    <span>综合成熟度指数</span>
                    <span style="color:${result.overall_color};font-weight:700">${result.avg_maturity_percent}%</span>
                </div>
                <div class="gauge-track">
                    <div class="gauge-fill" style="width:${result.avg_maturity_percent}%"></div>
                </div>
            </div>
            <div class="video-result-summary">
                <div class="video-summary-item">
                    <div class="value">${result.total_duration}s</div>
                    <div class="label">视频时长</div>
                </div>
                <div class="video-summary-item">
                    <div class="value">${result.frame_count}</div>
                    <div class="label">分析帧数</div>
                </div>
                <div class="video-summary-item">
                    <div class="value">${result.avg_maturity_percent}%</div>
                    <div class="label">平均成熟度</div>
                </div>
                <div class="video-summary-item">
                    <div class="value">${result.quality}</div>
                    <div class="label">综合品质</div>
                </div>
            </div>
            <div class="result-suggestion">
                <p>💡 <strong>建议：</strong>${result.suggestion}</p>
            </div>
        </div>
        <div class="video-result-card">
            <div class="timeline-section">
                <h3>📊 逐帧检测时间线</h3>
                <div class="timeline">
                    ${result.frames.map(f => `
                        <div class="timeline-item" style="border-left-color:${f.color}">
                            <div class="timeline-header">
                                <span class="timeline-frame">第 ${f.frame} 帧</span>
                                <span class="timeline-time">⏱ ${f.time}s</span>
                            </div>
                            <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
                                <div style="flex:1;height:8px;border-radius:4px;background:#e8e8e8">
                                    <div style="height:100%;border-radius:4px;background:${f.color};width:${f.maturity_percent}%"></div>
                                </div>
                                <span style="font-weight:700;color:${f.color};font-size:0.9rem">${f.maturity_percent}%</span>
                                <span style="font-size:0.8rem;padding:2px 10px;border-radius:12px;background:${f.color}20;color:${f.color};font-weight:600">${f.stage}</span>
                            </div>
                            <div class="timeline-details">
                                <span>含糖量 <strong>${f.sugar_content}%</strong></span>
                                <span>重量 <strong>${f.estimated_weight}g</strong></span>
                                <span>直径 <strong>${f.estimated_diameter}cm</strong></span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    container.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // also update the video info card
    const infoCard = document.getElementById('video-info-card');
    if (infoCard) {
        const placeholder = document.getElementById('video-result-placeholder');
        if (placeholder) placeholder.style.display = 'none';
    }
}

function resetVideoResult() {
    const resultArea = document.getElementById('video-result-area');
    if (resultArea) resultArea.innerHTML = '';
    const placeholder = document.getElementById('video-result-placeholder');
    if (placeholder) placeholder.style.display = '';
}

// ---------- Webcam tab ----------
function renderWebcamTab() {
    const content = document.getElementById('video-tab-content');
    content.innerHTML = `
        <div class="video-layout">
            <div class="webcam-container">
                <div class="webcam-view">
                    <video id="webcam-video" autoplay playsinline muted></video>
                </div>
                <div class="webcam-controls">
                    <span class="webcam-status idle" id="webcam-status">
                        <span class="recording-dot" style="display:none"></span>
                        <span id="webcam-status-text">摄像头就绪</span>
                    </span>
                    <button class="btn btn-outline btn-sm" id="btn-start-webcam">
                        📷 开启摄像头
                    </button>
                    <button class="btn btn-accent btn-sm" id="btn-capture-frame" disabled>
                        📸 抓取当前帧检测
                    </button>
                    <button class="btn btn-primary btn-sm" id="btn-record-seq" disabled>
                        ⏺ 连续采集 (5帧)
                    </button>
                </div>
            </div>
            <div class="video-result-card" id="webcam-result-card">
                <div class="result-placeholder" id="webcam-result-placeholder">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    <p>开启摄像头并抓取帧进行成熟度检测</p>
                </div>
            </div>
        </div>
    `;
    bindWebcamEvents();
}

function bindWebcamEvents() {
    const video = document.getElementById('webcam-video');
    const btnStart = document.getElementById('btn-start-webcam');
    const btnCapture = document.getElementById('btn-capture-frame');
    const btnRecord = document.getElementById('btn-record-seq');
    const statusEl = document.getElementById('webcam-status');
    const statusText = document.getElementById('webcam-status-text');
    const statusDot = statusEl.querySelector('.recording-dot');

    let stream = null;
    let isRecording = false;

    btnStart.addEventListener('click', async () => {
        if (stream) {
            stopWebcam(stream, video, btnStart, btnCapture, btnRecord, statusEl, statusText, statusDot);
            return;
        }
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
            video.srcObject = stream;
            btnStart.textContent = '⏹ 关闭摄像头';
            btnStart.classList.add('btn-danger');
            btnStart.classList.remove('btn-outline');
            btnCapture.disabled = false;
            btnRecord.disabled = false;
            statusText.textContent = '摄像头已开启';
        } catch {
            showToast('无法访问摄像头，请检查权限设置', 'error');
        }
    });

    btnCapture.addEventListener('click', async () => {
        if (!stream) return;
        const blob = captureFrame(video);
        if (!blob) return;
        await detectWebcamFrame(blob);
    });

    btnRecord.addEventListener('click', async () => {
        if (!stream || isRecording) return;
        isRecording = true;
        btnRecord.disabled = true;
        btnCapture.disabled = true;
        statusEl.className = 'webcam-status recording';
        statusDot.style.display = '';
        statusText.textContent = '采集中...';

        const frames = [];
        const totalFrames = 5;
        for (let i = 0; i < totalFrames; i++) {
            statusText.textContent = `采集中 ${i + 1}/${totalFrames}...`;
            await sleep(800);
            const blob = captureFrame(video);
            if (blob) frames.push({ blob, index: i + 1 });
        }

        statusText.textContent = '分析中...';
        await showWebcamSequenceResult(frames);

        isRecording = false;
        btnRecord.disabled = false;
        btnCapture.disabled = false;
        statusEl.className = 'webcam-status idle';
        statusDot.style.display = 'none';
        statusText.textContent = '摄像头已开启';
    });
}

function stopWebcam(stream, video, btnStart, btnCapture, btnRecord, statusEl, statusText, statusDot) {
    stream.getTracks().forEach(t => t.stop());
    video.srcObject = null;
    btnStart.textContent = '📷 开启摄像头';
    btnStart.classList.remove('btn-danger');
    btnStart.classList.add('btn-outline');
    btnCapture.disabled = true;
    btnRecord.disabled = true;
    statusEl.className = 'webcam-status idle';
    statusDot.style.display = 'none';
    statusText.textContent = '摄像头就绪';
}

function captureFrame(video) {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    return dataURIToBlob(canvas.toDataURL('image/jpeg', 0.9));
}

function dataURIToBlob(dataURI) {
    const parts = dataURI.split(',');
    const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
    const bytes = atob(parts[1]);
    const arr = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    return new Blob([arr], { type: mime });
}

async function detectWebcamFrame(blob) {
    const card = document.getElementById('webcam-result-card');
    const placeholder = document.getElementById('webcam-result-placeholder');
    const existingContent = card.querySelector('.result-content');
    if (existingContent) existingContent.remove();
    if (placeholder) placeholder.style.display = 'none';

    // show loading
    const loadingEl = document.createElement('div');
    loadingEl.className = 'result-placeholder';
    loadingEl.innerHTML = '<div class="spinner" style="width:32px;height:32px;border:3px solid #e8e8e8;border-top-color:var(--primary);border-radius:50%;animation:spin 0.6s linear infinite;margin:0 auto 16px"></div><p>检测中...</p>';
    loadingEl.id = 'webcam-loading';
    card.appendChild(loadingEl);

    try {
        const formData = new FormData();
        formData.append('image', blob, 'webcam-frame.jpg');
        const res = await fetch(API.detect, { method: 'POST', body: formData });
        const data = await res.json();
        document.getElementById('webcam-loading')?.remove();

        if (res.ok) {
            const resultDiv = document.createElement('div');
            resultDiv.className = 'result-content active';
            resultDiv.innerHTML = buildFrameResultHTML(data.result, '摄像头实时检测');
            card.appendChild(resultDiv);
            showToast('检测完成', 'success');
        } else {
            placeholder.style.display = '';
            document.getElementById('webcam-loading')?.remove();
            showToast(data.error || '检测失败', 'error');
        }
    } catch {
        document.getElementById('webcam-loading')?.remove();
        placeholder.style.display = '';
        showToast('检测失败', 'error');
    }
}

async function showWebcamSequenceResult(frames) {
    const card = document.getElementById('webcam-result-card');
    const placeholder = document.getElementById('webcam-result-placeholder');
    if (placeholder) placeholder.style.display = 'none';
    document.getElementById('webcam-loading')?.remove();
    const existingContent = card.querySelector('.result-content');
    if (existingContent) existingContent.remove();

    const results = [];
    for (const f of frames) {
        const formData = new FormData();
        formData.append('image', f.blob, `frame-${f.index}.jpg`);
        try {
            const res = await fetch(API.detect, { method: 'POST', body: formData });
            const data = await res.json();
            if (res.ok) results.push({ ...data.result, frame: f.index });
        } catch {}
    }

    if (results.length === 0) {
        showToast('所有帧检测失败', 'error');
        return;
    }

    const avgScore = Math.round(results.reduce((s, r) => s + r.maturity_percent, 0) / results.length);
    const stageColors = { '未成熟': '#4CAF50', '半成熟': '#FF9800', '成熟': '#FF5722', '完熟': '#F44336' };
    const stages = results.map(r => r.stage);
    const mostStage = stages.sort((a, b) => stages.filter(s => s === a).length - stages.filter(s => s === b).length).pop();

    let html = `<div class="result-content active">`;
    html += `<h3 style="margin-bottom:16px">📹 摄像头连续采集报告 (${results.length} 帧)</h3>`;
    html += `<div class="result-header">
        <span class="result-fruit-icon">📸</span>
        <div>
            <div class="result-fruit-name">连续帧检测结果</div>
            <span class="result-stage-badge" style="background:${stageColors[mostStage] || '#888'}">平均 ${avgScore}%</span>
        </div>
    </div>`;
    html += `<div class="video-result-summary">
        <div class="video-summary-item"><div class="value">${results.length}</div><div class="label">检测帧数</div></div>
        <div class="video-summary-item"><div class="value">${avgScore}%</div><div class="label">平均成熟度</div></div>
        <div class="video-summary-item"><div class="value">${mostStage}</div><div class="label">主要阶段</div></div>
    </div>`;
    html += `<div class="timeline">`;
    results.forEach(r => {
        html += `<div class="timeline-item" style="border-left-color:${r.color}">
            <div class="timeline-header">
                <span class="timeline-frame">第 ${r.frame} 帧</span>
                <span class="result-stage-badge" style="background:${r.color};font-size:0.75rem">${r.stage}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
                <div style="flex:1;height:8px;border-radius:4px;background:#e8e8e8">
                    <div style="height:100%;border-radius:4px;background:${r.color};width:${r.maturity_percent}%"></div>
                </div>
                <span style="font-weight:700;color:${r.color}">${r.maturity_percent}%</span>
            </div>
        </div>`;
    });
    html += `</div></div>`;

    const resultDiv = document.createElement('div');
    resultDiv.className = 'result-content active';
    resultDiv.innerHTML = html;
    card.appendChild(resultDiv);
    showToast('连续采集检测完成', 'success');
}

function buildFrameResultHTML(result, title) {
    const fruitEmojis = {
        'apple': '🍎', 'orange': '🍊', 'peach': '🍑', 'pear': '🍐',
        'grape': '🍇', 'jujube': '🫐', 'persimmon': '🟠', 'pomegranate': '🔴'
    };
    return `
        <h3 style="margin-bottom:16px">📸 ${title}</h3>
        <div class="result-header">
            <span class="result-fruit-icon">${fruitEmojis[result.fruit_type] || '🍎'}</span>
            <div>
                <div class="result-fruit-name">${result.fruit_name}</div>
                <span class="result-stage-badge" style="background:${result.color}">${result.stage}</span>
            </div>
        </div>
        <div class="maturity-gauge">
            <div class="gauge-label"><span>成熟度指数</span><span style="color:${result.color};font-weight:700">${result.maturity_percent}%</span></div>
            <div class="gauge-track"><div class="gauge-fill" style="width:${result.maturity_percent}%"></div></div>
        </div>
        <div class="result-details">
            <div class="detail-item"><div class="detail-value">${result.sugar_content}%</div><div class="detail-label">含糖量</div></div>
            <div class="detail-item"><div class="detail-value">${result.estimated_weight}g</div><div class="detail-label">预估重量</div></div>
            <div class="detail-item"><div class="detail-value">${result.estimated_diameter}cm</div><div class="detail-label">预估直径</div></div>
            <div class="detail-item"><div class="detail-value">${result.quality}</div><div class="detail-label">品质等级</div></div>
        </div>
        <div class="result-suggestion"><p>💡 <strong>建议：</strong>${result.suggestion}</p></div>
    `;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ========== History Page ==========
async function renderHistory(container, page = 1) {
    container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-light)">加载中...</div>';

    let data;
    try {
        const params = new URLSearchParams({
            page, per_page: 10,
            fruit_type: document.getElementById('filter-fruit')?.value || '',
            stage: document.getElementById('filter-stage')?.value || ''
        });
        const res = await fetch(`${API.records}?${params}`);
        data = await res.json();
    } catch {
        container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--danger)">加载失败</div>';
        return;
    }

    container.innerHTML = `
        <div class="history-toolbar">
            <select id="filter-fruit">
                <option value="">全部水果</option>
                <option value="apple">苹果</option>
                <option value="orange">橘子</option>
                <option value="peach">桃子</option>
                <option value="pear">梨</option>
                <option value="grape">葡萄</option>
                <option value="jujube">冬枣</option>
                <option value="persimmon">柿子</option>
                <option value="pomegranate">石榴</option>
            </select>
            <select id="filter-stage">
                <option value="">全部阶段</option>
                <option value="unripe">未成熟</option>
                <option value="semi-ripe">半成熟</option>
                <option value="ripe">成熟</option>
                <option value="fully-ripe">完熟</option>
            </select>
            <button class="btn btn-outline btn-sm" id="btn-filter">筛选</button>
            <span class="history-count">共 ${data.total} 条记录</span>
        </div>
        ${data.records.length === 0 ? `
            <div class="table-wrapper">
                <div class="history-empty">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    <p>暂无检测记录</p>
                </div>
            </div>
        ` : `
            <div class="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>图片</th>
                            <th>水果</th>
                            <th>成熟度</th>
                            <th>阶段</th>
                            <th>品质</th>
                            <th>含糖量</th>
                            <th>重量</th>
                            <th>检测时间</th>
                            <th>操作</th>
                    </thead>
                    <tbody>
                        ${data.records.map(r => `
                            <tr>
                                <td><img src="${r.image}" class="table-img" alt="${r.fruit_name}" onclick="openImagePreview('${r.image}')" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 56 56%22><rect fill=%22%23e8f0e8%22 width=%2256%22 height=%2256%22/><text x=%2228%22 y=%2232%22 text-anchor=%22middle%22 font-size=%2218%22>🍎</text></svg>'"></td>
                                <td><strong>${r.fruit_name}</strong></td>
                                <td>
                                    <div style="display:flex;align-items:center;gap:8px">
                                        <div style="flex:1;height:6px;border-radius:3px;background:#e8e8e8">
                                            <div style="height:100%;border-radius:3px;background:${r.color};width:${r.maturity_percent}%"></div>
                                        </div>
                                        <span style="font-weight:600;font-size:0.85rem">${r.maturity_percent}%</span>
                                    </div>
                                </td>
                                <td><span style="color:${r.color};font-weight:600">${r.stage}</span></td>
                                <td>${r.quality}</td>
                                <td>${r.sugar_content}%</td>
                                <td>${r.estimated_weight}g</td>
                                <td style="font-size:0.82rem;color:var(--text-light)">${formatTime(r.analyzed_at)}</td>
                                <td><button class="btn btn-danger btn-sm" onclick="deleteRecord('${r.id}')">删除</button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            <div class="pagination">
                ${renderPagination(data.page, data.total_pages)}
            </div>
        `}
    `;

    bindHistoryEvents();
}

function bindHistoryEvents() {
    document.getElementById('btn-filter')?.addEventListener('click', async () => {
        const container = document.getElementById('page-content');
        await renderHistory(container);
    });

    document.querySelectorAll('.pagination button').forEach(btn => {
        btn.addEventListener('click', async () => {
            const page = parseInt(btn.dataset.page);
            if (page) {
                const container = document.getElementById('page-content');
                await renderHistory(container, page);
            }
        });
    });
}

function renderPagination(current, total) {
    if (total <= 1) return '';
    let html = '';
    html += `<button data-page="1" ${current === 1 ? 'disabled' : ''}>«</button>`;
    html += `<button data-page="${Math.max(1, current - 1)}" ${current === 1 ? 'disabled' : ''}>‹</button>`;
    for (let i = 1; i <= total; i++) {
        html += `<button data-page="${i}" class="${i === current ? 'active' : ''}">${i}</button>`;
    }
    html += `<button data-page="${Math.min(total, current + 1)}" ${current === total ? 'disabled' : ''}>›</button>`;
    html += `<button data-page="${total}" ${current === total ? 'disabled' : ''}>»</button>`;
    html += `<span>${current} / ${total}</span>`;
    return html;
}

async function deleteRecord(id) {
    if (!confirm('确定删除这条检测记录吗？')) return;
    try {
        const res = await fetch(API.record(id), { method: 'DELETE' });
        if (res.ok) {
            showToast('删除成功', 'success');
            navigateTo('history');
        } else {
            const data = await res.json();
            showToast(data.error || '删除失败', 'error');
        }
    } catch {
        showToast('网络错误', 'error');
    }
}

// ========== Image Preview ==========
function openImagePreview(src) {
    const modal = document.getElementById('image-modal');
    document.getElementById('modal-image').src = src;
    modal.style.display = 'flex';
}

function bindModalClose() {
    document.getElementById('modal-close').addEventListener('click', () => {
        document.getElementById('image-modal').style.display = 'none';
    });
    document.getElementById('image-modal').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
            document.getElementById('image-modal').style.display = 'none';
        }
    });
}

// ========== About Page ==========
function renderAbout(container) {
    container.innerHTML = `
        <div class="about-card">
            <h3>🍎 关于果园成熟度检测系统</h3>
            <p>
                本系统是一款基于计算机视觉技术的果园水果成熟度智能检测平台。
                通过上传水果图片，系统能够自动识别水果种类、分析成熟阶段，
                并给出采摘建议，帮助果农科学管理果园采摘计划。
            </p>
            <div class="about-features">
                <div class="feature-item">
                    <div class="feature-icon">🔍</div>
                    <h4>智能识别</h4>
                    <p>自动识别多种水果类型</p>
                </div>
                <div class="feature-item">
                    <div class="feature-icon">📊</div>
                    <h4>成熟度分析</h4>
                    <p>多维度评估成熟状态</p>
                </div>
                <div class="feature-item">
                    <div class="feature-icon">💡</div>
                    <h4>采摘建议</h4>
                    <p>科学指导采摘时机</p>
                </div>
                <div class="feature-item">
                    <div class="feature-icon">📋</div>
                    <h4>记录管理</h4>
                    <p>完整追溯检测历史</p>
                </div>
                <div class="feature-item">
                    <div class="feature-icon">📈</div>
                    <h4>数据看板</h4>
                    <p>可视化果园整体状态</p>
                </div>
                <div class="feature-item">
                    <div class="feature-icon">🔒</div>
                    <h4>安全登录</h4>
                    <p>账号隔离数据安全</p>
                </div>
            </div>
            <p style="margin-top:24px;color:var(--text-light);font-size:0.9rem">
                <strong>版本：</strong>v1.0.0<br>
                <strong>技术栈：</strong>Python Flask + HTML5 + CSS3 + JavaScript<br>
                <strong>支持水果：</strong>苹果、橘子、桃子、梨、葡萄、冬枣、柿子、石榴
            </p>
        </div>
    `;
}
