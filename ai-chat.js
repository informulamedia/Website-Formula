/* ============================================================
   AI CHAT WIDGET — single file JS
   Include: <script src="ai-chat.js"></script>
   ============================================================ */
(function () {
  'use strict';

  // ================== KONFIGURASI ==================
  const CONFIG = {
    // Ganti dengan endpoint aksita.ai kamu
    apiUrl: 'https://api.aksita.ai/v1/chat/completions',
    apiKey: 'ISI_API_KEY_AKSITA_KAMU', // kalau perlu
    model: 'aksita-default',           // sesuaikan
    systemPrompt: 'Kamu adalah asisten AI yang ramah dan membantu.',
    botName: 'Asisten AI',
    botSubtitle: 'Online',
    placeholder: 'Tulis pesan...',
    accent: '#6366f1',
    accent2: '#8b5cf6',
  };

  // ================== STATE ==================
  let messages = [];      // riwayat chat untuk konteks
  let isOpen = false;
  let isSending = false;

  // ================== INJECT CSS ==================
  const style = document.createElement('style');
  style.textContent = `
    #ai-fab {
      position: fixed; bottom: 24px; right: 24px;
      width: 60px; height: 60px; border-radius: 50%;
      border: none; cursor: pointer;
      background: linear-gradient(135deg, ${CONFIG.accent}, ${CONFIG.accent2});
      color: #fff; font-size: 26px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 24px rgba(99,102,241,.45);
      transition: transform .2s ease, box-shadow .2s ease;
      z-index: 9998;
    }
    #ai-fab:hover { transform: scale(1.08); box-shadow: 0 10px 30px rgba(99,102,241,.6); }
    #ai-fab:active { transform: scale(.95); }
    #ai-fab.hidden { display: none; }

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
      width: 34px; height: 34px; border-radius: 50%;
      background: rgba(255,255,255,.25);
      display: flex; align-items: center; justify-content: center;
      font-size: 18px;
    }
    .ai-header-info { flex: 1; }
    .ai-header-info h4 { margin: 0; font-size: 15px; font-weight: 600; }
    .ai-header-info span {
      font-size: 11.5px; opacity: .85;
      display: flex; align-items: center; gap: 5px;
    }
    .ai-status-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; }
    .ai-close {
      background: transparent; border: none; color: #fff;
      font-size: 22px; cursor: pointer; line-height: 1; padding: 0 2px; opacity: .85;
    }
    .ai-close:hover { opacity: 1; }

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
      color: #fff; font-size: 18px; cursor: pointer;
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
      #ai-fab { bottom: 16px; right: 16px; }
    }
  `;
  document.head.appendChild(style);

  // ================== BUAT ELEMEN ==================
  const fab = document.createElement('button');
  fab.id = 'ai-fab';
  fab.innerHTML = '💬';
  fab.title = 'Chat AI';

  const panel = document.createElement('div');
  panel.id = 'ai-panel';
  panel.innerHTML = `
    <div class="ai-header">
      <div class="ai-avatar">🤖</div>
      <div class="ai-header-info">
        <h4>${CONFIG.botName}</h4>
        <span><span class="ai-status-dot"></span>${CONFIG.botSubtitle}</span>
      </div>
      <button class="ai-close" title="Tutup">&times;</button>
    </div>
    <div class="ai-messages" id="ai-messages"></div>
    <div class="ai-input-area">
      <textarea id="ai-input" rows="1" placeholder="${CONFIG.placeholder}"></textarea>
      <button id="ai-send" title="Kirim">➤</button>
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

  // ================== PEMANGGILAN API ==================
  // >>> SESUAIKAN dengan format request aksita.ai <<<
  async function callAPI(history) {
    const body = {
      model: CONFIG.model,
      messages: [
        { role: 'system', content: CONFIG.systemPrompt },
        ...history,
      ],
      stream: false,
    };

    const headers = { 'Content-Type': 'application/json' };
    if (CONFIG.apiKey) headers['Authorization'] = 'Bearer ' + CONFIG.apiKey;

    const res = await fetch(CONFIG.apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${errText.slice(0, 120)}`);
    }

    const data = await res.json();

    // Sesuaikan path ambil jawaban dengan respons aksita.ai
    // Umumnya OpenAI-compatible: data.choices[0].message.content
    const content =
      data?.choices?.[0]?.message?.content ??
      data?.choices?.[0]?.text ??
      data?.reply ??
      data?.message ??
      data?.data?.reply ??
      '';

    if (!content) throw new Error('Respons API tidak berisi teks.');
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

  // auto-resize textarea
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