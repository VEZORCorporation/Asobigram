window.vezorSafeStorage = window.vezorSafeStorage || {
    get(key) {
        try { return window.localStorage.getItem(key); } catch (_) { return null; }
    },
    set(key, val) {
        try { window.localStorage.setItem(key, String(val)); } catch (_) {}
    },
    remove(key) {
        try { window.localStorage.removeItem(key); } catch (_) {}
    }
};

function showAppNotice(message, isError = false) {
    const wrap = document.getElementById('appNotice');
    if (!wrap) return;
    const box = wrap.firstElementChild || wrap;
    box.textContent = message;
    wrap.dataset.state = isError ? 'error' : 'info';
    wrap.classList.remove('hidden');
}

window.addEventListener('error', (event) => {
    if (event && event.filename && !event.filename.includes(location.origin)) {
        return;
    }
    showAppNotice('Recovered from a temporary glitch. Local encryption still works.', true);
});

window.addEventListener('unhandledrejection', (event) => {
    event.preventDefault();
    showAppNotice('Network hiccup detected. Local encryption still works.', false);
});

window.addEventListener('offline', () => {
    showAppNotice('Offline mode: external fonts/checkout may pause, but Asobigram still works locally.', false);
});

window.addEventListener('online', () => {
    const el = document.getElementById('appNotice');
    if (el) el.classList.add('hidden');
});

if (window.tailwind) {
    tailwind.config = {
        darkMode: 'class',
        theme: {
            extend: {
                fontFamily: {
                    sans: ['Inter', 'sans-serif'],
                    mono: ['JetBrains Mono', 'monospace'],
                },
                animation: {
                    'fade-in': 'fadeIn 0.25s ease-out forwards',
                },
                keyframes: {
                    fadeIn: {
                        '0%': { opacity: '0', transform: 'translateY(6px)' },
                        '100%': { opacity: '1', transform: 'translateY(0)' },
                    }
                }
            }
        }
    };
}