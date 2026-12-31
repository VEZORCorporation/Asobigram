(() => {
    const DEFAULT_KEY = 'CV_V2_DEFAULT_VAULT_KEY_#94';
    const MAGIC_HEADER = 'CV2::';
    const VAULT_PREFIX = 'VAULT://';
    const STD_B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    const SYM_MAP = 'q9!K@x3#M$p7%Z&r2*L^w8(T)y5_B+d4=N~f6?V>h1<J:c0;G{s}A[u]E,W.H-P/R';

    const $ = (id) => document.getElementById(id);

    const tabEncrypt = $('tabEncrypt');
    const tabDecrypt = $('tabDecrypt');
    const panelEncrypt = $('panelEncrypt');
    const panelDecrypt = $('panelDecrypt');

    const encryptInput = $('encryptInput');
    const encryptKey = $('encryptKey');
    const cipherFormat = $('cipherFormat');
    const encryptCharCount = $('encryptCharCount');
    const encryptOutput = $('encryptOutput');
    const encryptOutputLen = $('encryptOutputLen');
    const encryptError = $('encryptError');
    const encryptErrorText = $('encryptErrorText');

    const decryptInput = $('decryptInput');
    const decryptKey = $('decryptKey');
    const decryptCharCount = $('decryptCharCount');
    const decryptOutput = $('decryptOutput');
    const decryptOutputLen = $('decryptOutputLen');
    const decryptError = $('decryptError');
    const decryptErrorText = $('decryptErrorText');

    const infoModal = $('infoModal');
    const toast = $('toast');
    const toastText = $('toastText');

    let currentEncryptedValue = '';
    let currentDecryptedValue = '';
    let toastTimer = null;

    function showToast(message) {
        if (!toast || !toastText) return;
        toastText.textContent = message;
        toast.classList.remove('opacity-0', 'translate-y-4');
        toast.classList.add('opacity-100', 'translate-y-0');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove('opacity-100', 'translate-y-0');
            toast.classList.add('opacity-0', 'translate-y-4');
        }, 2200);
    }

    function fallbackCopy(text, successMsg) {
        const tempArea = document.createElement('textarea');
        tempArea.value = text;
        tempArea.style.position = 'fixed';
        tempArea.style.left = '-9999px';
        document.body.appendChild(tempArea);
        tempArea.focus();
        tempArea.select();
        try {
            document.execCommand('copy');
            showToast(successMsg);
        } catch (_) {
            showToast('Select and copy manually.');
        } finally {
            document.body.removeChild(tempArea);
        }
    }

    function copyToClipboard(text, successMsg) {
        if (!text) {
            showToast('Nothing to copy yet!');
            return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text)
                .then(() => showToast(successMsg))
                .catch(() => fallbackCopy(text, successMsg));
        } else {
            fallbackCopy(text, successMsg);
        }
    }

    function setActiveTab(mode) {
        if (!panelEncrypt || !panelDecrypt || !tabEncrypt || !tabDecrypt) return;
        if (mode === 'encrypt') {
            panelEncrypt.classList.remove('hidden');
            panelEncrypt.classList.add('flex');
            panelDecrypt.classList.add('hidden');
            panelDecrypt.classList.remove('flex');
            tabEncrypt.className = 'flex-1 py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 bg-cyan-500/20 text-cyan-300 border border-cyan-400/30';
            tabDecrypt.className = 'flex-1 py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 text-slate-400 hover:text-slate-200 border border-transparent';
        } else {
            panelDecrypt.classList.remove('hidden');
            panelDecrypt.classList.add('flex');
            panelEncrypt.classList.add('hidden');
            panelEncrypt.classList.remove('flex');
            tabDecrypt.className = 'flex-1 py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 bg-violet-500/20 text-violet-300 border border-violet-400/30';
            tabEncrypt.className = 'flex-1 py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 text-slate-400 hover:text-slate-200 border border-transparent';
        }
    }

    window.addEventListener('resize', () => {
        if (window.innerWidth >= 1024 && panelEncrypt && panelDecrypt) {
            panelEncrypt.classList.remove('hidden');
            panelEncrypt.classList.add('flex');
            panelDecrypt.classList.remove('hidden');
            panelDecrypt.classList.add('flex');
        }
    });

    function bytesToBase64(bytes) {
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    }

    function base64ToBytes(b64) {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    function xorBytes(dataBytes, keyBytes) {
        const result = new Uint8Array(dataBytes.length);
        for (let i = 0; i < dataBytes.length; i++) {
            result[i] = dataBytes[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 31 + 17) & 0xff);
        }
        return result;
    }

    function mapToSymbols(b64) {
        let out = '';
        for (let i = 0; i < b64.length; i++) {
            const idx = STD_B64.indexOf(b64[i]);
            out += idx !== -1 ? SYM_MAP[idx] : b64[i];
        }
        return out;
    }

    function mapFromSymbols(symStr) {
        let out = '';
        for (let i = 0; i < symStr.length; i++) {
            const idx = SYM_MAP.indexOf(symStr[i]);
            if (idx === -1) throw new Error('Invalid character detected in cipher text.');
            out += STD_B64[idx];
        }
        return out;
    }

    function encryptMessage(plainText, userKey, format) {
        const encoder = new TextEncoder();
        const dataBytes = encoder.encode(MAGIC_HEADER + plainText);
        const effectiveKey = (userKey && userKey.trim().length > 0) ? userKey.trim() : DEFAULT_KEY;
        const scrambled = mapToSymbols(bytesToBase64(xorBytes(dataBytes, encoder.encode(effectiveKey))));
        return format === 'vault' ? VAULT_PREFIX + scrambled : scrambled;
    }

    function decryptMessage(cipherText, userKey) {
        let cleaned = cipherText.trim();
        if (cleaned.startsWith(VAULT_PREFIX)) cleaned = cleaned.slice(VAULT_PREFIX.length);
        cleaned = cleaned.replace(/\s+/g, '');
        if (!cleaned) throw new Error('Please paste an encrypted password to decrypt.');
        const encoder = new TextEncoder();
        const effectiveKey = (userKey && userKey.trim().length > 0) ? userKey.trim() : DEFAULT_KEY;
        const decodedBytes = xorBytes(base64ToBytes(mapFromSymbols(cleaned)), encoder.encode(effectiveKey));
        const result = new TextDecoder('utf-8', { fatal: false }).decode(decodedBytes);
        if (!result.startsWith(MAGIC_HEADER)) {
            throw new Error('Decryption failed! Check the pasted code or Secret Key.');
        }
        return result.slice(MAGIC_HEADER.length);
    }

    function showError(container, textEl, msg) {
        if (textEl) textEl.textContent = msg;
        if (container) container.classList.remove('hidden');
    }

    function hideError(container) {
        if (container) container.classList.add('hidden');
    }

    if (encryptInput) {
        encryptInput.addEventListener('input', () => {
            if (encryptCharCount) encryptCharCount.textContent = encryptInput.value.length + ' chars';
            hideError(encryptError);
        });
    }

    if (decryptInput) {
        decryptInput.addEventListener('input', () => {
            if (decryptCharCount) decryptCharCount.textContent = decryptInput.value.length + ' chars';
            hideError(decryptError);
        });
    }

    if (tabEncrypt) tabEncrypt.addEventListener('click', () => setActiveTab('encrypt'));
    if (tabDecrypt) tabDecrypt.addEventListener('click', () => setActiveTab('decrypt'));

    const btnEncrypt = $('btnEncrypt');
    if (btnEncrypt) {
        btnEncrypt.addEventListener('click', () => {
            hideError(encryptError);
            const text = encryptInput ? encryptInput.value : '';
            if (!text.trim()) {
                showError(encryptError, encryptErrorText, 'Please enter a message before converting.');
                return;
            }
            try {
                const encoded = encryptMessage(text, encryptKey ? encryptKey.value : '', cipherFormat ? cipherFormat.value : 'symbols');
                currentEncryptedValue = encoded;
                if (encryptOutput) encryptOutput.textContent = encoded;
                if (encryptOutputLen) encryptOutputLen.textContent = encoded.length + ' chars';
                showToast('Message encrypted successfully!');
            } catch (err) {
                showError(encryptError, encryptErrorText, err.message || 'Encryption error occurred.');
            }
        });
    }

    const btnDecrypt = $('btnDecrypt');
    if (btnDecrypt) {
        btnDecrypt.addEventListener('click', () => {
            hideError(decryptError);
            const cipher = decryptInput ? decryptInput.value : '';
            if (!cipher.trim()) {
                showError(decryptError, decryptErrorText, 'Please paste the encrypted password or Vault Address.');
                return;
            }
            try {
                const decoded = decryptMessage(cipher, decryptKey ? decryptKey.value : '');
                currentDecryptedValue = decoded;
                if (decryptOutput) decryptOutput.textContent = decoded;
                if (decryptOutputLen) decryptOutputLen.textContent = decoded.length + ' chars';
                showToast('Original message revealed!');
            } catch (err) {
                currentDecryptedValue = '';
                if (decryptOutput) decryptOutput.innerHTML = '<span class="text-rose-400/80 italic font-sans">Unable to reveal message. Check your input and secret key.</span>';
                if (decryptOutputLen) decryptOutputLen.textContent = '0 chars';
                showError(decryptError, decryptErrorText, err.message);
            }
        });
    }

    const btnCopyEncrypted = $('btnCopyEncrypted');
    if (btnCopyEncrypted) {
        btnCopyEncrypted.addEventListener('click', () => copyToClipboard(currentEncryptedValue, 'Password copied to clipboard!'));
    }

    const btnCopyDecrypted = $('btnCopyDecrypted');
    if (btnCopyDecrypted) {
        btnCopyDecrypted.addEventListener('click', () => copyToClipboard(currentDecryptedValue, 'Original message copied!'));
    }

    const btnSendToDecrypt = $('btnSendToDecrypt');
    if (btnSendToDecrypt) {
        btnSendToDecrypt.addEventListener('click', () => {
            if (!currentEncryptedValue) {
                showToast('Encrypt a message first!');
                return;
            }
            if (decryptInput) decryptInput.value = currentEncryptedValue;
            if (decryptKey && encryptKey) decryptKey.value = encryptKey.value;
            if (decryptCharCount) decryptCharCount.textContent = currentEncryptedValue.length + ' chars';
            hideError(decryptError);
            if (window.innerWidth < 1024) setActiveTab('decrypt');
            showToast('Loaded into Decrypt panel!');
        });
    }

    const btnClearEncrypt = $('btnClearEncrypt');
    if (btnClearEncrypt) {
        btnClearEncrypt.addEventListener('click', () => {
            if (encryptInput) encryptInput.value = '';
            if (encryptKey) encryptKey.value = '';
            currentEncryptedValue = '';
            if (encryptCharCount) encryptCharCount.textContent = '0 chars';
            if (encryptOutputLen) encryptOutputLen.textContent = '0 chars';
            if (encryptOutput) encryptOutput.innerHTML = '<span class="text-slate-600 italic font-sans">Your randomized password or Vault Address will appear here...</span>';
            hideError(encryptError);
        });
    }

    const btnClearDecrypt = $('btnClearDecrypt');
    if (btnClearDecrypt) {
        btnClearDecrypt.addEventListener('click', () => {
            if (decryptInput) decryptInput.value = '';
            if (decryptKey) decryptKey.value = '';
            currentDecryptedValue = '';
            if (decryptCharCount) decryptCharCount.textContent = '0 chars';
            if (decryptOutputLen) decryptOutputLen.textContent = '0 chars';
            if (decryptOutput) decryptOutput.innerHTML = '<span class="text-slate-600 italic">The revealed original message will appear here...</span>';
            hideError(decryptError);
        });
    }

    const btnDemoSample = $('btnDemoSample');
    if (btnDemoSample) {
        btnDemoSample.addEventListener('click', () => {
            const sampleMsg = 'Meet me at the coffee shop at 6:30 PM! Bring the blue notebook. 🔐';
            if (encryptInput) encryptInput.value = sampleMsg;
            if (encryptCharCount) encryptCharCount.textContent = sampleMsg.length + ' chars';
            if (cipherFormat) cipherFormat.value = 'vault';
            hideError(encryptError);
            hideError(decryptError);

            const keyVal = encryptKey ? encryptKey.value : '';
            const encoded = encryptMessage(sampleMsg, keyVal, 'vault');
            currentEncryptedValue = encoded;
            if (encryptOutput) encryptOutput.textContent = encoded;
            if (encryptOutputLen) encryptOutputLen.textContent = encoded.length + ' chars';

            if (decryptInput) decryptInput.value = encoded;
            if (decryptKey) decryptKey.value = keyVal;
            if (decryptCharCount) decryptCharCount.textContent = encoded.length + ' chars';

            const decoded = decryptMessage(encoded, keyVal);
            currentDecryptedValue = decoded;
            if (decryptOutput) decryptOutput.textContent = decoded;
            if (decryptOutputLen) decryptOutputLen.textContent = decoded.length + ' chars';
            showToast('Demo message encrypted & decrypted!');
        });
    }

    const btnHowItWorks = $('btnHowItWorks');
    const btnGotIt = $('btnGotIt');
    const openModal = () => {
        if (infoModal) {
            infoModal.classList.remove('hidden');
            infoModal.classList.add('flex');
        }
    };
    const closeModal = () => {
        if (infoModal) {
            infoModal.classList.add('hidden');
            infoModal.classList.remove('flex');
        }
    };
    if (btnHowItWorks) btnHowItWorks.addEventListener('click', openModal);
    if (btnGotIt) btnGotIt.addEventListener('click', closeModal);
    if (infoModal) {
        infoModal.addEventListener('click', (e) => {
            if (e.target === infoModal) closeModal();
        });
    }
})();