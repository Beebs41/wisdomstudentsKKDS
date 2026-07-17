// js/dashboard.js
let currentUserAccessLevel = ""; let userVisibleData = "ALL";     
let globalCamps = []; let globalStudents = [];
let globalQuizzes = []; let globalQuestions = [];
let globalSettings = {}; 
let currentMainView = 'camp'; let activeEntityName = ""; let currentFilteredStudents = [];
let currentSortColumn = 'rawTime'; let currentSortDir = 'desc';

// Chart.js Instances
let genderChartInstance = null; let zoneChartInstance = null;
let trendChartInstance = null; let paymentChartInstance = null; let classChartInstance = null;

const tableColumns = [
    { id: 'timestamp', label: 'Registered On', sortable: true, sortKey: 'rawTime' },
    { id: 'id', label: 'Reg ID', sortable: true, sortKey: 'id' }, 
    { id: 'name', label: 'Name', sortable: true, sortKey: 'name' }, 
    { id: 'gender', label: 'Gender', sortable: false },
    { id: 'class', label: 'Class', sortable: true, sortKey: 'class' }, 
    { id: 'school', label: 'School', sortable: true, sortKey: 'school' }, 
    { id: 'phone', label: 'Phone / Actions', sortable: false },
    { id: 'verification', label: 'OCR Status', sortable: true, sortKey: 'verification' }, 
    { id: 'status', label: 'Admin Status', sortable: true, sortKey: 'status' },
    { id: 'zone', label: 'Zone', sortable: true, sortKey: 'zone' }, 
    { id: 'camp', label: 'Camp', sortable: true, sortKey: 'camp' }, 
    { id: 'payment', label: 'Pay Mode', sortable: false }, 
    { id: 'transId', label: 'Trans. ID', sortable: false }
];

// Boot up the Native App Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./js/sw.js')
            .then(reg => console.log('Native App Engine Ready!'))
            .catch(err => console.log('Engine failed: ', err));
    });
}

window.addEventListener('DOMContentLoaded', () => {
    if (sessionStorage.getItem('adminLoggedIn') === 'true') {
        const data = JSON.parse(sessionStorage.getItem('adminData'));
        loadDashboard(data);
    }
});

function handleLogin(event) {
    event.preventDefault();
    const btn = document.getElementById("login-btn"); 
    const u = document.getElementById("username").value; 
    const p = document.getElementById("password").value;
    btn.innerText = "Authenticating..."; btn.disabled = true;

    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "login", username: u, password: p }) })
    .then(res => res.json()).then(data => {
        if (data.result === "success") {
            sessionStorage.setItem('adminUser', u); sessionStorage.setItem('adminPass', p);
            sessionStorage.setItem('adminLoggedIn', 'true');
            sessionStorage.setItem('adminData', JSON.stringify(data)); 
            loadDashboard(data); 
        } else {
            btn.innerText = "Secure Login"; btn.disabled = false;
            document.getElementById("login-error").innerText = data.message || "Invalid Credentials";
            document.getElementById("login-error").style.display = "block";
        }
    }).catch(err => {
        btn.innerText = "Secure Login"; btn.disabled = false;
        document.getElementById("login-error").innerText = "Network Error.";
        document.getElementById("login-error").style.display = "block";
    });
}

function logOut() { sessionStorage.clear(); window.location.reload(); }

function refreshDashboardData() {
    const btn = document.getElementById('refresh-dash-btn'); const originalText = btn.innerHTML;
    btn.innerHTML = "Refreshing..."; btn.disabled = true;
    const u = sessionStorage.getItem('adminUser'); const p = sessionStorage.getItem('adminPass');
    
    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "login", username: u, password: p }) })
    .then(res => res.json()).then(data => {
        if (data.result === "success") {
            sessionStorage.setItem('adminData', JSON.stringify(data));
            currentUserAccessLevel = data.accessLevel || "ALL"; userVisibleData = data.visibleData || "ALL";
            globalStudents = data.students || [];
            
            fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "getAdminQuizData" }) })
            .then(r => r.json()).then(qData => {
                if (qData.result === "success") { globalQuizzes = qData.quizzes || []; globalQuestions = qData.questions || []; }
                fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "getSystemSettings" }) })
                .then(r => r.json()).then(sData => {
                    btn.innerHTML = originalText; btn.disabled = false;
                    if (sData.result === "success") { 
                        globalSettings = sData.settings || {}; 
                        if(sData.camps && sData.camps.length > 0) globalCamps = sData.camps; 
                    }
                    switchMainView(sessionStorage.getItem('currentView') || 'camp');
                    let savedModal = sessionStorage.getItem('currentModal');
                    if(savedModal && document.getElementById("details-modal").style.display === "flex") { openDetails(savedModal); }
                });
            });
        } else { btn.innerHTML = originalText; btn.disabled = false; }
    });
}

function loadDashboard(data) {
    currentUserAccessLevel = data.accessLevel || "ALL"; userVisibleData = data.visibleData || "ALL";
    globalStudents = data.students || [];
    document.getElementById("login-screen").style.display = "none"; 
    document.getElementById("dashboard-screen").style.display = "block";
    document.getElementById("user-role-badge").innerText = data.roleTitle || "Admin";
    document.getElementById("header-logout-container").style.display = "block";

    if(String(currentUserAccessLevel).toUpperCase() === 'ALL') document.getElementById('view-toggle-container').style.display = 'flex';
    
    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "getAdminQuizData" }) })
    .then(r => r.json()).then(qData => {
        if (qData.result === "success") { globalQuizzes = qData.quizzes || []; globalQuestions = qData.questions || []; }
        fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "getSystemSettings" }) })
        .then(r => r.json()).then(sData => {
            if (sData.result === "success") { 
                globalSettings = sData.settings || {}; 
                if(sData.camps && sData.camps.length > 0) globalCamps = sData.camps; 
            }
            switchMainView(sessionStorage.getItem('currentView') || 'camp');
        });
    });
}

let html5QrcodeScanner = null;

function switchMainView(mode) {
    currentMainView = mode; sessionStorage.setItem('currentView', mode);
    ['camp', 'zone', 'quiz', 'settings', 'scanner'].forEach(id => {
        let btn = document.getElementById(`btn-view-${id}`);
        if(btn) btn.classList.toggle('active', mode === id);
    });

    ['view-camps-zones', 'view-quizzes', 'view-settings', 'view-scanner'].forEach(id => {
        let view = document.getElementById(id);
        if(view) view.classList.add('hidden');
    });

    if (mode === 'camp' || mode === 'zone') {
        document.getElementById('view-camps-zones').classList.remove('hidden');
        if (mode === 'camp') renderCampCards(); else renderZoneCards();
    } else if (mode === 'quiz') {
        document.getElementById('view-quizzes').classList.remove('hidden');
        document.getElementById('quiz-list-view').classList.remove('hidden');
        document.getElementById('quiz-editor-view').classList.add('hidden');
        renderQuizGrid();
    } else if (mode === 'settings') {
        document.getElementById('view-settings').classList.remove('hidden');
        renderSettingsUI();
    } else if (mode === 'scanner') {
        document.getElementById('view-scanner').classList.remove('hidden');
        startScanner();
    }

    // Stop camera if leaving scanner view to save battery
    if (mode !== 'scanner' && html5QrcodeScanner) {
        html5QrcodeScanner.clear().catch(err => console.log(err));
        html5QrcodeScanner = null;
    }
}

function renderMetricsDashboard() {
    const totalRegs = globalStudents.length;
    let totalRev = 0; let boys = 0; let girls = 0; 
    let zoneCounts = {}; let payCounts = { 'UPI': 0, 'Cash': 0 }; let classCounts = {}; let dateMap = {};

    globalStudents.forEach(s => {
        if(String(s.gender).toLowerCase() === 'boy') boys++; else if(String(s.gender).toLowerCase() === 'girl') girls++;
        let z = s.zone || 'Unknown'; zoneCounts[z] = (zoneCounts[z] || 0) + 1;
        let camp = globalCamps.find(c => c.CampName === s.camp);
        if(camp && camp.Fee && !isNaN(parseInt(camp.Fee))) { totalRev += parseInt(camp.Fee); }
        let pay = String(s.payment || '').toLowerCase();
        if(pay.includes('upi')) payCounts['UPI']++; else if(pay.includes('cash')) payCounts['Cash']++;
        let cls = s.class || 'Unknown'; classCounts[cls] = (classCounts[cls] || 0) + 1;

        if(s.timestamp || s.rawTime) {
            let d = new Date(s.timestamp || s.rawTime);
            if(!isNaN(d.getTime())) { let key = d.toISOString().split('T')[0]; dateMap[key] = (dateMap[key] || 0) + 1; }
        }
    });

    document.getElementById('m-total-regs').innerText = totalRegs;
    document.getElementById('m-total-rev').innerText = "₹" + totalRev.toLocaleString('en-IN');

    const isDark = document.body.classList.contains('dark-theme');
    const textColor = isDark ? '#cbd5e0' : '#4a5568'; const gridColor = isDark ? '#334155' : '#edf2f7';
    const commonOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: textColor, font: {family: 'Segoe UI', weight: 'bold'} } } } };

    if(genderChartInstance) genderChartInstance.destroy();
    genderChartInstance = new Chart(document.getElementById('genderChart'), {
        type: 'doughnut', data: { labels: ['Boys', 'Girls'], datasets: [{ data: [boys, girls], backgroundColor: ['#3182ce', '#d53f8c'], borderWidth: 0 }] },
        options: { ...commonOptions, cutout: '70%', plugins: { legend: { position: 'right', labels: commonOptions.plugins.legend.labels } } }
    });

    if(zoneChartInstance) zoneChartInstance.destroy();
    const sortedZones = Object.keys(zoneCounts).sort((a,b) => zoneCounts[b] - zoneCounts[a]).slice(0, 5);
    zoneChartInstance = new Chart(document.getElementById('zoneChart'), {
        type: 'bar', data: { labels: sortedZones, datasets: [{ label: 'Students', data: sortedZones.map(z => zoneCounts[z]), backgroundColor: '#38a169', borderRadius: 4 }] },
        options: { ...commonOptions, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: {color: gridColor}, ticks: {color: textColor} }, x: { grid: {display: false}, ticks: {color: textColor} } } }
    });

    if(trendChartInstance) trendChartInstance.destroy();
    const sortedDates = Object.keys(dateMap).sort();
    const trendLabels = sortedDates.map(d => new Date(d).toLocaleDateString('en-GB', {day:'numeric', month:'short'}));
    trendChartInstance = new Chart(document.getElementById('trendChart'), {
        type: 'line', data: { labels: trendLabels, datasets: [{ label: 'Sign-ups', data: sortedDates.map(d => dateMap[d]), borderColor: '#d69e2e', backgroundColor: 'rgba(214, 158, 46, 0.2)', borderWidth: 3, tension: 0.4, fill: true }] },
        options: { ...commonOptions, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: {color: gridColor}, ticks: {color: textColor, stepSize: 1} }, x: { grid: {display: false}, ticks: {color: textColor} } } }
    });

    if(paymentChartInstance) paymentChartInstance.destroy();
    paymentChartInstance = new Chart(document.getElementById('paymentChart'), {
        type: 'doughnut', data: { labels: ['UPI', 'Cash'], datasets: [{ data: [payCounts['UPI'], payCounts['Cash']], backgroundColor: ['#805ad5', '#38a169'], borderWidth: 0 }] },
        options: { ...commonOptions, cutout: '70%', plugins: { legend: { position: 'bottom', labels: commonOptions.plugins.legend.labels } } }
    });

    if(classChartInstance) classChartInstance.destroy();
    const sortedClasses = Object.keys(classCounts).sort((a,b) => (parseInt(a.replace(/\D/g,''))||0) - (parseInt(b.replace(/\D/g,''))||0));
    classChartInstance = new Chart(document.getElementById('classChart'), {
        type: 'bar', data: { labels: sortedClasses, datasets: [{ label: 'Students', data: sortedClasses.map(c => classCounts[c]), backgroundColor: '#319795', borderRadius: 4 }] },
        options: { ...commonOptions, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: {color: gridColor}, ticks: {color: textColor} }, x: { grid: {display: false}, ticks: {color: textColor} } } }
    });
}

function renderCampCards() {
    document.getElementById("metrics-container").style.display = "grid";
    document.getElementById("advanced-metrics").style.display = "grid";
    renderMetricsDashboard();
    const container = document.getElementById("cards-list"); container.innerHTML = "";
    globalCamps.forEach(camp => {
        const campStudents = globalStudents.filter(s => String(s.camp) === String(camp.CampName));
        container.innerHTML += `
            <div class="dashboard-camp-card">
                <div class="card-left">
                    <img src="${camp.LogoURL}" class="card-logo" onerror="this.style.display='none'">
                    <div class="card-info">
                        <h3>${camp.CampName}</h3>
                        <div class="card-stats">
                            <div class="stat-pill">Total: <span>${campStudents.length}</span></div>
                            <div class="stat-pill">Boys: <span>${campStudents.filter(s => String(s.gender).toLowerCase() === 'boy').length}</span></div>
                            <div class="stat-pill">Girls: <span style="color:#d53f8c;">${campStudents.filter(s => String(s.gender).toLowerCase() === 'girl').length}</span></div>
                        </div>
                    </div>
                </div>
                <button class="view-btn" onclick="openDetails('${String(camp.CampName).replace(/'/g, "\\'")}')">View Details</button>
            </div>`;
    });
}

function renderZoneCards() {
    document.getElementById("metrics-container").style.display = "none";
    document.getElementById("advanced-metrics").style.display = "none";
    const container = document.getElementById("cards-list"); container.innerHTML = "";
    const activeZones = [...new Set(globalStudents.map(s => s.zone))].filter(Boolean).sort();
    activeZones.forEach(zone => {
        const zoneStudents = globalStudents.filter(s => s.zone === zone);
        let campHtml = '';
        globalCamps.forEach(camp => {
            let c = zoneStudents.filter(s => s.camp === camp.CampName).length;
            campHtml += `<div class="stat-pill">${camp.CampName}: <span>${c}</span></div>`;
        });
        container.innerHTML += `
            <div class="dashboard-camp-card" style="flex-direction: column; align-items: stretch; padding: 25px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                    <h3 style="margin: 0;">📍 ${zone} <span style="font-size:14px; color:#718096; margin-left:10px;">(Total: ${zoneStudents.length})</span></h3>
                    <button class="view-btn" onclick="openDetails('${String(zone).replace(/'/g, "\\'")}')">View Details</button>
                </div>
                <div style="border-top: 1px dashed #e2e8f0; padding-top: 15px; display: flex; gap: 10px; flex-wrap: wrap;">${campHtml}</div>
            </div>`;
    });
}

function openDetails(entityName) {
    activeEntityName = entityName; sessionStorage.setItem('currentModal', entityName);
    document.getElementById("modal-title").innerText = (currentMainView === 'camp') ? `Camp: ${entityName}` : `Zone: ${entityName}`;
    currentFilteredStudents = globalStudents.filter(s => (currentMainView === 'camp') ? s.camp === entityName : s.zone === entityName);
    setupFilters(); setupExportCheckboxes(); applyFiltersAndRender();
    document.getElementById("details-modal").style.display = "flex";
}

function closeModal() { document.getElementById("details-modal").style.display = "none"; sessionStorage.removeItem('currentModal'); }

function setupFilters() {
    const filterContainer = document.getElementById("filters-container"); filterContainer.innerHTML = "";
    const getUnique = (key) => [...new Set(globalStudents.filter(s => (currentMainView==='camp'?s.camp:s.zone) === activeEntityName && s[key]).map(s => s[key]))].filter(Boolean).sort();

    if (String(currentUserAccessLevel).toUpperCase() === 'ALL') {
        const dynOptions = getUnique(currentMainView === 'camp' ? 'zone' : 'camp');
        filterContainer.innerHTML += `<div class="filter-item"><label>Location</label><select id="flt-dynamic" onchange="applyFiltersAndRender()"><option value="ALL">All Locations</option>${dynOptions.map(o => `<option value="${o}">${o}</option>`).join('')}</select></div>`;
    }
    filterContainer.innerHTML += `<div class="filter-item"><label>Admin Status</label><select id="flt-status" onchange="applyFiltersAndRender()"><option value="ALL">All Statuses</option><option value="Pending">Pending</option><option value="Confirmed">Confirmed</option></select></div>`;
    filterContainer.innerHTML += `<div class="filter-item"><label>Gender</label><select id="flt-gender" onchange="applyFiltersAndRender()"><option value="ALL">All Genders</option><option value="Boy">Boys Only</option><option value="Girl">Girls Only</option></select></div>`;
    const classes = getUnique('class');
    filterContainer.innerHTML += `<div class="filter-item"><label>Class</label><select id="flt-class" onchange="applyFiltersAndRender()"><option value="ALL">All Classes</option>${classes.map(c => `<option value="${c}">${c}</option>`).join('')}</select></div>`;
    
    // THE NEW CLEAR FILTERS BUTTON
    filterContainer.innerHTML += `<div class="filter-item" style="justify-content: flex-end;"><button class="danger-btn" style="height: 44px; font-size: 12px; font-weight: 800; border-radius: 12px;" onclick="clearFilters()">Reset Filters</button></div>`;
}

window.clearFilters = function() {
    if(document.getElementById("flt-dynamic")) document.getElementById("flt-dynamic").value = "ALL";
    document.getElementById("flt-status").value = "ALL";
    document.getElementById("flt-gender").value = "ALL";
    document.getElementById("flt-class").value = "ALL";
    applyFiltersAndRender();
};

function setupExportCheckboxes() {
    const grid = document.getElementById("export-columns-grid"); grid.innerHTML = ""; 
    let allowedCols = (!userVisibleData || String(userVisibleData).toUpperCase() === 'ALL') ? [] : String(userVisibleData).toLowerCase().split(',').map(s=>s.trim());
    tableColumns.forEach(col => {
        if (String(userVisibleData).toUpperCase() === 'ALL' || allowedCols.includes(col.id)) {
            let isChecked = true;
            if (currentMainView === 'camp' && col.id === 'camp') isChecked = false;
            if (currentMainView === 'zone' && col.id === 'zone') isChecked = false;
            grid.innerHTML += `<label class="checkbox-item"><input type="checkbox" class="export-col-cb" value="${col.id}" ${isChecked?'checked':''} onchange="applyFiltersAndRender()">${col.label}</label>`;
        }
    });
}

function handleSort(colId, sortKey) {
    if (currentSortColumn === sortKey) { currentSortDir = currentSortDir === 'asc' ? 'desc' : 'asc'; } 
    else { currentSortColumn = sortKey; currentSortDir = 'asc'; }
    applyFiltersAndRender();
}

function renderTableHeaders() {
    const headerRow = document.getElementById("table-header-row"); headerRow.innerHTML = "";
    const checkedCols = Array.from(document.querySelectorAll('.export-col-cb:checked')).map(cb => cb.value);
    let allowedCols = (!userVisibleData || String(userVisibleData).toUpperCase() === 'ALL') ? [] : String(userVisibleData).toLowerCase().split(',').map(s=>s.trim());

    tableColumns.forEach(col => {
        if ((String(userVisibleData).toUpperCase() === 'ALL' || allowedCols.includes(col.id)) && checkedCols.includes(col.id)) {
            headerRow.innerHTML += `<th onclick="handleSort('${col.id}', '${col.sortKey}')">${col.label}</th>`;
        }
    });
}

function applyFiltersAndRender() {
    let fltDyn = document.getElementById("flt-dynamic") ? document.getElementById("flt-dynamic").value : "ALL";
    let fltGen = document.getElementById("flt-gender").value; let fltClass = document.getElementById("flt-class").value;
    let fltStatus = document.getElementById("flt-status").value;
    
    currentFilteredStudents = globalStudents.filter(s => {
        if (currentMainView === 'camp' && s.camp !== activeEntityName) return false;
        if (currentMainView === 'zone' && s.zone !== activeEntityName) return false;
        if (fltDyn !== "ALL" && ((currentMainView === 'camp' && s.zone !== fltDyn) || (currentMainView === 'zone' && s.camp !== fltDyn))) return false;
        if (fltGen !== "ALL" && String(s.gender).toLowerCase() !== fltGen.toLowerCase()) return false;
        if (fltClass !== "ALL" && String(s.class) !== String(fltClass)) return false;
        if (fltStatus !== "ALL" && String(s.status).toLowerCase() !== fltStatus.toLowerCase()) return false;
        return true;
    });

    currentFilteredStudents.sort((a, b) => {
        let valA = a[currentSortColumn]; let valB = b[currentSortColumn];
        if (valA < valB) return currentSortDir === 'asc' ? -1 : 1;
        if (valA > valB) return currentSortDir === 'asc' ? 1 : -1; return 0;
    });

    document.getElementById("mod-total").innerText = currentFilteredStudents.length;
    document.getElementById("mod-boys").innerText = currentFilteredStudents.filter(s => String(s.gender).toLowerCase() === 'boy').length;
    document.getElementById("mod-girls").innerText = currentFilteredStudents.filter(s => String(s.gender).toLowerCase() === 'girl').length;
    
    renderTableHeaders(); renderTableBody();
}

function renderTableBody() {
    const tbody = document.getElementById("table-body"); tbody.innerHTML = "";
    const checkedCols = Array.from(document.querySelectorAll('.export-col-cb:checked')).map(cb => cb.value);
    let allowedCols = (!userVisibleData || String(userVisibleData).toUpperCase() === 'ALL') ? [] : String(userVisibleData).toLowerCase().split(',').map(s=>s.trim());

    currentFilteredStudents.forEach(s => {
        let rowHTML = `<tr>`;
        tableColumns.forEach(col => {
            if ((String(userVisibleData).toUpperCase() === 'ALL' || allowedCols.includes(col.id)) && checkedCols.includes(col.id)) {
                let val = s[col.id] != null ? String(s[col.id]) : "";
                if(col.id === 'verification') {
                    let vClass = val.toUpperCase().includes('VERIFIED') || val.toUpperCase().includes('SUCCESS') ? 'status-confirmed' : 'status-pending';
                    val = `<span class="status-badge ${vClass}">${val}</span>`;
                }
                if(col.id === 'status') {
                    let bClass = val.toLowerCase() === 'confirmed' ? 'status-confirmed' : 'status-pending';
                    val = `<span class="status-badge ${bClass}" id="badge-${s.id}">${val}</span>`;
                }
                if(col.id === 'phone' && val !== "" && val !== "N/A") {
                    const cleanPhone = val.replace(/[^0-9]/g, '');
                    let confirmBtnHtml = s.status.toLowerCase() !== 'confirmed' ? `<button onclick="confirmStudent('${s.id}', '${String(s.camp).replace(/'/g, "\\'")}', 'https://wa.me/${cleanPhone}')" id="btn-conf-${s.id}" style="background:#f0fff4; color:#38a169; border:1px solid #c6f6d5; padding:8px 14px; border-radius:10px; font-size:11px; font-weight:900; cursor:pointer;">CONFIRM</button>` : `<button disabled style="background:#f1f5f9; color:#a0aec0; border:1px solid #e2e8f0; padding:8px 14px; border-radius:10px; font-size:11px; font-weight:900;">CONFIRMED</button>`;
                    val = `<div style="display:flex; justify-content:space-between; align-items:center;"><span>${val}</span> ${confirmBtnHtml}</div>`;
                }
                rowHTML += `<td data-label="${col.label}">${val}</td>`;
            }
        });
        tbody.innerHTML += rowHTML + "</tr>";
    });
}

window.confirmStudent = function(studentId, campName, waLink) {
    let st = globalStudents.find(s => String(s.id) === String(studentId)); if(st) st.status = "Confirmed";
    applyFiltersAndRender(); window.open(waLink, '_blank');
    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "updateStatus", id: studentId, camp: campName, status: "Confirmed" }) });
};

function executeExport() {
    const checkedCols = Array.from(document.querySelectorAll('.export-col-cb:checked')).map(cb => cb.value);
    const exportData = currentFilteredStudents.map(student => {
        let row = {}; tableColumns.forEach(col => { if (checkedCols.includes(col.id)) row[col.label] = student[col.id] || "N/A"; }); return row;
    });
    const worksheet = XLSX.utils.json_to_sheet(exportData); const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data"); XLSX.writeFile(workbook, `${activeEntityName}_Data.xlsx`);
}

function renderQuizGrid() {
    const grid = document.getElementById('quiz-grid'); grid.innerHTML = "";
    if (globalQuizzes.length === 0) {
        grid.innerHTML = `<div style="grid-column: span 3; text-align:center; padding: 40px; background:white; border-radius:12px; border:2px dashed #cbd5e0; color: #718096;">No quizzes found. Create your first one!</div>`;
        return;
    }

    globalQuizzes.forEach(quiz => {
        let statusBadge = quiz.status.toLowerCase() === 'active' ? `<span class="badge status-confirmed">Live</span>` : `<span class="badge status-pending">Draft</span>`;
        let modeBadge = `<span class="badge badge-mode" style="margin-left:5px;">${quiz.mode || 'Timed'}</span>`;
        let qCount = globalQuestions.filter(q => q.quizId === quiz.quizId).length;

        grid.innerHTML += `
            <div class="quiz-card">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 15px;">
                    <div>
                        <div style="font-size: 18px; font-weight: 900; margin-bottom: 5px;">${quiz.title || 'Untitled Quiz'}</div>
                        <div style="font-size: 13px; color: #718096;">ID: ${quiz.quizId} | Cat: ${quiz.category}</div>
                    </div>
                </div>
                <div style="margin-bottom: 20px;">${statusBadge} ${modeBadge} <span class="badge" style="background:#edf2f7; margin-left:5px;">${qCount} Qs</span></div>
                <button class="view-btn" style="width:100%;" onclick="openEditor('${quiz.quizId}')">✏️ Edit Quiz Engine</button>
            </div>`;
    });
}

function openCreateModal() {
    let newId = "QZ-" + Math.floor(1000 + Math.random() * 9000);
    document.getElementById('edit-q-id').value = newId; document.getElementById('edit-q-id').disabled = false;
    document.getElementById('edit-q-title').value = ""; document.getElementById('edit-q-category').value = "All";
    document.getElementById('edit-q-status').value = "Draft"; document.getElementById('edit-q-banner').value = "🔥 New Quiz Available!";
    document.getElementById('edit-q-mode').value = "timed"; document.getElementById('edit-q-reveal').value = "FALSE";
    document.getElementById('questions-container').innerHTML = ""; addQuestionBlock(); 
    
    document.getElementById('quiz-list-view').classList.add('hidden');
    document.getElementById('quiz-editor-view').classList.remove('hidden');
}

function openEditor(quizId) {
    let quiz = globalQuizzes.find(q => q.quizId === quizId); if(!quiz) return alert("Quiz not found!");
    document.getElementById('edit-q-id').value = quiz.quizId; document.getElementById('edit-q-id').disabled = true; 
    document.getElementById('edit-q-title').value = quiz.title;
    let catSelect = document.getElementById('edit-q-category');
    Array.from(catSelect.options).forEach(opt => { if(opt.value.toLowerCase() === quiz.category.toLowerCase()) catSelect.value = opt.value; });
    document.getElementById('edit-q-status').value = quiz.status.toLowerCase() === "active" ? "Active" : "Draft";
    document.getElementById('edit-q-banner').value = quiz.banner;
    document.getElementById('edit-q-mode').value = quiz.mode ? quiz.mode.toLowerCase() : "timed";
    document.getElementById('edit-q-reveal').value = quiz.revealAnswers.toUpperCase() === "TRUE" ? "TRUE" : "FALSE";

    let container = document.getElementById('questions-container'); container.innerHTML = "";
    let relatedQuestions = globalQuestions.filter(q => q.quizId === quizId);
    relatedQuestions.forEach(q => { addQuestionBlock(q); });
    if(relatedQuestions.length === 0) addQuestionBlock(); 

    document.getElementById('quiz-list-view').classList.add('hidden');
    document.getElementById('quiz-editor-view').classList.remove('hidden');
    window.scrollTo(0,0);
}

function closeEditor() {
    document.getElementById('quiz-editor-view').classList.add('hidden');
    document.getElementById('quiz-list-view').classList.remove('hidden');
}

function addQuestionBlock(existingData = null) {
    let template = document.getElementById('question-template');
    let clone = template.content.cloneNode(true);
    let block = clone.querySelector('.question-block');
    
    if (existingData) {
        block.querySelector('.q-text').value = existingData.question;
        block.querySelector('.q-optA').value = existingData.optA; block.querySelector('.q-optB').value = existingData.optB;
        block.querySelector('.q-optC').value = existingData.optC; block.querySelector('.q-optD').value = existingData.optD;
        block.querySelector('.q-correct').value = existingData.correct;
        block.querySelector('.q-points').value = existingData.points || 10;
        block.querySelector('.q-timer').value = existingData.timer || 15;
    }
    document.getElementById('questions-container').appendChild(clone); updateQuestionNumbers();
}

function updateQuestionNumbers() { document.querySelectorAll('.q-number').forEach((h, index) => { h.innerText = `Question ${index + 1}`; }); }

function saveQuizToServer() {
    let qId = document.getElementById('edit-q-id').value.trim(); if(!qId) return alert("Quiz ID is required!");

    let payload = {
        action: "saveAdminQuiz",
        quiz: {
            quizId: qId, title: document.getElementById('edit-q-title').value, category: document.getElementById('edit-q-category').value,
            status: document.getElementById('edit-q-status').value, banner: document.getElementById('edit-q-banner').value,
            mode: document.getElementById('edit-q-mode').value, revealAnswers: document.getElementById('edit-q-reveal').value
        },
        questions: []
    };

    document.querySelectorAll('.question-block').forEach(block => {
        let qText = block.querySelector('.q-text').value.trim();
        if (qText) { 
            payload.questions.push({
                question: qText, optA: block.querySelector('.q-optA').value, optB: block.querySelector('.q-optB').value,
                optC: block.querySelector('.q-optC').value, optD: block.querySelector('.q-optD').value,
                correct: block.querySelector('.q-correct').value, points: block.querySelector('.q-points').value || 10, timer: block.querySelector('.q-timer').value || 15
            });
        }
    });

    if (payload.questions.length === 0 && !confirm("Warning: You are saving a quiz with ZERO questions. Continue?")) return;

    const btn = document.getElementById('save-quiz-btn'); const origTxt = btn.innerText;
    btn.innerText = "Saving..."; btn.disabled = true;
    
    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload) })
    .then(r => r.json()).then(data => {
        btn.innerText = origTxt; btn.disabled = false;
        if (data.result === "success") { refreshDashboardData(); closeEditor(); } 
        else { alert("Error Saving: " + data.message); }
    }).catch(e => { btn.innerText = origTxt; btn.disabled = false; alert("Network Error during save."); });
}

function renderSettingsUI() {
    const campContainer = document.getElementById('camp-settings-container');
    const settingsContainer = document.getElementById('global-settings-container');
    campContainer.innerHTML = ''; settingsContainer.innerHTML = '';

    globalCamps.forEach((camp, index) => { 
        const div = document.createElement('div');
        div.className = "dynamic-input-row camp-row";
        div.style.gridTemplateColumns = "2fr 2fr 2fr 1fr auto";
        div.innerHTML = `
            <div style="font-weight: 900; color: #1a365d; font-size: 15px;">${camp.CampName || 'Unnamed Camp'}</div>
            <div style="font-size: 13px; color: #718096; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${camp.LogoURL || 'No Logo'}</div>
            <div style="font-size: 13px; color: #718096;">${camp.CoordinatorEmail || 'No Email'}</div>
            <div><span class="status-badge ${camp.Status === 'Open' ? 'status-confirmed' : 'status-pending'}">${camp.Status || 'Closed'}</span></div>
            <div style="display: flex; gap: 10px;">
                <button class="action-btn" style="padding: 6px 12px; font-size: 11px; margin: 0; background: #3182ce;" onclick="openCampEditor(${index})">✏️ Edit</button>
                <button class="danger-btn" style="margin: 0;" onclick="deleteCamp(${index})">🗑</button>
            </div>
        `;
        campContainer.appendChild(div);
    });

    for (const [key, value] of Object.entries(globalSettings)) { addSettingRow(key, value); }
    if (Object.keys(globalSettings).length === 0) { addSettingRow("GlobalBanner", "Registration is open!"); }
}

function addCampRow() {
    globalCamps.push({ CampName: "New Camp", Status: "Closed" });
    renderSettingsUI();
    openCampEditor(globalCamps.length - 1); 
}

function deleteCamp(index) {
    if(confirm("Are you sure you want to delete this camp?")) {
        globalCamps.splice(index, 1); renderSettingsUI();
    }
}

function openCampEditor(index) {
    const camp = globalCamps[index];
    document.getElementById('edit-camp-index').value = index;
    document.getElementById('camp-modal-title').innerText = "Editing: " + (camp.CampName || "New Camp");

    const fields = ["CampName", "Status", "Badge", "LogoURL", "AllowedGender", "Classes", "Dates", "Time", "Duration", "Location", "TotalSeats", "Fee", "PaymentMode", "UpiId", "UPINumber", "PayeeName", "CoordinatorEmail", "CoordinatorPhone", "WhatsAppLinkBoys", "WhatsAppLinkGirls", "GirlsFormLink"];
    
    fields.forEach(f => {
        let el = document.getElementById('ec-' + f);
        if(el) el.value = camp[f] || "";
    });

    document.getElementById('camp-editor-modal').classList.remove('hidden');
}

function closeCampEditor() { document.getElementById('camp-editor-modal').classList.add('hidden'); }

function saveCampToMemory() {
    const index = document.getElementById('edit-camp-index').value;
    const updatedCamp = Object.assign({}, globalCamps[index]); 
    const fields = ["CampName", "Status", "Badge", "LogoURL", "AllowedGender", "Classes", "Dates", "Time", "Duration", "Location", "TotalSeats", "Fee", "PaymentMode", "UpiId", "UPINumber", "PayeeName", "CoordinatorEmail", "CoordinatorPhone", "WhatsAppLinkBoys", "WhatsAppLinkGirls", "GirlsFormLink"];
    
    fields.forEach(f => {
        let el = document.getElementById('ec-' + f);
        if(el) updatedCamp[f] = el.value;
    });

    globalCamps[index] = updatedCamp;
    closeCampEditor(); renderSettingsUI();
}

function addSettingRow(key = "", val = "") {
    const container = document.getElementById('global-settings-container');
    const div = document.createElement('div');
    div.className = "setting-row var-row";
    div.innerHTML = `
        <input type="text" class="v-key" placeholder="E.g. GlobalBanner" value="${key}">
        <input type="text" class="v-val" placeholder="Value..." value="${val}">
        <button class="danger-btn" onclick="this.parentElement.remove()">🗑</button>
    `;
    container.appendChild(div);
}

function saveAllSettings() {
    const btn = document.getElementById('save-settings-btn'); const origText = btn.innerText;
    btn.innerText = "Saving to Server..."; btn.disabled = true;

    const payload = { action: "saveSystemSettings", camps: globalCamps, settings: {} };

    document.querySelectorAll('.var-row').forEach(row => {
        const key = row.querySelector('.v-key').value.trim();
        const val = row.querySelector('.v-val').value.trim();
        if (key) { payload.settings[key] = val; }
    });

    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload) })
    .then(r => r.json()).then(data => {
        btn.innerText = origText; btn.disabled = false;
        if (data.result === "success") { alert("System Settings successfully updated!"); refreshDashboardData(); } 
        else { alert("Error Saving: " + data.message); }
    }).catch(e => { btn.innerText = origText; btn.disabled = false; alert("Network Error."); });
}

// --- CHECK-IN SCANNER LOGIC ---
function startScanner() {
    if (!html5QrcodeScanner) {
        html5QrcodeScanner = new Html5QrcodeScanner("qr-reader", { fps: 10, qrbox: {width: 250, height: 250} }, false);
        html5QrcodeScanner.render((decodedText) => {
            html5QrcodeScanner.pause(true); // Pause after scan to prevent duplicate scans
            processScan(decodedText);
        }, (err) => { /* Ignore background scan errors */ });
    }
}

function processScan(regId) {
    if(!regId) return;
    
    // 1. HYPER-CLEAN THE INPUT: Remove spaces, dashes, and ensure it's a pure string
    let cleanScanId = String(regId).replace(/[^a-zA-Z0-9]/g, '');

    const resDiv = document.getElementById("scan-result");
    resDiv.style.background = "#ebf8ff"; resDiv.style.color = "#2b6cb0"; resDiv.style.borderColor = "#bee3f8";
    resDiv.innerText = `🔍 Checking ID: ${cleanScanId}...`;

    // 2. EXTREME FUZZY SEARCH: Check every value, stripping Google Sheets decimals (e.g., 26018556.0)
    let st = globalStudents.find(s => {
        return Object.values(s).some(val => {
            let cleanVal = String(val).replace(/\.0+$/, '').replace(/[^a-zA-Z0-9]/g, '');
            return cleanVal === cleanScanId || cleanVal.includes(cleanScanId);
        });
    });

    if(!st) {
        // DIAGNOSTIC LOGGING: This prints exactly what your dashboard sees to the console!
        console.warn("🚨 SCANNER DEBUG 🚨");
        console.warn("Looking for ID:", cleanScanId);
        console.warn("First Student Record in Memory looks like this:", globalStudents[0]);
        console.warn("Total students in memory:", globalStudents.length);

        resDiv.style.background = "#fff5f5"; resDiv.style.color = "#e53e3e"; resDiv.style.borderColor = "#fed7e2";
        resDiv.innerHTML = `❌ ID ${cleanScanId} not found.<br><span style="font-size:12px; color:#c53030; font-weight:800;">Press F12 & check the "Console" tab!</span>`;
        
        playBeep(false); 
        setTimeout(() => { if(html5QrcodeScanner) html5QrcodeScanner.resume(); }, 3000); 
        return;
    }

    // Safely extract data regardless of what your backend named the columns
    let sName = st.name || st.FullName || st.fullName || st.Name || "Student";
    let sCamp = st.camp || st.CampName || st.campName || st.Camp || "Unknown Camp";
    let sStatus = st.status || st.Status || st.adminStatus || "Pending";

    if(sStatus === "Attended") {
        resDiv.style.background = "#fffff0"; resDiv.style.color = "#d69e2e"; resDiv.style.borderColor = "#fef08a";
        resDiv.innerText = `⚠️ ${sName} is already checked in!`;
        playBeep(false); setTimeout(() => { if(html5QrcodeScanner) html5QrcodeScanner.resume(); }, 2000); return;
    }

    // 3. Update server
    fetch(GOOGLE_SCRIPT_URL, { 
        method: 'POST', body: JSON.stringify({ action: "updateStatus", id: cleanScanId, camp: sCamp, status: "Attended" }) 
    }).then(r => r.json()).then(data => {
        if(data.result === 'success') {
            if(st.status !== undefined) st.status = "Attended"; 
            if(st.Status !== undefined) st.Status = "Attended"; 
            
            resDiv.style.background = "#f0fff4"; resDiv.style.color = "#38a169"; resDiv.style.borderColor = "#c6f6d5";
            resDiv.innerHTML = `✅ <b>${sName}</b> Verified!<br><span style="font-size:12px;">Camp: ${sCamp}</span>`;
            playBeep(true);
            
            // HYBRID CERTIFICATE SHARE: Add the share button immediately to the scanner success screen!
            resDiv.innerHTML += `<button class="primary-btn" id="share-btn-${cleanScanId}" style="margin-top: 10px; padding: 8px 12px; font-size: 12px;" onclick="generateAndShareCertificate('${sName.replace(/'/g, "\\'")}', '${sCamp.replace(/'/g, "\\'")}', '${cleanScanId}')">📤 Share Certificate</button>`;

        } else {
            resDiv.style.background = "#fff5f5"; resDiv.style.color = "#e53e3e"; resDiv.innerText = `❌ Backend Error: ${data.message}`;
            playBeep(false);
        }
        setTimeout(() => { if(html5QrcodeScanner) html5QrcodeScanner.resume(); document.getElementById('manual-reg-id').value = ""; }, 2000);
    }).catch(e => {
        resDiv.style.background = "#fff5f5"; resDiv.style.color = "#e53e3e"; resDiv.innerText = `❌ Network Error.`;
        playBeep(false);
        setTimeout(() => { if(html5QrcodeScanner) html5QrcodeScanner.resume(); }, 2000);
    });
}

function playBeep(isSuccess) {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.type = 'sine';
        if(isSuccess) { osc.frequency.setValueAtTime(800, ctx.currentTime); osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1); } 
        else { osc.frequency.setValueAtTime(300, ctx.currentTime); osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.2); }
        gain.gain.setValueAtTime(0.1, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start(); osc.stop(ctx.currentTime + 0.2);
    } catch(e) { console.log("Audio not supported"); }
}

// --- WHATSAPP BROADCAST LOGIC ---
function openBroadcastUI() {
    const ui = document.getElementById("broadcast-ui");
    ui.style.display = ui.style.display === "none" ? "block" : "none";
}

function generateBroadcastLinks() {
    const container = document.getElementById("broadcast-links-container");
    const msgTemplate = document.getElementById("broadcast-msg").value;
    container.innerHTML = "";

    let count = 0;
    
    // Loop through whatever is currently visible in the table
    currentFilteredStudents.forEach(s => {
        let phone = s.phone || s.PhoneNumber || s.whatsapp || "";
        let cleanPhone = String(phone).replace(/[^0-9]/g, '');
        
        // Basic check to ensure it's a valid mobile length
        if (cleanPhone.length >= 10) {
            // If it's a 10-digit number, add the India country code automatically
            if(cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;
            
            let sName = s.name || s.FullName || "Student";
            
            // Swap out [Name] for their actual name
            let personalizedMsg = msgTemplate.replace(/\[Name\]/gi, sName);
            let waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(personalizedMsg)}`;
            
            // Build the clickable button
            container.innerHTML += `<a href="${waLink}" target="_blank" style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: white; border: 1px solid #bbf7d0; border-radius: 8px; text-decoration: none; color: #166534; font-weight: bold; font-size: 13px; transition: 0.2s;">
                <span>Send to ${sName}</span>
                <span style="font-size: 11px; background: #dcfce7; padding: 3px 8px; border-radius: 10px;">${cleanPhone}</span>
            </a>`;
            count++;
        }
    });

    if (count === 0) {
        container.innerHTML = `<div style="color: #dc2626; font-size: 13px; font-weight: bold; text-align: center; padding: 10px;">No valid phone numbers found in the current filter.</div>`;
    }
}

// --- HYBRID FEATURE 1: LIVE DOOR SHARE ---
async function generateAndShareCertificate(studentName, campName, regId) {
    const btn = document.getElementById(`share-btn-${regId}`);
    if(btn) { btn.innerText = "⏳ Generating..."; btn.disabled = true; }

    document.getElementById('cert-name-display').innerText = studentName;
    document.getElementById('cert-camp-display').innerText = campName;
    
    const certArea = document.getElementById('cert-capture-area');
    const container = document.getElementById('certificate-container');
    container.style.left = "0"; container.style.zIndex = "-1";

    try {
        // Un-scale for a crisp picture before taking screenshot!
        certArea.style.transform = 'none';

        const canvas = await html2canvas(certArea, { scale: 2, useCORS: true });
        
        // Re-scale immediately so the visual editor doesn't break later
        certArea.style.transform = 'scale(0.6)';
        container.style.left = "-9999px"; // Hide it again
        
        canvas.toBlob(async (blob) => {
            const file = new File([blob], `Certificate_${regId}.png`, { type: "image/png" });
            
            // Check if the coordinator's phone supports native sharing (WhatsApp/AirDrop)
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: 'Wisdom Camp Certificate',
                    text: `Congratulations ${studentName}! Here is your certificate.`
                });
                if(btn) { btn.innerText = "✅ Shared!"; setTimeout(()=> btn.innerText = "📤 Share Certificate", 3000); btn.disabled = false; }
            } else {
                // Fallback for laptops: Just download it
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `Certificate_${regId}.png`;
                link.click();
                if(btn) { btn.innerText = "✅ Downloaded!"; setTimeout(()=> btn.innerText = "📤 Share Certificate", 3000); btn.disabled = false; }
            }
        });
    } catch (err) {
        certArea.style.transform = 'scale(0.6)';
        container.style.left = "-9999px";
        if(btn) { btn.innerText = "❌ Error"; btn.disabled = false; }
    }
}

// --- HYBRID FEATURE 2: ADMIN BULK PRINT ---
async function bulkDownloadCertificates() {
    // 1. Filter the currently viewed table to ONLY include students marked as "Attended"
    const attendedStudents = currentFilteredStudents.filter(s => {
        let status = String(s.status || s.Status || s.adminStatus || "").toLowerCase();
        return status === "attended";
    });

    if (attendedStudents.length === 0) {
        alert("⚠️ No 'Attended' students found in the current view. Please filter the table to show attended students first.");
        return;
    }

    const confirmPrint = confirm(`Ready to generate certificates for ${attendedStudents.length} attended students? This may take a minute.`);
    if(!confirmPrint) return;

    const btn = document.getElementById("bulk-cert-btn");
    btn.innerHTML = `⏳ Generating 1 of ${attendedStudents.length}...`;
    btn.disabled = true;

    const certArea = document.getElementById('cert-capture-area');
    const container = document.getElementById('certificate-container');
    container.style.left = "0"; container.style.zIndex = "-1";

    // 2. Loop through every attended student and generate a PDF one by one
    for (let i = 0; i < attendedStudents.length; i++) {
        let st = attendedStudents[i];
        let sName = st.name || st.FullName || "Student";
        let sCamp = st.camp || st.CampName || "Summer Camp";
        let sId = st.id || st.uniqueId || i;

        btn.innerHTML = `⏳ Generating ${i + 1} of ${attendedStudents.length}...`;

        document.getElementById('cert-name-display').innerText = sName;
        document.getElementById('cert-camp-display').innerText = sCamp;

        try {
            // Un-scale for crisp picture before taking screenshot!
            certArea.style.transform = 'none';

            // Await the drawing of the canvas
            const canvas = await html2canvas(certArea, { scale: 2, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            
            // Re-scale immediately so the visual editor doesn't break later
            certArea.style.transform = 'scale(0.6)';
            
            // Download it
            const link = document.createElement('a');
            link.download = `Certificate_${sName.replace(/\s+/g, '_')}_${sId}.png`;
            link.href = imgData;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Give the browser a 500ms break between downloads so it doesn't freeze
            await new Promise(resolve => setTimeout(resolve, 500)); 
            
        } catch (err) {
            console.error(`Failed to generate certificate for ${sName}`);
        }
    }

    // Cleanup
    certArea.style.transform = 'scale(0.6)';
    container.style.left = "-9999px";
    btn.innerHTML = "✅ All Generated!";
    setTimeout(() => { btn.innerHTML = "🎓 Bulk Certificates"; btn.disabled = false; }, 3000);
}

// --- VISUAL DESIGNER ENGINE ---
let dragEl = null;
let startY = 0, initialTop = 0;

function openDesigner() {
    const container = document.getElementById("certificate-container");
    container.style.position = "fixed";
    container.style.left = "0"; // Brings it on screen
}

function closeDesigner() {
    const container = document.getElementById("certificate-container");
    container.style.position = "absolute";
    container.style.left = "-9999px"; // Hides it again
    
    // Save the new coordinates to LocalStorage
    localStorage.setItem("wisdom_name_top", document.getElementById("cert-name-display").style.top);
    localStorage.setItem("wisdom_camp_top", document.getElementById("cert-camp-display").style.top);
    alert("Layout saved! Your Bulk Print and Live Share will now use these exact positions.");
}

// 1. Grab the text
document.querySelectorAll(".draggable-item").forEach(item => {
    item.addEventListener("mousedown", (e) => {
        dragEl = item;
        startY = e.clientY;
        initialTop = parseInt(window.getComputedStyle(item).top, 10) || 0;
        item.style.cursor = "grabbing";
    });
});

// 2. Drag the text
document.addEventListener("mousemove", (e) => {
    if (!dragEl) return;
    // We divide by 0.6 because the visual canvas is scaled down to 60%!
    const dy = (e.clientY - startY) / 0.6; 
    dragEl.style.top = `${initialTop + dy}px`;
});

// 3. Drop the text
document.addEventListener("mouseup", () => {
    if (dragEl) dragEl.style.cursor = "grab";
    dragEl = null;
});

// 4. Auto-load the saved coordinates every time you open the dashboard
window.addEventListener('load', () => {
    setTimeout(() => {
        const savedName = localStorage.getItem("wisdom_name_top");
        const savedCamp = localStorage.getItem("wisdom_camp_top");
        if(savedName && document.getElementById("cert-name-display")) document.getElementById("cert-name-display").style.top = savedName;
        if(savedCamp && document.getElementById("cert-camp-display")) document.getElementById("cert-camp-display").style.top = savedCamp;
    }, 500); // Slight delay to ensure DOM is ready
});