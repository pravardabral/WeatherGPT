document.addEventListener("DOMContentLoaded", () => {
    const chatBox = document.getElementById("chat-box");
    const userInput = document.getElementById("userInput");
    const sendBtn = document.getElementById("sendBtn");
    const clearBtn = document.getElementById("clearBtn");

    // Scroll to bottom on load
    chatBox.scrollTop = chatBox.scrollHeight;

    function appendMessage(role, content) {
        const div = document.createElement("div");
        div.className = `d-flex mb-3 ${role === 'user' ? 'justify-content-end' : 'justify-content-start'}`;
        
        const bubble = document.createElement("div");
        bubble.className = `msg-bubble ${role === 'user' ? 'user-bubble' : 'ai-bubble'}`;
        bubble.innerHTML = content; 
        
        div.appendChild(bubble);
        chatBox.appendChild(div);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    async function sendMessage() {
        const text = userInput.value.trim();

        if (!text) return;

        // Show user message immediately
        appendMessage('user', text);
        userInput.value = "";

        // Add loading indicator
        const loadingId = "loading-" + Date.now();
        const loadingDiv = document.createElement("div");
        loadingDiv.id = loadingId;
        loadingDiv.className = "d-flex justify-content-start mb-3";
        loadingDiv.innerHTML = `<div class="msg-bubble ai-bubble"><i class="fa-solid fa-spinner fa-spin"></i> Checking models...</div>`;
        chatBox.appendChild(loadingDiv);
        chatBox.scrollTop = chatBox.scrollHeight;

        try {
            const response = await fetch('/send_message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text }) // API key is completely removed here
            });
            const data = await response.json();
            
            // Remove loading indicator
            document.getElementById(loadingId).remove();

            if (data.error) {
                appendMessage('model', `<span class="text-danger"><i class="fa-solid fa-circle-exclamation"></i> Error: ${data.error}</span>`);
            } else {
                let formattedResponse = data.response.replace(/\n/g, '<br>');
                appendMessage('model', formattedResponse);
            }
        } catch (err) {
            document.getElementById(loadingId).remove();
            appendMessage('model', `<span class="text-danger">Network error occurred.</span>`);
        }
    }

    sendBtn.addEventListener("click", sendMessage);
    userInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") sendMessage();
    });

    clearBtn.addEventListener("click", async () => {
        await fetch('/clear', { method: 'POST' });
        location.reload();
    });
});