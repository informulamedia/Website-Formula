/* ============================================================
   AI CHAT WIDGET — single file JS
   Include: <script src="ai-chat.js"></script>

   Cara isi API Key (pilih salah satu, JANGAN hardcode di file ini):
   1) Di HTML: <meta name="gemini-api-key" content="AQ....">
   2) Sebelum script: <script>window.GEMINI_API_KEY="AQ...."</script>
   3) Di console browser: localStorage.setItem('gemini_api_key','AQ....')
   ============================================================ */
(function () {
  'use strict';

  // ================== AMBIL API KEY ==================
  function getApiKey() {
    if (window.GEMINI_API_KEY) return window.GEMINI_API_KEY;
    const meta = document.querySelector('meta[name="gemini-api-key"]');
    if (meta && meta.content) return meta.content.trim();
    try {
      const ls = localStorage.getItem('gemini_api_key');
      if (ls) return ls.trim();
    } catch (e) {}
    return '';
  }

  // ================== KONFIGURASI ==================
  const CONFIG = {
    model: 'gemini-2.0-flash',
    apiBase: 'https://generativelanguage.googleapis.com/v1beta/models',
    systemPrompt: 'Kamu adalah asisten AI yang ramah dan membantu.',
    botName: 'Asisten AI',
    botSubtitle: 'Online',
    placeholder: 'Tulis pesan...',
    accent: '#6366f1',
    accent2: '#8b5cf6',
    robotImageUrl: '', // isi URL gambar robot transparan kalau mau
  };

  // ================== SVG ICONS ==================
  const ICONS = {
    robot: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none">
        <defs>
          <linearGradient id="aiRobotGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${CONFIG.accent}"/>
            <stop offset="100%" stop-color="${CONFIG.accent2}"/>
          </linearGradient>
        </defs>
        <line x1="32" y1="6" x2="32" y2="14" stroke="url(#aiRobotGrad)" stroke-width="3" stroke-linecap="round"/>
        <circle cx="32" cy="5" r="3" fill="url(#aiRobotGrad)"/>
        <rect x="14" y="14" width="36" height="30" rx="9" fill="url(#aiRobotGrad)"/>
        <rect x="8" y="24" width="6" height="12" rx="3" fill="url(#aiRobotGrad)"/>
        <rect x="50" y="24" width="6" height="12" rx="3" fill="url(#aiRobotGrad)"/>
        <circle cx="24" cy="28" r="4" fill="#fff"/>
        <circle cx="40" cy="28" r="4" fill="#fff"/>
        <circle cx="24" cy="28" r="1.8" fill="#1f2937"/>
        <circle cx="40" cy="28" r="1.8" fill="#1f2937"/>
        <rect x="26" y="36" width="12" height="3" rx="1.5" fill="#fff" opacity=".9"/>
        <rect x="20" y="46" width="24" height="12" rx="6" fill="url(#aiRobotGrad)" opacity=".85"/>
        <circle cx="28" cy="52" r="1.6" fill="#fff"/>
        <circle cx="32" cy="52" r="1.6" fill="#fff" opacity=".7"/>
        <circle cx="36" cy="52" r="1.6" fill="#fff" opacity=".45"/>
      </svg>
    `,
    robotAvatar: `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none" width="22" height="22">
        <line x1="32" y1="8" x2="32" y2="16" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
        <circle cx="32" cy="7" r="3" fill="#fff"/>
        <rect x="14" y="16" width="36" height="30" rx="9" fill="#fff"/>
        <circle cx="24" cy="30" r="3.5" fill="${CONFIG.accent}"/>
        <circle cx="40" cy="30" r="3.5" fill="${CONFIG.accent}"/>
        <rect x="26" y="38" width="12" height="3" rx="1.5" fill="${CONFIG.accent}"/>
      </svg>
    `,
    send: `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" width="20" height="20">
        <path d="M3.4 20.4l17.4-8.4a1 1 0 000-1.8L3.4 1.8a1 1 0 00-1.4 1.2l2.6 7.4 9.4 1.6-9.4 1.6-2.6 7.4a1 1 0 001.4 1.2z" fill="#fff"/>
      </svg>
    `,
    close: `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" width="20" height="20">
        <path d="M6 6l12 12M18 6L6 18" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    `,
  };

  // ================== STATE ==================
  let messages = [];
  let isOpen = false;
  let isSending = false;

  // ================== INJECT CSS ==================
  const style = document.createElement('style');
  style.textContent = `
    #ai-fab {
      position: fixed; bottom: 24px; right: 24px;
      width: 68px; height: 68px;
      padding: 0; margin: 0;
      border: none; outline: none;
      background: transparent;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      filter: drop-shadow(0 6px 14px rgba(99,102,241,.45));
      transition: transform .2s ease, filter .2s ease;
      z-index: 9998;
    }
    #ai-fab:hover {
      transform: scale(1.08) translateY(-2px);
      filter: drop-shadow(0 10px 20px rgba(99,102,241,.6));
    }
    #ai-fab:active { transform: scale(.95); }
    #ai-fab.hidden { display: none; }
    #ai-fab svg, #ai-fab img {
      width: 100%; height: 100%;
      object-fit: contain;
      display: block;
    }

    #ai-panel {
      position: fixed; bottom: 100px; right: 24px;
      width: 370px; height: 520px;
      max-height: calc(100vh - 140px);
      background: #fff; border-radius: 18px;
      box-shadow: 0 20px 60px rgba(0,0,0,.18);
      display: flex; flex-direction: column; overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      z-index: 9999;
      opacity: 0; transform: translateY(16px) scale(.97);
      pointer-events: none;
      transition: opacity .22s ease, transform .22s ease;
    }
    #ai-panel.open { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }

    .ai-header {
      background: linear-gradient(135deg, ${CONFIG.accent}, ${CONFIG.accent2});
      color: #fff; padding: 14px 16px;
      display: flex; align-items: center; gap: 10px; flex-shrink: 0;
    }
    .ai-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: rgba(255,255,255,.22);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .ai-avatar svg { width: 22px; height: 22px; display: block; }
    .ai-header-info { flex: 1; }
    .ai-header-info h4 { margin: 0; font-size: 15px; font-weight: 600; }
    .ai-header-info span {
      font-size: 11.5px; opacity: .88;
      display: flex; align-items: center; gap: 5px;
    }
    .ai-status-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; }
    .ai-close {
      background: transparent; border: none; cursor: pointer;
      padding: 4px; display: flex; align-items: center; justify-content: center;
      opacity: .85; border-radius: 6px;
      transition: opacity .15s ease, background .15s ease;
    }
    .ai-close:hover { opacity: 1; background: rgba(255,255,255,.15); }

    .ai-messages {
      flex: 1; overflow-y: auto; padding: 16px;
      background: #f7f7fb;
      display: flex; flex-direction: column; gap: 10px;
      scroll-behavior: smooth;
    }
    .ai-messages::-webkit-scrollbar { width: 6px; }
    .ai-messages::-webkit-scrollbar-thumb { background: #d4d4e0; border-radius: 3px; }

    .ai-msg {
      max-width: 82%; padding: 10px 13px; border-radius: 14px;
      font-size: 14px; line-height: 1.45; word-wrap: break-word;
      animation: ai-pop .25s ease; white-space: pre-wrap;
    }
    @keyframes ai-pop {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .ai-msg.bot {
      align-self: flex-start; background: #fff; color: #1f2937;
      border: 1px solid #ececf3; border-bottom-left-radius: 4px;
    }
    .ai-msg.user {
      align-self: flex-end;
      background: linear-gradient(135deg, ${CONFIG.accent}, ${CONFIG.accent2});
      color: #fff; border-bottom-right-radius: 4px;
    }

    .ai-typing {
      align-self: flex-start; background: #fff;
      border: 1px solid #ececf3; border-radius: 14px;
      border-bottom-left-radius: 4px; padding: 12px 14px;
      display: flex; gap: 5px;
    }
    .ai-typing span {
      width: 7px; height: 7px; border-radius: 50%;
      background: #a5a5c0; animation: ai-bounce 1.2s infinite;
    }
    .ai-typing span:nth-child(2) { animation-delay: .18s; }
    .ai-typing span:nth-child(3) { animation-delay: .36s; }
    @keyframes ai-bounce {
      0%, 60%, 100% { transform: translateY(0); opacity: .6; }
      30% { transform: translateY(-6px); opacity: 1; }
    }

    .ai-input-area {
      display: flex; gap: 8px; padding: 12px;
      background: #fff; border-top: 1px solid #ececf3; flex-shrink: 0;
    }
    #ai-input {
      flex: 1; border: 1px solid #dddde8; border-radius: 12px;
      padding: 10px 12px; font-size: 14px; outline: none;
      resize: none; font-family: inherit; max-height: 90px; line-height: 1.4;
    }
    #ai-input:focus { border-color: ${CONFIG.accent2}; }
    #ai-send {
      width: 44px; height: 44px; border: none; border-radius: 12px;
      background: linear-gradient(135deg, ${CONFIG.accent}, ${CONFIG.accent2});
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; transition: opacity .15s ease;
    }
    #ai-send:disabled { opacity: .45; cursor: not-allowed; }
    #ai-send:hover:not(:disabled) { opacity: .9; }

    @media (max-width: 480px) {
      #ai-panel {
        bottom: 0; right: 0;
        width: 100vw; height: 100vh; max-height: 100vh;
        border-radius: 0;
      }
      #ai-fab { bottom: 16px; right: 16px; width: 60px; height: 60px; }
    }
  `;
  document.head.appendChild(style);

  // ================== BUAT ELEMEN ==================
  const fab = document.createElement('button');
  fab.id = 'ai-fab';
  fab.title = 'Chat AI';
  fab.setAttribute('aria-label', 'Buka chat AI');

  if (CONFIG.robotImageUrl) {
    const img = document.createElement('img');
    img.src = CONFIG.robotImageUrl;
    img.alt = 'AI';
    fab.appendChild(img);
  } else {
    fab.innerHTML = ICONS.robot;
  }

  const panel = document.createElement('div');
  panel.id = 'ai-panel';
  panel.innerHTML = `
    <div class="ai-header">
      <div class="ai-avatar">${ICONS.robotAvatar}</div>
      <div class="ai-header-info">
        <h4>${CONFIG.botName}</h4>
        <span><span class="ai-status-dot"></span>${CONFIG.botSubtitle}</span>
      </div>
      <button class="ai-close" title="Tutup" aria-label="Tutup chat">${ICONS.close}</button>
    </div>
    <div class="ai-messages" id="ai-messages"></div>
    <div class="ai-input-area">
      <textarea id="ai-input" rows="1" placeholder="${CONFIG.placeholder}"></textarea>
      <button id="ai-send" title="Kirim" aria-label="Kirim pesan">${ICONS.send}</button>
    </div>
  `;

  document.body.appendChild(fab);
  document.body.appendChild(panel);

  const messagesEl = panel.querySelector('#ai-messages');
  const inputEl = panel.querySelector('#ai-input');
  const sendBtn = panel.querySelector('#ai-send');
  const closeBtn = panel.querySelector('.ai-close');

  // ================== FUNGSI UI ==================
  function addMessage(text, sender) {
    const div = document.createElement('div');
    div.className = 'ai-msg ' + sender;
    div.textContent = text;
    messagesEl.appendChild(div);
    scrollToBottom();
    return div;
  }

  function showTyping() {
    const t = document.createElement('div');
    t.className = 'ai-typing';
    t.id = 'ai-typing';
    t.innerHTML = '<span></span><span></span><span></span>';
    messagesEl.appendChild(t);
    scrollToBottom();
  }
  function hideTyping() {
    const t = document.getElementById('ai-typing');
    if (t) t.remove();
  }

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function openPanel() {
    isOpen = true;
    panel.classList.add('open');
    fab.classList.add('hidden');
    setTimeout(() => inputEl.focus(), 250);
  }
  function closePanel() {
    isOpen = false;
    panel.classList.remove('open');
    fab.classList.remove('hidden');
  }

  // ================== LOGIKA KIRIM ==================
  async function sendMessage() {
    const text = inputEl.value.trim();
    if (!text || isSending) return;

    addMessage(text, 'user');
    messages.push({ role: 'user', content: text });
    inputEl.value = '';
    inputEl.style.height = 'auto';
    isSending = true;
    sendBtn.disabled = true;

    showTyping();

    try {
      const reply = await callAPI(messages);
      hideTyping();
      addMessage(reply, 'bot');
      messages.push({ role: 'assistant', content: reply });
    } catch (err) {
      hideTyping();
      addMessage('⚠️ Gagal: ' + (err.message || 'terjadi kesalahan'), 'bot');
    } finally {
      isSending = false;
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  // ================== PEMANGGILAN API (GEMINI + x-goog-api-key) ==================
  async function callAPI(history) {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error('API Key belum diatur. Set window.GEMINI_API_KEY atau localStorage gemini_api_key.');
    }

    const contents = history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const body = {
      contents,
      systemInstruction: {
        parts: [{ text: CONFIG.systemPrompt }],
      },
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 2048,
      },
    };

    const url = `${CONFIG.apiBase}/${CONFIG.model}:generateContent`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${errText.slice(0, 180)}`);
    }

    const data = await res.json();
    const content =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') ?? '';

    if (!content) throw new Error('Respons Gemini kosong / diblokir.');
    return content;
  }

  // ================== EVENT ==================
  fab.addEventListener('click', openPanel);
  closeBtn.addEventListener('click', closePanel);
  sendBtn.addEventListener('click', sendMessage);

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 90) + 'px';
  });

  // Pesan sambutan
  addMessage('Halo! 👋 Ada yang bisa saya bantu?', 'bot');
  messages.push({
    role: 'assistant',
    content: 'Halo! 👋 Ada yang bisa saya bantu?',
  });

})();