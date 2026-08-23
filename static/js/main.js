document.addEventListener("DOMContentLoaded", () => {
    const chatBox = document.getElementById("chat-box");
    const userInput = document.getElementById("userInput");
    const sendBtn = document.getElementById("sendBtn");
    const micBtn = document.getElementById("micBtn");
    const clearBtn = document.getElementById("clearBtn");
    const quickChips = document.querySelectorAll(".quick-chip-btn");
    
    const mascotContainer = document.getElementById("mascot-container");
    const mascotBadge = document.getElementById("mascot-status-badge");
    const mascotCaption = document.getElementById("mascot-caption");

    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

    // --- Voice Recording Logic ---
    let mediaRecorder;
    let audioChunks = [];
    let isRecording = false;

    if (micBtn) {
        micBtn.addEventListener("click", toggleRecording);
    }

    async function toggleRecording() {
        if (isRecording) {
            // Stop recording
            mediaRecorder.stop();
            micBtn.classList.remove("btn-danger");
            micBtn.classList.add("btn-outline-light");
            micBtn.innerHTML = '<i class="bi bi-mic-fill"></i>';
            isRecording = false;
        } else {
            // Start recording
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                mediaRecorder = new MediaRecorder(stream);
                audioChunks = [];

                mediaRecorder.ondataavailable = e => {
                    if (e.data.size > 0) audioChunks.push(e.data);
                };

                mediaRecorder.onstop = sendVoiceCommand;
                mediaRecorder.start();
                
                isRecording = true;
                micBtn.classList.remove("btn-outline-light");
                micBtn.classList.add("btn-danger");
                micBtn.innerHTML = '<i class="bi bi-mic-fill spin-icon"></i>'; // Spin animation indicates listening
            } catch (err) {
                console.error("Microphone access denied:", err);
                alert("Please allow microphone access to use voice commands.");
            }
        }
    }

    async function sendVoiceCommand() {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append("audio", audioBlob, "voice.webm");

        const loadingId = "loading-" + Date.now();
        appendLoading(loadingId, "Processing voice command...");

        try {
            const response = await fetch('/voice_command', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            
            document.getElementById(loadingId).remove();

            if (data.error) {
                appendMessage('model', `<span class="text-danger"><i class="bi bi-exclamation-triangle-fill"></i> Error: ${data.error}</span>`);
            } else {
                // Display Transcribed User Text
                appendMessage('user', `<i class="bi bi-mic-fill text-white-50 me-1"></i> ` + data.user_text);
                
                // Display and Play AI Response
                let formatted = data.response.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                appendMessage('model', formatted);

                if (data.audio_url) {
                    // Force the browser to bypass cache by adding a timestamp
                    const audio = new Audio(data.audio_url + "?cb=" + new Date().getTime());
                    audio.play();
                }
            }
        } catch (err) {
            document.getElementById(loadingId).remove();
            appendMessage('model', `<span class="text-danger"><i class="bi bi-wifi-off"></i> Network error processing voice.</span>`);
        }
    }

    // --- Helper Functions ---
    function appendLoading(id, text) {
        if (!chatBox) return;
        const loadingDiv = document.createElement("div");
        loadingDiv.id = id;
        loadingDiv.className = "d-flex justify-content-start mb-3";
        loadingDiv.innerHTML = `<div class="msg-bubble ai-bubble text-white-50"><i class="bi bi-arrow-repeat spin-icon"></i> ${text}</div>`;
        
        const style = document.createElement('style');
        style.innerHTML = `.spin-icon { display: inline-block; animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }`;
        document.head.appendChild(style);
        
        chatBox.appendChild(loadingDiv);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    function appendMessage(role, content) {
        if (!chatBox) return;
        const div = document.createElement("div");
        div.className = `d-flex mb-3 ${role === 'user' ? 'justify-content-end' : 'justify-content-start'}`;
        
        const bubble = document.createElement("div");
        bubble.className = `msg-bubble ${role === 'user' ? 'user-bubble' : 'ai-bubble'}`;
        bubble.innerHTML = content;
        
        div.appendChild(bubble);
        chatBox.appendChild(div);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    // --- Dynamic Image Mascot Generator ---
    function renderMascot(type, imgUrl) {
        if (!mascotContainer) return;
        let badgeText = "Chilling";
        let badgeClass = "bg-primary";
        let caption = "Mascot is operational";

        if (type === "sunny") {
            badgeText = "☀️ Sunbathing";
            badgeClass = "bg-warning text-dark";
            caption = "Soaking up clean solar rays!";
        } else if (type === "rainy") {
            badgeText = "🌧️ Waterproof";
            badgeClass = "bg-info text-dark";
            caption = "Holding steady in the rain.";
        } else if (type === "windy") {
            badgeText = "💨 Hold On!";
            badgeClass = "bg-primary text-light";
            caption = "High wind speeds detected!";
        } else if (type === "snowy") {
            badgeText = "❄️ Freezing";
            badgeClass = "bg-light text-dark";
            caption = "Snowfall active. Stay warm!";
        } else if (type === "stormy") {
            badgeText = "⛈️ Storming";
            badgeClass = "bg-dark text-white border border-secondary";
            caption = "Thunder and lightning active! Seek shelter.";
        } else {
            badgeText = "☁️ Cloudy Vibe";
            badgeClass = "bg-secondary";
            caption = "Monitoring barometric pressure drops.";
        }

        mascotContainer.innerHTML = `<img src="${imgUrl}" class="mascot-img rounded-4" alt="Weather Mascot">`;
        if (mascotBadge) {
            mascotBadge.className = `badge ${badgeClass}`;
            mascotBadge.innerText = badgeText;
        }
        if (mascotCaption) {
            mascotCaption.innerText = caption;
        }
    }

    // --- Theme & Background Logic ---
    let currentBgUrl = "";

    function applyBackground(url) {
        if (!url) return;
        currentBgUrl = url;
        const isLightMode = document.body.classList.contains('light-mode');
        const overlay = isLightMode 
            ? "linear-gradient(rgba(248, 250, 252, 0.75), rgba(248, 250, 252, 0.92))"
            : "linear-gradient(rgba(11, 17, 32, 0.82), rgba(11, 17, 32, 0.94))";
            
        document.body.style.backgroundImage = `${overlay}, url('${url}')`;
        document.body.style.backgroundSize = "cover";
        document.body.style.backgroundPosition = "center center";
        document.body.style.backgroundAttachment = "fixed";
    }

    const themeToggle = document.getElementById("themeToggle");
    const themeLabel = document.getElementById("themeLabel");

    if (themeToggle) {
        if (localStorage.getItem("theme") === "light") {
            document.body.classList.add("light-mode");
            themeToggle.checked = true;
            themeLabel.innerText = "Light";
        }
        themeToggle.addEventListener("change", (e) => {
            if (e.target.checked) {
                document.body.classList.add("light-mode");
                localStorage.setItem("theme", "light");
                themeLabel.innerText = "Light";
            } else {
                document.body.classList.remove("light-mode");
                localStorage.setItem("theme", "dark");
                themeLabel.innerText = "Dark";
            }
            applyBackground(currentBgUrl); 
        });
    }

    // --- Climate Trend Chart Generator ---
    let trendChart = null;

    function renderTrendChart(dailyData) {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;
        if (trendChart) trendChart.destroy();
        if (!dailyData || !dailyData.time) return;

        const labels = dailyData.time.map(dateStr => {
            const d = new Date(dateStr);
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        
        const temps = dailyData.temperature_2m_max;
        const isLightMode = document.body.classList.contains('light-mode');
        const gridColor = isLightMode ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.1)';
        const textColor = isLightMode ? '#64748b' : 'rgba(255,255,255,0.6)';

        trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Max Temp (°C)',
                    data: temps,
                    borderColor: '#38bdf8',
                    backgroundColor: 'rgba(56, 189, 248, 0.25)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    pointBackgroundColor: '#0ea5e9'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        titleFont: { size: 13 },
                        bodyFont: { size: 14, weight: 'bold' },
                        displayColors: false
                    }
                },
                scales: {
                    x: { ticks: { color: textColor, font: { size: 10 } }, grid: { display: false } },
                    y: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } }
                }
            }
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
                const locEl = document.getElementById("metric-location");
                if (locEl) locEl.innerText = data.location_name;

                const warningBtn = document.getElementById("warningBtn");
                if (warningBtn) {
                    warningBtn.setAttribute("data-query", `Are there any severe weather alerts for ${data.location_name} today?`);
                }
            }

            if (document.getElementById("metric-temp")) {
                document.getElementById("metric-temp").innerText = `${data.temperature}°C`;
                document.getElementById("metric-feels").innerText = `${data.apparent_temp}°C`;
                document.getElementById("metric-humidity").innerText = `${data.humidity}%`;
                if(document.getElementById("metric-wind")) document.getElementById("metric-wind").innerText = `${data.wind_speed} km/h`;
                document.getElementById("metric-condition").innerText = data.condition;
                
                const iconEl = document.getElementById("metric-icon");
                if (iconEl) iconEl.className = `bi ${data.icon} text-warning fs-1`;
            }

            renderMascot(data.weather_type, data.mascot_url);
            renderTrendChart(data.trend_data);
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

    // --- Text Chat Execution ---
    async function sendMessage(customPrompt = null) {
        const text = customPrompt || (userInput ? userInput.value.trim() : "");
        if (!text) return;

        appendMessage('user', text);
        if (!customPrompt && userInput) userInput.value = "";

        const loadingId = "loading-" + Date.now();
        appendLoading(loadingId, "Querying NWP models & AI...");

        try {
            const response = await fetch('/send_message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            const data = await response.json();
            
            const loader = document.getElementById(loadingId);
            if(loader) loader.remove();

            if (data.error) {
                appendMessage('model', `<span class="text-danger"><i class="bi bi-exclamation-triangle-fill"></i> Error: ${data.error}</span>`);
            } else {
                let formatted = data.response.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                appendMessage('model', formatted);
            }
        } catch (err) {
            const loader = document.getElementById(loadingId);
            if(loader) loader.remove();
            appendMessage('model', `<span class="text-danger"><i class="bi bi-wifi-off"></i> Network error occurred.</span>`);
        }
    }

    if (sendBtn) sendBtn.addEventListener("click", () => sendMessage());
    
    if (userInput) {
        userInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") sendMessage();
        });
    }

    if (quickChips) {
        quickChips.forEach(chip => {
            chip.addEventListener("click", () => {
                const query = chip.getAttribute("data-query");
                sendMessage(query);
            });
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener("click", async () => {
            await fetch('/clear', { method: 'POST' });
            location.reload();
        });
    }
});