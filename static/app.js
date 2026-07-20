// YT AI Studio - ChatGPT-Style Logic with Custom YouTube Avatars & Sidebar Drawer

let currentActiveVideoId = null;

// User Avatar SVG: Clean Rounded Profile Silhouette
const USER_AVATAR_SVG = `
    <div class="avatar" title="User Profile">
        <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 4c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm0 14c-2.03 0-4.43-.82-6.14-2.88 1.54-1.2 3.84-1.92 6.14-1.92s4.6.72 6.14 1.92C16.43 19.18 14.03 20 12 20z"/>
        </svg>
    </div>
`;

// AI Assistant Avatar SVG: Official YouTube Red Play Button Badge
const AI_AVATAR_SVG = `
    <div class="avatar" title="YT AI Studio Assistant">
        <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6.5 4.5-6.5 4.5z"/>
        </svg>
    </div>
`;

document.addEventListener('DOMContentLoaded', () => {
    const chatInput = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const chatStream = document.getElementById('chatStream');
    const welcomeHero = document.getElementById('welcomeHero');
    const quickChips = document.querySelectorAll('.chip');
    const chatContainer = document.querySelector('.chat-container');

    // Sidebar Drawer elements
    const toggleDrawerBtn = document.getElementById('toggleDrawerBtn');
    const closeDrawerBtn = document.getElementById('closeDrawerBtn');
    const videoDrawer = document.getElementById('videoDrawer');
    const drawerEmbed = document.getElementById('drawerVideoEmbed');
    const drawerTitle = document.getElementById('drawerVideoTitle');
    const drawerMeta = document.getElementById('drawerVideoMeta');

    if (toggleDrawerBtn && videoDrawer) {
        toggleDrawerBtn.addEventListener('click', () => {
            videoDrawer.classList.toggle('open');
        });
    }

    if (closeDrawerBtn && videoDrawer) {
        closeDrawerBtn.addEventListener('click', () => {
            videoDrawer.classList.remove('open');
        });
    }

    function updateVideoDrawer(info) {
        if (!info) return;
        if (info.video_id) currentActiveVideoId = info.video_id;

        if (drawerEmbed && info.embed_url) {
            drawerEmbed.src = info.embed_url;
        }
        if (drawerTitle && info.title) {
            drawerTitle.innerText = info.title;
        }
        if (drawerMeta) {
            drawerMeta.innerText = `${info.channel || 'YouTube'} • ${formatNumber(info.views)} views • Duration: ${info.duration || 'N/A'}`;
        }
    }

    async function sendMessage(text) {
        if (!text || !text.trim()) return;

        const cleanText = text.trim();

        // Hide welcome hero on first message
        if (welcomeHero) {
            welcomeHero.style.display = 'none';
        }

        // 1. Render User Message Bubble
        const userMsg = document.createElement('div');
        userMsg.className = 'message user';
        userMsg.innerHTML = `
            ${USER_AVATAR_SVG}
            <div class="message-body">
                <div class="bubble">${escapeHtml(cleanText)}</div>
            </div>
        `;
        chatStream.appendChild(userMsg);
        chatInput.value = '';
        chatContainer.scrollTop = chatContainer.scrollHeight;

        // 2. Render Loading AI Message Bubble with ROTATING SPINNER
        const loadingId = 'loading-' + Date.now();
        const loadingMsg = document.createElement('div');
        loadingMsg.className = 'message ai';
        loadingMsg.id = loadingId;
        loadingMsg.innerHTML = `
            ${AI_AVATAR_SVG}
            <div class="message-body">
                <div class="tool-badge">⚡ Analyzing intent & executing tools...</div>
                <div class="bubble" style="display:flex; align-items:center; gap:8px;">
                    <span class="spinner"></span>
                    <span>Thinking...</span>
                </div>
            </div>
        `;
        chatStream.appendChild(loadingMsg);
        chatContainer.scrollTop = chatContainer.scrollHeight;

        try {
            // 3. Send API POST request to FastAPI backend with saved active video memory
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    query: cleanText,
                    active_video_id: currentActiveVideoId 
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || 'Server returned error');
            }

            const data = await response.json();

            // Remove loading bubble
            const loadingElem = document.getElementById(loadingId);
            if (loadingElem) loadingElem.remove();

            // Save active video ID & update sidebar drawer video player
            if (data.video_info) {
                updateVideoDrawer(data.video_info);
            }

            // Render Final AI Message Bubble
            const toolsText = data.executed_tools && data.executed_tools.length > 0 
                ? `⚡ Executed tool(s): ${data.executed_tools.join(', ')}` 
                : `⚡ Agent response`;

            const aiMsg = document.createElement('div');
            aiMsg.className = 'message ai';
            aiMsg.innerHTML = `
                ${AI_AVATAR_SVG}
                <div class="message-body">
                    <div class="tool-badge">${toolsText}</div>
                    <div class="bubble">${formatMarkdown(data.response)}</div>
                    ${buildIntentCardsNoEmbed(data)}
                </div>
            `;
            chatStream.appendChild(aiMsg);
            chatContainer.scrollTop = chatContainer.scrollHeight;

        } catch (error) {
            console.error(error);
            const loadingElem = document.getElementById(loadingId);
            if (loadingElem) loadingElem.remove();

            const errorMsg = document.createElement('div');
            errorMsg.className = 'message ai';
            errorMsg.innerHTML = `
                <div class="avatar" style="background:#ef4444;">❌</div>
                <div class="message-body">
                    <div class="bubble" style="border-color:#ef4444; color:#f87171;">
                        Error processing query: ${escapeHtml(error.message)}
                    </div>
                </div>
            `;
            chatStream.appendChild(errorMsg);
            chatContainer.scrollTop = chatContainer.scrollHeight;
        }
    }

    sendBtn.addEventListener('click', () => sendMessage(chatInput.value));

    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            sendMessage(chatInput.value);
        }
    });

    quickChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const promptText = chip.getAttribute('data-prompt') || chip.innerText;
            sendMessage(promptText);
        });
    });
});

// Build Intent Cards (NO REPEATING VIDEO EMBEDS IN CHAT STREAM!)
function buildIntentCardsNoEmbed(data) {
    const executed = data.executed_tools || [];
    const focusTab = data.focus_tab || '';
    const info = data.video_info || {};

    // 1. THUMBNAIL ONLY: Render ONLY Thumbnail Grid
    if (focusTab === 'tabThumbnails' || (executed.length === 1 && executed[0] === 'get_thumbnails')) {
        if (data.thumbnails && data.thumbnails.length > 0) {
            return `
                <div class="inline-video-card" style="padding:16px; margin-top:12px;">
                    <div style="font-size:0.88rem; font-weight:600; color:var(--text-main); margin-bottom:12px;">🖼️ High-Res Thumbnails</div>
                    <div class="thumbnail-grid">
                        ${data.thumbnails.map(t => `
                            <div class="thumb-card">
                                <img class="thumb-img" src="${t.url}" alt="Thumbnail">
                                <div class="thumb-footer">
                                    <span class="resolution-badge">${t.resolution || 'Image'}</span>
                                    <a href="${t.url}" target="_blank" class="action-btn">View Full</a>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
    }

    // 2. TRANSCRIPT ONLY: Render ONLY Full Transcript Box
    if (focusTab === 'tabTranscript' && data.transcript) {
        return `
            <div class="inline-video-card" style="padding:16px; margin-top:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                    <span style="font-size:0.88rem; font-weight:600; color:var(--text-main);">📜 Full Video Transcript</span>
                    <button class="action-btn" onclick="copyTranscriptText(this)">📋 Copy Text</button>
                </div>
                <div class="transcript-box">${escapeHtml(data.transcript)}</div>
            </div>
        `;
    }

    // 3. STATS ONLY: Render ONLY Metadata & Stats Grid
    if (focusTab === 'tabStats' && info.views) {
        return `
            <div class="inline-video-card" style="padding:16px; margin-top:12px;">
                <div style="font-size:0.88rem; font-weight:600; color:var(--text-main); margin-bottom:12px;">📊 Video Analytics: ${escapeHtml(info.title)}</div>
                <div class="stats-grid">
                    <div class="stat-card"><span class="stat-label">Views</span><span class="stat-value">${formatNumber(info.views)}</span></div>
                    <div class="stat-card"><span class="stat-label">Likes</span><span class="stat-value">${formatNumber(info.likes)}</span></div>
                    <div class="stat-card"><span class="stat-label">Comments</span><span class="stat-value">${formatNumber(info.comments)}</span></div>
                    <div class="stat-card"><span class="stat-label">Duration</span><span class="stat-value">${info.duration || '-'}</span></div>
                </div>
            </div>
        `;
    }

    return '';
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.innerText = text;
    return div.innerHTML;
}

function formatMarkdown(text) {
    if (!text) return '';
    let formatted = escapeHtml(text);

    // Convert bold text **word** to <strong>
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Convert markdown links [title](url) to clickable links <a href="url">title</a>
    formatted = formatted.replace(/\[(.*?)\]\((https?:\/\/[^\s\)]+)\)/g, '<a href="$2" target="_blank" class="chat-link">$1</a>');

    // Convert remaining raw URLs to clickable links
    formatted = formatted.replace(/(^|[^"])((https?:\/\/)(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*))/g, '$1<a href="$2" target="_blank" class="chat-link">$2</a>');

    // Convert newlines to <br>
    formatted = formatted.replace(/\n/g, '<br>');
    return formatted;
}

function formatNumber(num) {
    if (!num) return '0';
    return Number(num).toLocaleString();
}

function copyTranscriptText(btn) {
    const container = btn.closest('.inline-video-card');
    const text = container ? container.querySelector('.transcript-box').innerText : '';
    navigator.clipboard.writeText(text).then(() => {
        alert('Transcript copied to clipboard!');
    });
}
