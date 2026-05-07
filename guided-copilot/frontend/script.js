// UPDATE THIS URL after deploying backend to Render:
// const API_URL = 'https://your-app-name.onrender.com/api';
const API_URL = 'http://localhost:3000/api';
let currentIntent = null;
let conversationHistory = [];
let currentCategory = null;
let lastQuestion = null;
let lastAnswer = null;
let currentFollowups = [];

// DOM Elements
const intentSelect = document.getElementById('intentSelect');
const categorySelect = document.getElementById('categorySelect');
const categorySection = document.getElementById('categorySection');
const messagesContainer = document.getElementById('messagesContainer');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const clearChatBtn = document.getElementById('clearChat');
const assistantNameSpan = document.getElementById('assistantName');
const loadingOverlay = document.getElementById('loadingOverlay');
const downloadChatBtn = document.getElementById('downloadChat');
const shareChatBtn = document.getElementById('shareChat');

// Show/Hide Loading (only for AI response, not for every question)
function showLoading() {
    if (loadingOverlay) {
        loadingOverlay.style.display = 'flex';
    }
    sendBtn.disabled = true;
    userInput.disabled = true;
}

function hideLoading() {
    if (loadingOverlay) {
        loadingOverlay.style.display = 'none';
    }
    sendBtn.disabled = false;
    userInput.disabled = false;
    userInput.focus();
}

// Add message to chat
function addMessage(sender, content, showAvatar = true) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    if (showAvatar) {
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = sender === 'bot' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';
        messageDiv.appendChild(avatar);
    }
    
    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    
    if (sender === 'bot') {
        messageContent.innerHTML = formatStructuredText(content);
        // Add copy button for bot messages
        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-btn';
        copyBtn.innerHTML = '<i class="fas fa-copy"></i> Copy';
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(content);
            copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
            setTimeout(() => {
                copyBtn.innerHTML = '<i class="fas fa-copy"></i> Copy';
            }, 2000);
        };
        messageContent.appendChild(copyBtn);
    } else {
        messageContent.textContent = content;
    }
    
    messageDiv.appendChild(messageContent);
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Format structured text with proper styling
function formatStructuredText(text) {
    let formatted = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/^📌\s(.*?)$/gm, '<div style="margin-top:12px;margin-bottom:8px;font-weight:600;color:#00897b;">📌 $1</div>')
        .replace(/^🔹\s(.*?)$/gm, '<div style="margin-top:10px;margin-bottom:6px;font-weight:600;color:#00897b;">🔹 $1</div>')
        .replace(/^✅\s(.*?)$/gm, '<div style="margin-top:12px;margin-bottom:8px;font-weight:600;color:#4caf50;">✅ $1</div>')
        .replace(/^📋\s(.*?)$/gm, '<div style="margin-top:10px;margin-bottom:6px;font-weight:600;color:#00897b;">📋 $1</div>')
        .replace(/^•\s(.*?)$/gm, '<div style="margin-left:20px;margin-bottom:6px;">• $1</div>')
        .replace(/^\d+\.\s(.*?)$/gm, '<div style="margin-left:20px;margin-bottom:6px;">$&</div>')
        .replace(/\n/g, '<br>');
    return formatted;
}

// Typing indicator
let isTyping = false;
let typingDiv = null;

function showTypingIndicator() {
    if (isTyping) return;
    isTyping = true;
    
    typingDiv = document.createElement('div');
    typingDiv.className = 'message bot';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-robot"></i>
        </div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
    if (typingDiv) {
        typingDiv.remove();
        typingDiv = null;
    }
    isTyping = false;
}

// Generate follow-up questions
async function generateFollowups(question, answer) {
    try {
        const cacheBuster = Date.now();
        const response = await fetch(`${API_URL}/followup?cb=${cacheBuster}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                intent: currentIntent,
                category: currentCategory,
                lastQuestion: question,
                lastAnswer: answer
            })
        });
        const data = await response.json();
        return data.followup || [];
    } catch (error) {
        console.error('Error generating follow-ups:', error);
        return [
            "Can you provide more specific details?",
            "What are the key requirements?",
            "Are there any important deadlines?",
            "What common mistakes should I avoid?"
        ];
    }
}

// Add follow-up dropdown
function addFollowupDropdown(questions) {
    const existing = document.querySelector('.followup-card');
    if (existing) existing.remove();
    
    if (!questions || questions.length === 0) return;
    currentFollowups = questions;
    
    const followupCard = document.createElement('div');
    followupCard.className = 'followup-card';
    followupCard.innerHTML = `
        <div class="followup-header">
            <i class="fas fa-lightbulb"></i>
            <span>Based on this answer, you might want to ask:</span>
        </div>
        <select id="followupSelect" class="followup-select" style="color: #000000 !important; background: white !important;">
            <option value="" style="color: #000000;">-- Select a question to ask --</option>
            ${questions.map(q => `<option value="${q.replace(/"/g, '&quot;')}" style="color: #000000;">${q}</option>`).join('')}
        </select>
        <button id="askFollowupBtn" class="ask-followup-btn">
            <i class="fas fa-paper-plane"></i> Ask Selected Question
        </button>
    `;
    
    messagesContainer.appendChild(followupCard);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    const askBtn = document.getElementById('askFollowupBtn');
    const select = document.getElementById('followupSelect');
    
    if (askBtn) {
        askBtn.addEventListener('click', () => {
            const selectedQuestion = select.value;
            if (selectedQuestion) {
                userInput.value = selectedQuestion;
                sendMessage();
                followupCard.remove();
            } else {
                showToast('Please select a question first');
            }
        });
    }
}

// Load intents from backend
async function loadIntents() {
    try {
        const response = await fetch(`${API_URL}/intents`);
        const intents = await response.json();
        
        intentSelect.innerHTML = '<option value="">Choose a role...</option>';
        intents.forEach(intent => {
            const option = document.createElement('option');
            option.value = intent.id;
            option.textContent = intent.name;
            intentSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading intents:', error);
        addMessage('bot', '❌ Cannot connect to server. Make sure backend is running on port 3000');
    }
}

// Handle intent selection
intentSelect.addEventListener('change', async (e) => {
    currentIntent = e.target.value;
    
    if (!currentIntent) {
        categorySection.style.display = 'none';
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/intents`);
        const intents = await response.json();
        const selected = intents.find(i => i.id === currentIntent);
        
        if (selected) {
            assistantNameSpan.textContent = selected.name;
            categorySelect.innerHTML = '<option value="">Choose a topic...</option>';
            selected.options.forEach(opt => {
                const option = document.createElement('option');
                option.value = opt;
                option.textContent = opt;
                categorySelect.appendChild(option);
            });
            categorySection.style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        addMessage('bot', 'Error loading categories');
    }
});

// Handle category selection
categorySelect.addEventListener('change', async (e) => {
    currentCategory = e.target.value;
    if (!currentCategory || !currentIntent) return;
    
    const question = `Tell me about ${currentCategory}`;
    lastQuestion = question;
    showTypingIndicator();
    
    try {
        const response = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                intent: currentIntent,
                category: currentCategory,
                userQuestion: question,
                conversationHistory: []
            })
        });
        
        const data = await response.json();
        hideTypingIndicator();
        
        if (data.response) {
            lastAnswer = data.response;
            addMessage('bot', data.response);
            const followups = await generateFollowups(lastQuestion, lastAnswer);
            addFollowupDropdown(followups);
            conversationHistory.push(
                { role: "user", content: lastQuestion },
                { role: "assistant", content: lastAnswer }
            );
        } else if (data.error) {
            addMessage('bot', `❌ Error: ${data.error}`);
        }
    } catch (error) {
        hideTypingIndicator();
        addMessage('bot', `❌ Network error: ${error.message}`);
    }
});

// Send message function
async function sendMessage() {
    const question = userInput.value.trim();
    if (!question) return;
    
    if (!currentIntent) {
        addMessage('bot', 'Please select your role first.');
        return;
    }
    
    if (!currentCategory) {
        addMessage('bot', 'Please select a category first.');
        return;
    }
    
    addMessage('user', question);
    userInput.value = '';
    lastQuestion = question;
    showTypingIndicator();
    
    try {
        const response = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                intent: currentIntent,
                category: currentCategory,
                userQuestion: question,
                conversationHistory: conversationHistory
            })
        });
        
        const data = await response.json();
        hideTypingIndicator();
        
        if (data.response) {
            lastAnswer = data.response;
            addMessage('bot', data.response);
            const followups = await generateFollowups(lastQuestion, lastAnswer);
            addFollowupDropdown(followups);
            conversationHistory.push(
                { role: "user", content: question },
                { role: "assistant", content: lastAnswer }
            );
            if (conversationHistory.length > 20) {
                conversationHistory = conversationHistory.slice(-20);
            }
        } else if (data.error) {
            addMessage('bot', `❌ Error: ${data.error}`);
        }
    } catch (error) {
        hideTypingIndicator();
        addMessage('bot', `❌ Error: ${error.message}`);
    }
}

// Clear chat
function clearChat() {
    messagesContainer.innerHTML = '';
    conversationHistory = [];
    currentFollowups = [];
    
    const welcomeMsg = document.createElement('div');
    welcomeMsg.className = 'message bot';
    welcomeMsg.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-robot"></i>
        </div>
        <div class="message-content">
            ✨ Chat cleared! Select a category to start a new conversation.
        </div>
    `;
    messagesContainer.appendChild(welcomeMsg);
    showToast('Chat cleared!');
}

// Download chat
function downloadChat() {
    const messages = [];
    const allMessages = document.querySelectorAll('.message');
    
    allMessages.forEach(msg => {
        const sender = msg.classList.contains('user') ? 'User' : 'Assistant';
        const contentElement = msg.querySelector('.message-content');
        if (contentElement && !contentElement.innerHTML.includes('followup-card')) {
            let content = contentElement.innerText;
            content = content.replace('Copy', '').replace('Copied!', '').trim();
            if (content && !content.includes('Chat cleared')) {
                messages.push(`${sender}: ${content}`);
            }
        }
    });
    
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const content = `Platform Copilot Chat\nDate: ${new Date().toLocaleString()}\n${'='.repeat(50)}\n\n${messages.join('\n\n')}`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `copilot-chat-${timestamp}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Chat downloaded! ✅');
}

// Share chat
function shareChat() {
    const messages = [];
    const allMessages = document.querySelectorAll('.message');
    
    allMessages.forEach(msg => {
        const sender = msg.classList.contains('user') ? 'User' : 'Assistant';
        const contentElement = msg.querySelector('.message-content');
        if (contentElement && !contentElement.innerHTML.includes('followup-card')) {
            let content = contentElement.innerText;
            content = content.replace('Copy', '').replace('Copied!', '').trim();
            if (content && !content.includes('Chat cleared')) {
                messages.push(`${sender}: ${content}`);
            }
        }
    });
    
    const shareContent = `Platform Copilot Chat\n\n${messages.join('\n\n')}`;
    navigator.clipboard.writeText(shareContent);
    showToast('Chat copied to clipboard! 📋');
}

// Show toast notification
function showToast(message) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Event listeners
sendBtn.addEventListener('click', sendMessage);
clearChatBtn.addEventListener('click', clearChat);

if (downloadChatBtn) {
    downloadChatBtn.addEventListener('click', downloadChat);
}
if (shareChatBtn) {
    shareChatBtn.addEventListener('click', shareChat);
}

// Enter key to send
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Auto-resize textarea
userInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 100) + 'px';
});

// Initialize
loadIntents();