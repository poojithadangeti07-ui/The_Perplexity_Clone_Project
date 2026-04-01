document.addEventListener('DOMContentLoaded', () => {
    const textarea = document.getElementById('search-input');
    const submitBtn = document.getElementById('submit-btn');
    const chatHistory = document.getElementById('chat-history');
    
    // File Upload Elements
    const plusBtn = document.querySelector('.plus-btn');
    const fileInput = document.getElementById('file-input');
    const contextBadge = document.getElementById('context-badge');
    const filenameDisplay = document.getElementById('filename-display');
    const clearContextBtn = document.getElementById('clear-context');

    // Auto-resize textarea as user types
    textarea.addEventListener('input', () => {
        textarea.style.height = 'auto';
        textarea.style.height = (textarea.scrollHeight) + 'px';
        
        if (textarea.value.trim() !== '') {
            submitBtn.style.opacity = '1';
            submitBtn.style.cursor = 'pointer';
        } else {
            submitBtn.style.opacity = '0.5';
        }
    });

    textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (textarea.value.trim() !== '') {
                handleSubmit();
            }
        }
    });

    // File Upload Logic
    plusBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        // Show loading state/notification?
        addMessage(`Uploading ${file.name}...`, 'ai');

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();

            if (data.success) {
                // Show context badge
                contextBadge.classList.remove('hidden');
                filenameDisplay.innerText = file.name;
                addMessage(`Successfully uploaded and understood ${file.name}. You can now ask questions about it.`, 'ai');
            } else {
                addMessage(`Upload failed: ${data.error}`, 'ai');
            }
        } catch (error) {
            addMessage(`Connectivity Error during upload: ${error.message}`, 'ai');
        }
        
        // Reset file input
        fileInput.value = '';
    });

    clearContextBtn.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/clear_context', { method: 'POST' });
            const data = await response.json();
            if (data.success) {
                contextBadge.classList.add('hidden');
                addMessage("Document context cleared.", 'ai');
            }
        } catch (error) {
            console.error("Error clearing context:", error);
        }
    });

    // Handle form submission
    async function handleSubmit() {
        const query = textarea.value.trim();
        if (!query) return;

        addMessage(query, 'user');

        textarea.value = '';
        textarea.style.height = 'auto';
        submitBtn.style.opacity = '0.5';

        const loadingId = addLoadingIndicator();

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: query })
            });

            const data = await response.json();
            removeLoadingIndicator(loadingId);

            if (data.response) {
                addMessage(data.response, 'ai');
            } else if (data.error) {
                addMessage(`Error: ${data.error}`, 'ai');
            }
        } catch (error) {
            removeLoadingIndicator(loadingId);
            addMessage(`Connectivity Error: ${error.message}`, 'ai');
            console.error('Fetch error:', error);
        }
    }

    function addMessage(text, type) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${type}-message`;
        msgDiv.innerText = text;
        chatHistory.appendChild(msgDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    function addLoadingIndicator() {
        const loadingId = 'loading-' + Date.now();
        const loadingDiv = document.createElement('div');
        loadingDiv.id = loadingId;
        loadingDiv.className = 'loading-dots ai-message message';
        loadingDiv.innerHTML = `
            <div class="dot"></div>
            <div class="dot"></div>
            <div class="dot"></div>
        `;
        chatHistory.appendChild(loadingDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
        return loadingId;
    }

    function removeLoadingIndicator(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    submitBtn.addEventListener('click', handleSubmit);

    const suggestionChips = document.querySelectorAll('.suggestion-chip');
    suggestionChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const text = chip.querySelector('span').innerText;
            textarea.value = `Tell me more about how to ${text.toLowerCase()}...`;
            textarea.dispatchEvent(new Event('input'));
            textarea.focus();
        });
    });

    const listItems = document.querySelectorAll('.suggestion-list li');
    listItems.forEach(item => {
        item.addEventListener('click', () => {
            textarea.value = item.innerText;
            textarea.dispatchEvent(new Event('input'));
            textarea.focus();
        });
    });
});
