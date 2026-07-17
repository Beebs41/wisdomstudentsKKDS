// js/index.js
let currentCampFee = "0"; let currentWaLinkBoys = ""; let currentWaLinkGirls = ""; let selectedCampDate = ""; let selectedCampTime = ""; let selectedCampLocation = "";

// Overwrite the global applyTheme to handle the dynamic logos for the index page
const baseApplyTheme = applyTheme;
applyTheme = function(isDark) {
    baseApplyTheme(isDark);
    if(isDark) {
        if(document.getElementById('main-logo')) document.getElementById('main-logo').src = "./assets/ST LOGO WHITE.png";
        if(document.getElementById('ticket-logo')) document.getElementById('ticket-logo').src = "./assets/ST LOGO WHITE.png";
    } else {
        if(document.getElementById('main-logo')) document.getElementById('main-logo').src = "./assets/Wisdom students logo.png";
        if(document.getElementById('ticket-logo')) document.getElementById('ticket-logo').src = "./assets/st-logo-dark.png";
    }
}

// Boot up the Native App Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./js/sw.js')
            .then(reg => console.log('Native App Engine Ready!'))
            .catch(err => console.log('Engine failed: ', err));
    });
}

window.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('wisdomTheme');
    if(savedTheme === 'dark') applyTheme(true);
    fetchCamps(); 
});

function showToast(msg) {
    let t = document.getElementById("custom-toast"); t.innerHTML = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2500);
}
function copyText(id) { navigator.clipboard.writeText(document.getElementById(id).innerText).then(() => showToast("Copied to clipboard!")); }

function getVal(obj, possibleKeys) {
    try {
        const lowerKeys = possibleKeys.map(k => String(k).toLowerCase().replace(/\s/g, ''));
        for (let key in obj) {
            if (lowerKeys.includes(String(key).toLowerCase().replace(/\s/g, ''))) {
                let val = obj[key];
                return (val === null || val === undefined) ? "" : String(val);
            }
        }
        return "";
    } catch(e) { return ""; }
}

function esc(str) { return String(str).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/[\r\n]+/g, ' '); }

function fetchCamps() {
    fetch(GOOGLE_SCRIPT_URL).then(r => r.json()).then(data => {
        if (data.result === "success") {
            if (data.settings && data.settings.AppTitle) {
                document.getElementById("intro-title").innerText = data.settings.AppTitle;
                document.getElementById("intro-desc").innerHTML = String(data.settings.AppDescription).replace(/\n/g, '<br>');
            }
            if (data.settings && data.settings.GlobalBanner && data.settings.GlobalBanner.trim() !== "") {
                const banner = document.getElementById("global-announcement");
                if(banner) {
                    banner.innerHTML = "🚨 " + data.settings.GlobalBanner;
                    banner.classList.remove("hidden");
                }
            }
            if (data.camps) renderCamps(data.camps);
        } else {
            throw new Error(data.message || "Server returned an error.");
        }
    }).catch(e => { 
        console.error(e);
        document.getElementById("dynamic-camps-container").innerHTML = `<div style="text-align: center; padding: 40px; color: #e53e3e; font-weight: bold; background: rgba(255,255,255,0.8); border-radius: 20px;">Connection Error.<br><br>Please check your internet connection and refresh the page.</div>`; 
    });
}

function buildSection(title, themeColor, bg, border, dates, time, duration, seats, location, feeRaw, coord, btnHtml) {
    const iconDates = `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`;
    const iconLoc = `<svg viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>`;
    let activeSpecs = [];
    if (dates) activeSpecs.push({ label: "Dates", val: dates, icon: iconDates });
    if (location) activeSpecs.push({ label: "Location", val: location, icon: iconLoc }); 

    let specsHTML = "";
    activeSpecs.forEach((spec) => {
        specsHTML += `<div class="spec-pill"><div class="spec-icon-wrapper" style="color:${themeColor};">${spec.icon}</div><div class="spec-text-content"><span class="spec-lbl">${spec.label}</span><span class="spec-val">${spec.val}</span></div></div>`;
    });
    
    const displayFee = (feeRaw === "" || feeRaw === "0" || feeRaw.toLowerCase() === "free") ? "Free" : `₹${feeRaw}`;
    const footerInfoHTML = `<div class="camp-footer-info" style="${title ? 'border-top-color:'+border+';' : ''}"><div class="info-chunk"><span class="info-label">Registration Fee</span><span class="info-val">${displayFee}</span></div></div>`;

    if (title) return `<div style="background: ${bg}; border: 1px solid ${border}; border-radius: 20px; padding: 20px; margin-top: 20px;"><h4 style="margin-top:0; margin-bottom:15px; color:${themeColor}; border-bottom: 2px dashed ${border}; padding-bottom: 12px; font-size: 15px; font-weight: 900; text-transform: uppercase;">${title}</h4><div class="premium-specs-container">${specsHTML}</div>${footerInfoHTML}${btnHtml}</div>`;
    return `<div class="premium-specs-container">${specsHTML}</div>${footerInfoHTML}${btnHtml}`;
}

function renderCamps(camps) {
    const container = document.getElementById("dynamic-camps-container"); container.innerHTML = ""; 
    const urlParams = new URLSearchParams(window.location.search);
    const hasVipAccess = urlParams.get('invite') === 'vip';

    camps.forEach((camp, index) => {
        const isClosedRaw = (getVal(camp, ["Status"]).toLowerCase() === 'closed');
        const isClosed = isClosedRaw && !hasVipAccess; 

        const classesArr = getVal(camp, ["Classes"]) ? getVal(camp, ["Classes"]).split(',').map(s => s.trim()) : [];
        const cJSON = JSON.stringify(classesArr).replace(/'/g, "\\'").replace(/"/g, '&quot;');
        
        const name = esc(getVal(camp, ["CampName", "Camp Name"]));
        const wB = esc(getVal(camp, ["WhatsAppLinkBoys", "WhatsApp Link Boys", "WhatsApp Boys"]));
        const wG = esc(getVal(camp, ["WhatsAppLinkGirls", "WhatsApp Link Girls", "WhatsApp Girls"]));
        const gF = esc(getVal(camp, ["GirlsFormLink", "Girls Form Link", "Girls Form"]));
        const pMode = esc(getVal(camp, ["PaymentMode", "Payment Mode"]));
        const fee = esc(getVal(camp, ["Fee", "Registration Fee"]));
        const upiId = esc(getVal(camp, ["UpiId", "UPI ID", "UPI"]));
        const upiNum = esc(getVal(camp, ["UPINumber", "UPI Number"]));
        const payee = esc(getVal(camp, ["PayeeName", "Payee Name"]));
        const genderRaw = getVal(camp, ["AllowedGender", "Allowed Gender"]) || "Both";
        const gender = esc(genderRaw);
        const dates = esc(getVal(camp, ["Dates", "Date"]));
        const loc = esc(getVal(camp, ["Location"]));
        const badge = esc(getVal(camp, ["Badge"]));
        const logo = esc(getVal(camp, ["LogoURL", "Logo URL", "Logo"]));

        let overrideClass = hasVipAccess && isClosedRaw ? "vip-btn" : "";
        let btnTextPrefix = hasVipAccess && isClosedRaw ? "🔓 " : "";

        let btnBoys = isClosed ? `<button class="register-btn closed-btn" disabled>CLOSED</button>` : `<button class="register-btn ${overrideClass}" onclick="openForm('${name}', ${cJSON}, '${wB}', '${wG}', '${fee}', '${upiId}', '${payee}', 'Boy', '${pMode}', '${upiNum}', '${dates}', '', '${loc}')">${btnTextPrefix}BOYS REGISTRATION</button>`;
        let btnGirls = isClosed ? `<button class="register-btn closed-btn" disabled>CLOSED</button>` : `<button class="register-btn ${overrideClass}" style="background: linear-gradient(135deg, #d53f8c 0%, #b83280 100%); box-shadow: 0 10px 25px -5px rgba(213, 63, 140, 0.4);" onclick="window.open('${gF}', '_blank')">${btnTextPrefix}GIRLS REGISTRATION</button>`;
        let btnAll = isClosed ? `<button class="register-btn closed-btn" disabled>CLOSED</button>` : `<button class="register-btn ${overrideClass}" onclick="openForm('${name}', ${cJSON}, '${wB}', '${wG}', '${fee}', '${upiId}', '${payee}', '${gender}', '${pMode}', '${upiNum}', '${dates}', '', '${loc}')">${btnTextPrefix}REGISTER NOW</button>`;

        let sections = gF !== "" ? `<div class="split-programs">${buildSection("Boys", "#2b6cb0", "transparent", "transparent", getVal(camp, ["Dates"]), "", "", "", getVal(camp, ["Location"]), fee, "", btnBoys)}${buildSection("Girls", "#d53f8c", "transparent", "transparent", getVal(camp, ["Dates"]), "", "", "", getVal(camp, ["Location"]), fee, "", btnGirls)}</div>` : buildSection("", "#3182ce", "transparent", "transparent", getVal(camp, ["Dates"]), "", "", "", getVal(camp, ["Location"]), fee, "", btnAll);

        container.innerHTML += `<div class="camp-card ${gF !== "" ? 'has-split' : ''}">
            <div class="audience-badge ${gender.toLowerCase()==='boy'?'audience-boy':gender.toLowerCase()==='girl'?'audience-girl':'audience-both'}">${gender}</div>
            <div class="camp-header-row"><div class="camp-header-text"><span class="badge-tag">${badge}</span><h3 class="camp-title">${name}</h3></div><img src="${logo}" class="camp-logo" onerror="this.style.display='none'"></div>
            ${sections}</div>`;
    });

    const zones = ["ATHOLI", "BAYPORE", "CITY", "FEROKE", "KALLAI", "KARAPARAMBA", "KODIYATHOOR", "KODUVALLY", "MANKAVU", "MEDICAL COLLEGE", "MUKKAM", "NANMANDA", "NARIKKUNI EAST", "NARIKKUNI WEST", "RAMANATTUKARA", "THAMARASSERI"];
    zones.forEach(z => document.getElementById("zone-dropdown").appendChild(new Option(z, z)));
}

function openForm(campName, classes, waBoys, waGirls, fee, upiId, payee, gender, pMode, upiNum, cDate, cTime, cLoc) {
    document.getElementById("welcome-screen").classList.add("hidden"); document.getElementById("form-screen").classList.remove("hidden");
    document.getElementById("form-title").innerText = campName + " Registration";
    
    currentCampFee = fee; currentWaLinkBoys = waBoys; currentWaLinkGirls = waGirls; selectedCampDate = cDate; selectedCampLocation = cLoc;
    
    document.getElementById("boy").disabled = false; document.getElementById("girl").disabled = false; 
    document.getElementById("lbl-boy").style.display = ""; document.getElementById("lbl-girl").style.display = "";
    if (gender.toLowerCase() === "boy") { document.getElementById("boy").checked = true; document.getElementById("lbl-girl").style.display = "none"; } 
    else if (gender.toLowerCase() === "girl") { document.getElementById("girl").checked = true; document.getElementById("lbl-boy").style.display = "none"; }

    const cSel = document.getElementById("class-dropdown"); cSel.innerHTML = '<option value="" disabled selected>Select Class</option>'; 
    classes.forEach(c => cSel.appendChild(new Option(c, c)));
    
    document.getElementById("display-fee").innerText = (!fee || fee==="0" || fee.toLowerCase()==="free") ? "Free" : "₹" + fee;
    document.getElementById("btn-fee-amount").innerText = fee; document.getElementById("display-upi-id").innerText = upiId || "Not Provided"; document.getElementById("display-upi-number").innerText = upiNum || "Not Provided";
    
    const link = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payee)}&am=${fee}&cu=INR`; document.getElementById("upi-pay-btn").href = link;
    document.getElementById("upi-qr-image").src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(link)}`;

    resetStepper(); window.scrollTo(0, 0);
}

function resetStepper() {
    document.querySelectorAll('.form-section').forEach(s => s.classList.remove('active'));
    document.getElementById('step-1').classList.add('active');
    updateStepperUI(1);
}

function updateStepperUI(step) {
    [1,2,3].forEach(i => {
        let ind = document.getElementById('ind-'+i);
        ind.classList.remove('active', 'completed');
        if (i < step) ind.classList.add('completed'); else if (i === step) ind.classList.add('active');
    });
    document.getElementById('stepper-fill').style.width = step===1 ? '0%' : step===2 ? '50%' : '100%';
}

function nextStep(current) {
    const stepDiv = document.getElementById('step-'+current);
    const inputs = stepDiv.querySelectorAll('input[required], select[required]');
    let valid = true;
    inputs.forEach(i => { if(!i.checkValidity()) { i.reportValidity(); valid = false; } });
    if(!valid) return;
    
    stepDiv.classList.remove('active'); document.getElementById('step-'+(current+1)).classList.add('active');
    updateStepperUI(current+1); window.scrollTo(0, 0);
}

function prevStep(current) {
    document.getElementById('step-'+current).classList.remove('active'); document.getElementById('step-'+(current-1)).classList.add('active');
    updateStepperUI(current-1); window.scrollTo(0, 0);
}

function togglePaymentSection() {
    const method = document.getElementById("payment-method").value;
    const upiSection = document.getElementById("upi-section"); const trnsInput = document.getElementById("transaction-id"); const ssInput = document.getElementById("payment-screenshot");
    if (method === "UPI") { upiSection.classList.remove("hidden"); trnsInput.setAttribute("required", "true"); ssInput.setAttribute("required", "true"); } 
    else { upiSection.classList.add("hidden"); trnsInput.removeAttribute("required"); ssInput.removeAttribute("required"); }
}

function toggleWhatsApp() {
    const p = document.getElementById("phone").value; const c = document.getElementById("phone-code").value;
    if (document.getElementById("sameAsPhone").checked) { document.getElementById("whatsapp").value = p; document.getElementById("wa-code").value = c; } 
    else { document.getElementById("whatsapp").value = ""; }
}

function syncWhatsApp() { if (document.getElementById("sameAsPhone").checked) { document.getElementById("whatsapp").value = document.getElementById("phone").value; document.getElementById("wa-code").value = document.getElementById("phone-code").value; } }

function goBack() { document.getElementById("form-screen").classList.add("hidden"); document.getElementById("welcome-screen").classList.remove("hidden"); document.getElementById("registration-form").reset(); window.scrollTo(0, 0); }
function goBackFromSuccess() { document.getElementById("success-screen").classList.add("hidden"); document.getElementById("welcome-screen").classList.remove("hidden"); document.getElementById("registration-form").reset(); window.scrollTo(0, 0); }

function downloadTicket(isAuto = false) {
    const ticketElement = document.getElementById('ticket-capture-area');
    const existingImg = ticketElement.querySelector('img.auto-ticket');
    
    if (existingImg) {
        const link = document.createElement('a'); link.download = 'Wisdom_Camp_Ticket.png'; link.href = existingImg.src; 
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        return;
    }

    const regNumber = document.getElementById("ticket-id").innerText; 
    const btn = document.querySelector('.download-btn'); const originalText = btn.innerHTML;
    btn.innerHTML = "⏳ Generating Ticket..."; btn.disabled = true;
    
    html2canvas(ticketElement, { backgroundColor: document.body.classList.contains('dark-theme') ? '#1e293b' : '#ffffff', scale: 2, useCORS: true }).then(canvas => {
        try { 
            const imgData = canvas.toDataURL('image/png'); 
            const link = document.createElement('a'); link.download = 'Wisdom_Camp_Ticket_' + regNumber + '.png'; link.href = imgData; 
            document.body.appendChild(link); link.click(); document.body.removeChild(link); 
            btn.innerHTML = originalText; btn.disabled = false;
        } catch (err) { 
            if(!isAuto) {
                const imgData = canvas.toDataURL('image/png'); const newTab = window.open(); 
                newTab.document.write('<img src="' + imgData + '" style="width:100%; max-width:500px; display:block; margin:0 auto; box-shadow: 0 10px 30px rgba(0,0,0,0.1); border-radius: 20px;"/><p style="text-align:center; font-family:sans-serif; color:#4a5568; margin-top:20px; font-weight:800;">Long-press the image to save to your photos.</p>'); 
                btn.innerHTML = originalText; btn.disabled = false; 
            }
        }
    }).catch(err => { if(!isAuto) alert("Error generating ticket. Please take a screenshot instead."); btn.innerHTML = originalText; btn.disabled = false; });
}

async function submitForm(e) {
    e.preventDefault(); const btn = document.getElementById('final-submit-btn'); btn.innerText = "UPLOADING..."; btn.disabled = true;
    let base64 = ""; let mime = ""; const fileInput = document.getElementById("payment-screenshot");
    if (fileInput.files && fileInput.files.length > 0) { const file = fileInput.files[0]; mime = file.type; base64 = await new Promise(r => { const reader = new FileReader(); reader.readAsDataURL(file); reader.onload = () => r(reader.result.split(',')[1]); }); }
    btn.innerText = "REGISTERING...";
    
    const camp = document.getElementById("form-title").innerText.replace(" Registration", "");
    let gen = document.getElementById("boy").checked ? "Boy" : "Girl";
    const id = new Date().getFullYear().toString().slice(-2) + "01" + Math.floor(1000 + Math.random() * 9000);

    const payload = { uniqueId: id, CampName: camp, FullName: document.getElementById("fullName").value, Gender: gen, Class: document.getElementById("class-dropdown").value, School: document.getElementById("schoolName").value, Zone: document.getElementById("zone-dropdown").value, Place: document.getElementById("place").value, PhoneNumber: document.getElementById("phone-code").value + document.getElementById("phone").value, WhatsAppNumber: document.getElementById("wa-code").value + document.getElementById("whatsapp").value, paymentMethod: document.getElementById("payment-method").value, transactionId: document.getElementById("transaction-id").value || "N/A", screenshotBase64: base64, screenshotMimeType: mime };

    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload) })
    .then(() => finishSubmission(id, payload.FullName, camp, payload.paymentMethod, gen))
    .catch(() => finishSubmission(id, payload.FullName, camp, payload.paymentMethod, gen));
}

function finishSubmission(id, name, camp, pay, gen) {
    document.getElementById("ticket-id").innerText = id; 
    document.getElementById("ticket-name").innerText = name; 
    document.getElementById("ticket-camp").innerText = camp;
    document.getElementById("ticket-amount").innerText = pay === "Free" ? "₹0" : "₹" + currentCampFee;
    
    // GENERATE THE TICKET QR CODE
    const qrImg = document.getElementById("ticket-qr-code");
    if(qrImg) {
        qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${id}`;
        qrImg.style.display = "block";
    }

    document.getElementById("form-screen").classList.add("hidden"); 
    document.getElementById("success-screen").classList.remove("hidden"); 
    window.scrollTo(0, 0);
    
    const tWa = gen === 'Boy' ? currentWaLinkBoys : currentWaLinkGirls;
    const msg = document.getElementById("dynamic-next-steps");
    if(tWa) { msg.innerHTML = `✅ Registration saved! Redirecting to WhatsApp in 3s...`; setTimeout(() => window.location.href = tWa, 3000); }
    else { msg.innerHTML = `✅ Ticket saved to your device successfully!`; }

    setTimeout(() => {
        const ticketElement = document.getElementById('ticket-capture-area');
        html2canvas(ticketElement, { backgroundColor: document.body.classList.contains('dark-theme') ? '#1e293b' : '#ffffff', scale: 2, useCORS: true }).then(canvas => {
            const img = canvas.toDataURL('image/png');
            ticketElement.innerHTML = `<img src="${img}" class="auto-ticket" style="width:100%; border-radius:16px; display:block; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">`;
            ticketElement.style.padding = "0"; ticketElement.style.border = "none"; ticketElement.style.background = "transparent";
            try { const link = document.createElement('a'); link.download = 'Ticket_' + id + '.png'; link.href = img; link.click(); } catch(e){}
        });
    }, 500);
}
