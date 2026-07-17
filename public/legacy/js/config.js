// js/config.js
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxSJfEQfVomQxyZYxF5OLUR_uZ1gAQQSZcTUjHsJNxI7nsWvmlz_hiYAoBXYNBW6GJD/exec";

// --- THEME LOGIC ---
function applyTheme(isDark) {
    if(isDark) {
        document.body.classList.add('dark-theme');
        if(document.getElementById('theme-toggle')) document.getElementById('theme-toggle').checked = false;
    } else {
        document.body.classList.remove('dark-theme');
        if(document.getElementById('theme-toggle')) document.getElementById('theme-toggle').checked = true;
    }
}

function toggleTheme() {
    const isDark = !document.getElementById('theme-toggle').checked;
    localStorage.setItem('wisdomTheme', isDark ? 'dark' : 'light'); 
    applyTheme(isDark);
}

// Auto-apply theme immediately on page load
(function() {
    const savedTheme = localStorage.getItem('wisdomTheme');
    if(savedTheme === 'dark') applyTheme(true);
})();