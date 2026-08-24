document.addEventListener("DOMContentLoaded", () => {
    const chatBox = document.getElementById("chat-box");
    const userInput = document.getElementById("userInput");
    const sendBtn = document.getElementById("sendBtn");
    const micBtn = document.getElementById("micBtn");
    const clearBtn = document.getElementById("clearBtn");
    
    const mascotContainer = document.getElementById("mascot-container");
    const mascotBadge = document.getElementById("mascot-status-badge");
    const mascotCaption = document.getElementById("mascot-caption");
    const advisoryText = document.getElementById("advisoryText");
    const futureForecastList = document.getElementById("futureForecastList");

    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

    // --- Weather Advisory Generator ---
    function renderAdvisory(type) {
        if(!advisoryText) return;
        const advisories = {
            sunny: "High UV index expected. Apply sunscreen, stay hydrated, and protect your eyes.",
            rainy: "Precipitation active. Carry an umbrella and check local roads for waterlogging.",
            windy: "Strong winds detected. Secure loose outdoor objects and wear a windbreaker.",
            snowy: "Freezing temperatures. Dress in warm layers and watch for icy patches.",
            stormy: "Severe weather active. Stay indoors, avoid windows, and unplug electronics.",
            cloudy: "Mild overcast conditions. Perfect weather for light outdoor activities."
        };
        advisoryText.innerText = advisories[type] || advisories.cloudy;
    }

    // --- Future Weather Prediction List ---
    function renderFutureForecast(dailyData) {
        if(!futureForecastList || !dailyData.time) return;
        futureForecastList.innerHTML = "";
        
        // Find tomorrow's index
        const todayStr = new Date().toISOString().split('T')[0];
        const startIdx = dailyData.time.findIndex(d => d > todayStr);
        if(startIdx === -1) return;

        // Grab next 4 days
        for(let i = startIdx; i < startIdx + 4; i++) {
            if(!dailyData.time[i]) break;
            
            const date = new Date(dailyData.time[i]);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const max = dailyData.temperature_2m_max[i];
            const min = dailyData.temperature_2m_min[i];
            
            // Simple WMO to Icon mapping
            let icon = 'bi-cloud';
            let color = 'text-secondary';
            const code = dailyData.weather_code[i];
            if(code <= 1) { icon = 'bi-sun-fill'; color = 'text-warning'; }
            else if(code <= 3) { icon = 'bi-cloud-sun-fill'; color = 'text-info'; }
            else if(code >= 51 && code <= 65) { icon = 'bi-cloud-rain-fill'; color = 'text-primary'; }
            else if(code >= 71 && code <= 77) { icon = 'bi-snow'; color = 'text-info'; }
            else if(code >= 95) { icon = 'bi-cloud-lightning-rain-fill'; color = 'text-dark'; }

            const row = document.createElement("div");
            row.className = "d-flex justify-content-between align-items-center forecast-row p-2 rounded-4";
            row.innerHTML = `
                <div class="fw-bold" style="width: 50px;">${dayName}</div>
                <div><i class="bi ${icon} ${color} fs-4"></i></div>
                <div class="fw-medium text-end" style="width: 70px;">
                    <span class="text-dark">${max}°</span> <span class="text-muted small">${min}°</span>
                </div>
            `;
            futureForecastList.appendChild(row);
        }
    }

    // --- Dynamic Image Mascot Generator ---
    function renderMascot(type, imgUrl) {
        if (!mascotContainer) return;
        let badgeText = "Active", badgeClass = "bg-primary text-white";

        if (type === "sunny") { badgeText = "☀️ Sunbathing"; badgeClass = "bg-warning text-dark border-warning"; } 
        else if (type === "rainy") { badgeText = "🌧️ Waterproof"; badgeClass = "bg-info text-dark border-info"; } 
        else if (type === "windy") { badgeText = "💨 Hold On!"; badgeClass = "bg-primary text-white"; } 
        else if (type === "snowy") { badgeText = "❄️ Freezing"; badgeClass = "bg-light text-dark border"; } 
        else if (type === "stormy") { badgeText = "⛈️ Storming"; badgeClass = "bg-dark text-white border-secondary"; } 
        else { badgeText = "☁️ Cloudy Vibe"; badgeClass = "bg-secondary text-white"; }

        mascotContainer.innerHTML = `<img src="${imgUrl}" class="mascot-img" alt="Weather Mascot">`;
        if (mascotBadge) {
            mascotBadge.className = `badge ${badgeClass} border`;
            mascotBadge.innerText = badgeText;
        }
    }

    // --- Theme & Background Logic (Default Light) ---
    let currentBgUrl = "";
    let savedTrendData = null; // Store for the modal chart

    function applyBackground(url) {
        if (!url) return;
        currentBgUrl = url;
        const isDark = document.body.classList.contains('dark-mode');
        // Light theme overlay is bright, dark theme overlay is dark
        const overlay = isDark 
            ? "linear-gradient(rgba(15, 23, 42, 0.85), rgba(15, 23, 42, 0.95))"
            : "linear-gradient(rgba(248, 250, 252, 0.8), rgba(255, 255, 255, 0.95))";
            
        document.body.style.backgroundImage = `${overlay}, url('${url}')`;
        document.body.style.backgroundSize = "cover";
        document.body.style.backgroundPosition = "center center";
        document.body.style.backgroundAttachment = "fixed";
    }

    const themeToggle = document.getElementById("themeToggle");
    if (themeToggle) {
        if (localStorage.getItem("theme") === "dark") {
            document.body.classList.add("dark-mode");
            themeToggle.checked = true;
        }
        themeToggle.addEventListener("change", (e) => {
            if (e.target.checked) {
                document.body.classList.add("dark-mode");
                localStorage.setItem("theme", "dark");
            } else {
                document.body.classList.remove("dark-mode");
                localStorage.setItem("theme", "light");
            }
            applyBackground(currentBgUrl); 
            if(savedTrendData) renderTrendChart(savedTrendData); // Redraw chart colors
        });
    }

    // --- Climate Trend Chart (Rendered in Modal) ---
    let trendChart = null;
    function renderTrendChart(dailyData) {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;
        if (trendChart) trendChart.destroy();
        if (!dailyData || !dailyData.time) return;

        const labels = dailyData.time.map(dateStr => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        const isDark = document.body.classList.contains('dark-mode');
        const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
        const textColor = isDark ? '#94a3b8' : '#64748b';

        trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Max Temp (°C)', data: dailyData.temperature_2m_max,
                    borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.2)',
                    borderWidth: 3, fill: true, tension: 0.4, pointRadius: 0
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: textColor }, grid: { display: false } },
                    y: { ticks: { color: textColor }, grid: { color: gridColor } }
                }
            }
        });
    }

    // Redraw chart when modal opens to fix canvas size bug
    const climateModal = document.getElementById('climateModal');
    if (climateModal) {
        climateModal.addEventListener('shown.bs.modal', () => {
            if(savedTrendData) renderTrendChart(savedTrendData);
        });
    }

    // --- Initial Telemetry Fetch ---
    function updateTelemetryAndBackground(lat, lon) {
        fetch('/get_local_bg', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lat: lat, lon: lon })
        })
        .then(res => res.json())
        .then(data => {
            if (data.bg_url) applyBackground(data.bg_url);
            
            if (data.location_name) {
                // Update Top Left Metric
                const locEl = document.getElementById("metric-location");
                if (locEl) locEl.innerText = data.location_name;
                
                // Update Warning Modal Button
                const warningBtn = document.getElementById("warningBtn");
                if (warningBtn) warningBtn.setAttribute("data-query", `Are there any severe weather alerts for ${data.location_name} today?`);

                // NEW: Update Quick Chip Button in empty chat state
                const quickLocBtn = document.getElementById("quickLocBtn");
                if (quickLocBtn) {
                    quickLocBtn.innerHTML = `<i class="bi bi-geo-alt-fill text-primary me-1"></i> Weather in ${data.location_name}`;
                    quickLocBtn.setAttribute("data-query", `What is the weather in ${data.location_name}?`);
                }
            }

            if (document.getElementById("metric-temp")) {
                document.getElementById("metric-temp").innerText = `${data.temperature}°C`;
                document.getElementById("metric-feels").innerText = `${data.apparent_temp}°C`;
                document.getElementById("metric-humidity").innerText = `${data.humidity}%`;
                document.getElementById("metric-condition").innerText = data.condition;
                const iconEl = document.getElementById("metric-icon");
                if (iconEl) iconEl.className = `bi ${data.icon} text-warning fs-1`;
            }

            savedTrendData = data.trend_data;
            renderMascot(data.weather_type, data.mascot_url);
            renderAdvisory(data.weather_type);
            renderFutureForecast(data.trend_data);
        })
        .catch(err => {
            console.error("Telemetry error:", err);
            renderMascot("cloudy", "/static/illustrations/cloudy.png");
        });
    }

    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            (pos) => updateTelemetryAndBackground(pos.coords.latitude, pos.coords.longitude),
            () => updateTelemetryAndBackground(null, null) 
        );
    } else {
        updateTelemetryAndBackground(null, null);
    }

    // --- Text & Voice Chat Execution ---
    function appendMessage(role, content) {
        if (!chatBox) return;
        const div = document.createElement("div");
        div.className = `d-flex mb-4 ${role === 'user' ? 'justify-content-end' : 'justify-content-start align-items-end'}`;
        
        const bubble = document.createElement("div");
        bubble.className = `msg-bubble ${role === 'user' ? 'user-bubble' : 'ai-bubble me-2'}`;
        bubble.innerHTML = `<div class="msg-content">${content}</div>`;
        div.appendChild(bubble);

        if (role === 'model') {
            const btn = document.createElement("button");
            btn.className = "btn btn-sm btn-light rounded-circle shadow-sm text-muted p-0 tts-btn flex-shrink-0 mb-1 btn-icon";
            btn.title = "Listen";
            btn.innerHTML = `<i class="bi bi-volume-up-fill"></i>`;
            div.appendChild(btn);
        }
        
        chatBox.appendChild(div);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    async function sendMessage(customPrompt = null) {
        const text = customPrompt || (userInput ? userInput.value.trim() : "");
        if (!text) return;

        appendMessage('user', text);
        if (!customPrompt && userInput) userInput.value = "";

        const loadingId = "loading-" + Date.now();
        const loadingDiv = document.createElement("div");
        loadingDiv.id = loadingId;
        loadingDiv.className = "d-flex justify-content-start mb-4";
        loadingDiv.innerHTML = `<div class="msg-bubble ai-bubble text-muted"><i class="bi bi-arrow-repeat spin-icon"></i> Processing...</div>`;
        const style = document.createElement('style'); style.innerHTML = `.spin-icon { display: inline-block; animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }`;
        document.head.appendChild(style);
        chatBox.appendChild(loadingDiv);
        chatBox.scrollTop = chatBox.scrollHeight;

        try {
            const response = await fetch('/send_message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            const data = await response.json();
            document.getElementById(loadingId).remove();

            if (data.error) appendMessage('model', `<span class="text-danger"><i class="bi bi-exclamation-triangle-fill"></i> Error: ${data.error}</span>`);
            else {
                let formatted = data.response.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                appendMessage('model', formatted);
            }
        } catch (err) {
            document.getElementById(loadingId).remove();
            appendMessage('model', `<span class="text-danger"><i class="bi bi-wifi-off"></i> Network error.</span>`);
        }
    }

    // Voice logic integration
    let mediaRecorder, audioChunks = [], isRecording = false;
    if (micBtn) micBtn.addEventListener("click", async () => {
        if (isRecording) {
            mediaRecorder.stop();
            micBtn.classList.remove("text-danger");
            micBtn.classList.add("text-muted");
            micBtn.innerHTML = '<i class="bi bi-mic-fill fs-5"></i>';
            isRecording = false;
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                mediaRecorder = new MediaRecorder(stream);
                audioChunks = [];
                mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
                mediaRecorder.onstop = sendVoiceCommand;
                mediaRecorder.start();
                isRecording = true;
                micBtn.classList.remove("text-muted");
                micBtn.classList.add("text-danger");
                micBtn.innerHTML = '<i class="bi bi-mic-fill fs-5 spin-icon"></i>'; 
            } catch (err) { alert("Please allow microphone access."); }
        }
    });

    async function sendVoiceCommand() {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const formData = new FormData(); formData.append("audio", audioBlob, "voice.webm");
        
        const loadingId = "loading-" + Date.now();
        const loadingDiv = document.createElement("div"); loadingDiv.id = loadingId;
        loadingDiv.className = "d-flex justify-content-start mb-4";
        loadingDiv.innerHTML = `<div class="msg-bubble ai-bubble text-muted"><i class="bi bi-arrow-repeat spin-icon"></i> Transcribing voice...</div>`;
        chatBox.appendChild(loadingDiv); chatBox.scrollTop = chatBox.scrollHeight;

        try {
            const response = await fetch('/voice_command', { method: 'POST', body: formData });
            const data = await response.json();
            document.getElementById(loadingId).remove();
            if (data.error) appendMessage('model', `<span class="text-danger">Error: ${data.error}</span>`);
            else {
                appendMessage('user', `<i class="bi bi-mic-fill text-muted me-1"></i> ` + data.user_text);
                let formatted = data.response.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                appendMessage('model', formatted);
            }
        } catch (err) { document.getElementById(loadingId).remove(); appendMessage('model', `<span class="text-danger">Network error.</span>`); }
    }

    if (sendBtn) sendBtn.addEventListener("click", () => sendMessage());
    if (userInput) userInput.addEventListener("keypress", (e) => { if (e.key === "Enter") sendMessage(); });
    
    // Quick buttons (like the one in Disaster Modal)
    document.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-query]");
        if(chip) { sendMessage(chip.getAttribute("data-query")); }
    });

    if (clearBtn) clearBtn.addEventListener("click", async () => { await fetch('/clear', { method: 'POST' }); location.reload(); });

    // TTS Logic
    if (chatBox) {
        chatBox.addEventListener("click", (e) => {
            const btn = e.target.closest('.tts-btn');
            if (!btn) return;
            window.speechSynthesis.cancel();
            const icon = btn.querySelector('i');
            if (icon.classList.contains('bi-stop-fill')) { resetAllTTSIcons(); return; }
            resetAllTTSIcons();
            icon.classList.replace('bi-volume-up-fill', 'bi-stop-fill');
            icon.classList.add('text-primary');
            const textContent = btn.closest('.d-flex').querySelector('.msg-content').innerText;
            let currentUtterance = new SpeechSynthesisUtterance(textContent);
            currentUtterance.lang = /[\u0900-\u097F]/.test(textContent) ? 'hi-IN' : 'en-IN';
            currentUtterance.rate = 0.95;
            currentUtterance.onend = () => resetAllTTSIcons();
            currentUtterance.onerror = () => resetAllTTSIcons();
            window.speechSynthesis.speak(currentUtterance);
        });
    }
    function resetAllTTSIcons() { document.querySelectorAll('.tts-btn i').forEach(icon => { icon.classList.replace('bi-stop-fill', 'bi-volume-up-fill'); icon.classList.remove('text-primary'); }); }
});