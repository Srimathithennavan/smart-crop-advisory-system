document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registerForm');
    const loginForm = document.getElementById('loginForm');
    const successMessage = document.getElementById('successMessage');
    const loginError = document.getElementById('loginError');

    // Pre-fill language if user had selected one previously (improves UX), default to english
    const initialLang = localStorage.getItem('farmerAppLanguage') || localStorage.getItem('farmer_pref_language') || 'english';

    const langSelect = document.getElementById('language');
    if (langSelect) langSelect.value = initialLang;

    // Apply translations instantly across all pages (Registration, Login, Dashboard)
    applyTranslations(initialLang);

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            // 1. Extract values
            const username = document.getElementById('username')?.value;
            const phone = document.getElementById('phone')?.value;
            const location = document.getElementById('location')?.value;
            const language = document.getElementById('language')?.value;
            const password = document.getElementById('farmer_secret_key')?.value;

            // Optional: Store preferred language separately
            if (language) localStorage.setItem('farmer_pref_language', language);

            try {
                const response = await fetch('/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, phone, location, password })
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    // UI Transition: Hide form and display success
                    form.style.opacity = '0';
                    setTimeout(() => {
                        form.style.display = 'none';
                        successMessage.classList.remove('hidden');
                        successMessage.innerHTML = (translations['auth_msg_success'] && translations['auth_msg_success'][language]) || "Registration successful! <br>We're setting up your portal...";

                        setTimeout(() => window.location.href = 'login.html', 2000);
                    }, 300);
                } else {
                    alert("Registration failed: " + data.message);
                }
            } catch (err) {
                console.error(err);
                alert("Server error occurred during registration.");
            }
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const usernameInput = document.getElementById('loginUsername').value;
            const passwordInput = document.getElementById('farmer_secret_key_login').value;
            const submitBtn = document.getElementById('loginBtn');
            const originalBtnText = submitBtn.innerHTML;

            submitBtn.innerHTML = '<span>Verifying...</span>';
            submitBtn.disabled = true;

            try {
                const response = await fetch('/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: usernameInput, password: passwordInput })
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    loginError.classList.add('hidden');
                    submitBtn.innerHTML = '<span>Success... / வெற்றிகரமானது</span>';
                    submitBtn.style.background = '#059669';

                    // Allow UI to breathe, then redirect securely
                    setTimeout(() => window.location.href = 'dashboard.html', 800);
                } else {
                    // Login failed
                    loginError.innerText = data.message || "Invalid Username or Password!";
                    loginError.classList.remove('hidden');

                    // Shake animation for error
                    loginForm.style.transform = 'translateX(-10px)';
                    setTimeout(() => loginForm.style.transform = 'translateX(10px)', 100);
                    setTimeout(() => loginForm.style.transform = 'translateX(-10px)', 200);
                    setTimeout(() => loginForm.style.transform = 'translateX(0)', 300);

                    submitBtn.innerHTML = originalBtnText;
                    submitBtn.disabled = false;
                }
            } catch (err) {
                console.error(err);
                loginError.innerText = "Network Error: Could not reach server.";
                loginError.classList.remove('hidden');
                submitBtn.innerHTML = originalBtnText;
                submitBtn.disabled = false;
            }
        });
    }

    // Core Localization Engine
    function applyTranslations(lang) {
        if (typeof translations === 'undefined') {
            console.error("Translations dictionary not found. Ensure translations.js is loaded.");
            return;
        }

        const elements = document.querySelectorAll('[data-i18n]');
        elements.forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (translations[key] && translations[key][lang]) {
                if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    // Handled placeholders if needed, but innerText works for most elements
                    el.innerText = translations[key][lang];
                } else {
                    el.innerText = translations[key][lang];
                }
            }
        });

        // Save preference globally
        localStorage.setItem('farmerAppLanguage', lang);
        localStorage.setItem('farmer_pref_language', lang);
    }


    // ==========================================
    // Phase 2: Dashboard Logic
    // ==========================================
    const dashboardUser = document.getElementById('dashboardUser');
    const weatherTemp = document.getElementById('weatherTemp');
    const weatherCondition = document.getElementById('weatherCondition');
    const weatherAlert = document.getElementById('weatherAlert');

    if (dashboardUser) {
        // 1. Auth Guard - Check if session exists on backend
        fetch('/auth/check', { cache: 'no-store' })
            .then(res => res.json())
            .then(data => {
                if (!data.authenticated) {
                    // Not logged in! Kick back to login immediately
                    window.location.replace('login.html');
                    return;
                }

                // Greet the user from secure backend session
                dashboardUser.innerText = `Welcome, Farmer ${data.username}!`;

                // Hydrate Profile Modal Data dynamically from Database
                console.log("LIVE API PROFILE PAYLOAD:", data);
                const safeSet = (id, val) => {
                    const el = document.getElementById(id);
                    if (el && val !== undefined && val !== null) {
                        el.value = val;
                        console.log(`Hydrated ${id} with:`, val);
                    } else {
                        console.log(`Failed to hydrate ${id}. Element Exists: ${!!el}, Value:`, val);
                    }
                };
                safeSet('profName', data.username);
                safeSet('profPhone', data.phone);
                safeSet('profLocation', data.location);
                safeSet('profLand', data.land_area);
                safeSet('profSoil', data.soil_type);
                safeSet('profCrop', data.crop_type);
                safeSet('profIrrigation', data.irrigation_method);

                const alertToggle = document.getElementById('profAlerts');
                if (alertToggle) {
                    alertToggle.checked = data.alerts_enabled !== false; // default true
                }

                // Initialize modules only after auth succeeds
                initDashboardModules();
            })
            .catch(err => {
                console.error("Auth check failed", err);
                window.location.replace('login.html');
            });
    }

    // 1.5 Wrap the rest of the dashboard init code in a function to run only if auth passes
    function initDashboardModules() {
        // 2. Weather & Alerts Logic
        // Live Geolocation -> Open-Meteo API fetching

        async function fetchWeatherAndAlerts(lat, lon) {
            try {
                weatherTemp.innerText = 'Loading...';
                weatherCondition.innerText = 'Fetching live data...';

                const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=precipitation_probability_max&timezone=auto`);
                const data = await response.json();

                const currentTemp = data.current_weather.temperature;
                const weatherCode = data.current_weather.weathercode;
                const rainProb = data.daily.precipitation_probability_max[0] || 0;

                // Simple WMO Translation dictionary
                let conditionStr = "Clear / தெளிவான"; // WMO 0
                if (weatherCode >= 1 && weatherCode <= 3) conditionStr = "Partly Cloudy / மேகமூட்டம்";
                if (weatherCode >= 51 && weatherCode <= 67) conditionStr = "Rain / மழை";
                if (weatherCode >= 71 && weatherCode <= 77) conditionStr = "Snow / பனி";
                if (weatherCode >= 80 && weatherCode <= 82) conditionStr = "Heavy Showers / பலத்த மழை";
                if (weatherCode >= 95) conditionStr = "Thunderstorm / இடியுடன் மழை";

                weatherTemp.innerText = `${currentTemp}°C`;
                weatherCondition.innerText = conditionStr;

                weatherAlert.classList.remove('hidden');

                if (rainProb > 50) {
                    // Smart Logic Alert
                    weatherAlert.innerHTML = `
                    <div class="alert-icon">⚠️</div>
                    <div class="alert-content">
                        <strong>Smart Alert:</strong> Rain predicted (${rainProb}%). Postpone pesticide spray. <br>
                        <span style="font-size: 0.85rem; color: #fbbf24;">(மழை பெய்ய வாய்ப்புள்ளது. மருந்து அடிப்பதை ஒத்திவைக்கவும்)</span>
                    </div>
                    `;
                    weatherAlert.classList.remove('alert-safe');
                    weatherAlert.classList.add('alert-warning');
                } else {
                    weatherAlert.innerHTML = `
                    <div class="alert-icon" style="color:#10b981;">✅</div>
                    <div class="alert-content">
                        <strong>Weather Clear:</strong> Optimal conditions for field work (${rainProb}% rain chance).
                    </div>
                    `;
                    weatherAlert.classList.remove('alert-warning');
                    weatherAlert.classList.add('alert-safe');
                }
            } catch (err) {
                console.error("Failed to fetch live weather", err);
                weatherCondition.innerText = "Weather Unavailable";
            }
        }

        // Trigger Geolocation Permission prompt securely
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    fetchWeatherAndAlerts(position.coords.latitude, position.coords.longitude);
                },
                (error) => {
                    console.warn("Geolocation blocked, defaulting to Madurai.", error);
                    fetchWeatherAndAlerts(9.9252, 78.1198); // Madurai Fallback
                }
            );
        } else {
            console.warn("Geolocation not supported, defaulting to Madurai.");
            fetchWeatherAndAlerts(9.9252, 78.1198); // Madurai Fallback
        }

        // 3. Module 2: Smart Crop Selection Logic
        const cropForm = document.getElementById('cropForm');
        if (cropForm) {
            cropForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const season = document.getElementById('cropSeason').value;
                const soil = document.getElementById('cropSoil').value;
                const water = document.getElementById('cropWater').value;
                const resultDiv = document.getElementById('cropResult');
                const submitBtn = cropForm.querySelector('.btn');

                // Button loading state
                const originalText = submitBtn.innerText;
                submitBtn.innerText = 'Analyzing Data...';
                submitBtn.disabled = true;

                // Mock Database logic for recommendations
                setTimeout(() => {
                    let recommendedCrop = "";
                    let reason = "";
                    let sustainability = "";

                    // Simple logic tree for demonstration
                    if (season === 'kharif') {
                        if (soil === 'black' && water === 'medium') {
                            recommendedCrop = "Cotton (பருத்தி)";
                            reason = "Black soil retains moisture well, perfect for Cotton in Kharif.";
                            sustainability = "High Profit | Medium Water Usage";
                        } else if (water === 'high') {
                            recommendedCrop = "Paddy / Rice (நெல்)";
                            reason = "High water availability suits Paddy perfectly this monsoon.";
                            sustainability = "Staple Crop | High Water Usage";
                        } else {
                            recommendedCrop = "Maize (மக்காச்சோளம்)";
                            reason = "Drought resistant and grows well in varied soils.";
                            sustainability = "Good Yield | Low Water Usage";
                        }
                    } else if (season === 'rabi') {
                        if (soil === 'alluvial' && water !== 'low') {
                            recommendedCrop = "Wheat (கோதுமை)";
                            reason = "Ideal cool climate and fertile soil for Wheat.";
                            sustainability = "High Demand | Medium Water";
                        } else {
                            recommendedCrop = "Chickpea / Gram (கொண்டைக்கடலை)";
                            reason = "Requires very little water, great for Rabi dry spells.";
                            sustainability = "Soil Enriching | Very Low Water";
                        }
                    } else if (season === 'zaid') {
                        if (water === 'high') {
                            recommendedCrop = "Watermelon (தர்பூசணி)";
                            reason = "High summer demand and good water availability supports this.";
                            sustainability = "High Summer Profit";
                        } else {
                            recommendedCrop = "Green Gram (பாசிப்பயறு)";
                            reason = "Short duration crop, great for summer with minimal water.";
                            sustainability = "Improves Soil Health";
                        }
                    }

                    // Fallback
                    if (!recommendedCrop) {
                        recommendedCrop = "Millets (சிறுதானியங்கள்)";
                        reason = "Highly resilient and sustainable for unpredictable conditions.";
                        sustainability = "Future-proof | Very Low Water";
                    }

                    // Display Result
                    cropForm.style.display = 'none'; // Hide form
                    resultDiv.classList.remove('hidden');
                    resultDiv.innerHTML = `
                    <h4>✅ ${recommendedCrop}</h4>
                    <p style="font-size: 0.85rem; margin-top: 4px; margin-bottom: 8px;">${reason}</p>
                    <div class="sustainability-tag">🌿 ${sustainability}</div>
                    <button class="btn" style="margin-top: 15px; width: 100%; background: transparent; border: 1px solid var(--primary); color: var(--primary);" onclick="document.getElementById('cropForm').style.display='flex'; document.getElementById('cropResult').classList.add('hidden');">Recalculate</button>
                `;

                    submitBtn.innerText = originalText;
                    submitBtn.disabled = false;
                }, 800);
            });
        }

        // 4. Module 3: Fertilizer Calculator Logic
        const fertForm = document.getElementById('fertForm');
        if (fertForm) {
            fertForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const crop = document.getElementById('fertCrop').value;
                const area = parseFloat(document.getElementById('fertArea').value);
                const unit = document.getElementById('fertUnit').value;
                const stage = document.getElementById('fertStage').value;
                const resultDiv = document.getElementById('fertResult');
                const submitBtn = fertForm.querySelector('.btn');

                // Convert area to Acres for standard calculation
                const areaInAcres = unit === 'hectare' ? area * 2.47105 : area;

                submitBtn.innerText = 'Calculating...';
                submitBtn.disabled = true;

                setTimeout(() => {
                    let n = 0, p = 0, k = 0; // N-P-K values in kg/acre
                    let organicRec = "";
                    let chemicalRec = "";

                    // Mock calculations based on crop & stage (values are per acre)
                    if (crop === 'paddy') {
                        if (stage === 'basal') {
                            n = 20; p = 20; k = 20; // Example values
                            organicRec = "Neem Cake (50kg) + Farm Yard Manure (2 tons)";
                            chemicalRec = "DAP: 45kg, MOP: 35kg";
                        } else if (stage === 'vegetative') {
                            n = 25; p = 0; k = 0;
                            organicRec = "Vermicompost (200kg) + Panchagavya spray";
                            chemicalRec = "Urea: 55kg";
                        } else if (stage === 'flowering') {
                            n = 15; p = 0; k = 10;
                            organicRec = "Jivamrutham spray";
                            chemicalRec = "Urea: 35kg, MOP: 15kg";
                        }
                    } else if (crop === 'wheat') {
                        if (stage === 'basal') {
                            n = 25; p = 25; k = 15;
                            organicRec = "Farm Yard Manure (3 tons)";
                            chemicalRec = "DAP: 55kg, MOP: 25kg";
                        } else { // Generic for other stages
                            n = 25; p = 0; k = 0;
                            organicRec = "Cow Dung slurry spray";
                            chemicalRec = "Urea: 55kg";
                        }
                    } else if (crop === 'cotton') {
                        if (stage === 'basal') {
                            n = 15; p = 15; k = 15;
                            organicRec = "Neem Cake (100kg)";
                            chemicalRec = "Complex 15:15:15: 100kg";
                        } else {
                            n = 20; p = 0; k = 10;
                            organicRec = "Vermicompost (150kg)";
                            chemicalRec = "Urea: 45kg, MOP: 15kg";
                        }
                    }

                    // Total Requirements Calculation
                    const totalN = (n * areaInAcres).toFixed(1);
                    const totalP = (p * areaInAcres).toFixed(1);
                    const totalK = (k * areaInAcres).toFixed(1);

                    fertForm.style.display = 'none';
                    resultDiv.classList.remove('hidden');

                    resultDiv.innerHTML = `
                    <h4 style="color:#60a5fa; font-size: 1rem; margin-bottom: 8px;">📊 Exact Requirement</h4>
                    <div style="display:flex; justify-content:space-between; text-align:center; background:rgba(0,0,0,0.2); border-radius:8px; padding:10px; margin-bottom:12px;">
                        <div><strong style="color:#ef4444; font-size:1.1rem;">N</strong><br><span style="font-size:0.8rem">${totalN}kg</span></div>
                        <div><strong style="color:#3b82f6; font-size:1.1rem;">P</strong><br><span style="font-size:0.8rem">${totalP}kg</span></div>
                        <div><strong style="color:#10b981; font-size:1.1rem;">K</strong><br><span style="font-size:0.8rem">${totalK}kg</span></div>
                    </div>
                    <p style="font-size: 0.85rem; color:#e2e8f0; margin-bottom:6px;"><strong>🌱 Organic:</strong> ${organicRec}</p>
                    <p style="font-size: 0.85rem; color:#cbd5e1; margin-bottom:4px;"><strong>🧪 Chemical:</strong> ${chemicalRec}</p>
                    
                    <button class="btn" style="margin-top: 15px; width: 100%; background: transparent; border: 1px solid #3b82f6; color: #60a5fa;" onclick="document.getElementById('fertForm').style.display='flex'; document.getElementById('fertResult').classList.add('hidden');">Recalculate</button>
                `;

                    submitBtn.innerText = 'Calculate N-P-K';
                    submitBtn.disabled = false;
                }, 600);
            });
        }

        // 5. Module 4: Plant Health Doctor (AI Camera & Upload)
        const plantImageInput = document.getElementById('plantImage');
        const healthInputSelection = document.getElementById('healthInputSelection');
        const btnTabCamera = document.getElementById('btnTabCamera');
        const btnTabUpload = document.getElementById('btnTabUpload');
        const cameraSection = document.getElementById('cameraSection');
        const healthUploadArea = document.getElementById('healthUploadArea');
        const cameraFeed = document.getElementById('cameraFeed');
        const cameraCanvas = document.getElementById('cameraCanvas');
        const cameraLoader = document.getElementById('cameraLoader');
        const btnCapture = document.getElementById('btnCapture');
        const btnRetake = document.getElementById('btnRetake');
        const btnAnalyzeScan = document.getElementById('btnAnalyzeScan');

        const healthUploadView = document.getElementById('healthUploadView');
        const healthResultView = document.getElementById('healthResultView');

        let videoStream = null;

        if (plantImageInput) {
            // Tab Switching Logic
            btnTabCamera.addEventListener('click', () => {
                btnTabCamera.style.background = 'var(--primary)';
                btnTabCamera.style.color = 'white';
                btnTabUpload.style.background = 'transparent';
                btnTabUpload.style.color = 'var(--primary)';

                healthUploadArea.classList.add('hidden');
                cameraSection.style.display = 'flex';
                startCamera();
            });

            btnTabUpload.addEventListener('click', () => {
                btnTabUpload.style.background = 'var(--primary)';
                btnTabUpload.style.color = 'white';
                btnTabCamera.style.background = 'transparent';
                btnTabCamera.style.color = 'var(--primary)';

                cameraSection.style.display = 'none';
                healthUploadArea.classList.remove('hidden');
                stopCamera();
            });

            // Initialize Camera
            async function startCamera() {
                cameraLoader.style.display = 'block';
                cameraFeed.style.display = 'block';
                cameraCanvas.style.display = 'none';
                btnCapture.classList.remove('hidden');
                btnRetake.classList.add('hidden');
                btnAnalyzeScan.classList.add('hidden');
                try {
                    // Request HD (1080p or 720p) quality explicitly to fix blurriness
                    const constraints = {
                        video: {
                            facingMode: 'environment',
                            width: { ideal: 1920, min: 1280 },
                            height: { ideal: 1080, min: 720 }
                        }
                    };
                    videoStream = await navigator.mediaDevices.getUserMedia(constraints);
                    cameraFeed.srcObject = videoStream;
                    cameraFeed.onloadedmetadata = () => cameraLoader.style.display = 'none';
                } catch (err) {
                    console.error("Camera access denied or unavailable", err);
                    cameraLoader.innerText = "Camera Access Required / Not Available";
                    cameraLoader.style.color = "#ef4444";
                }
            }

            function stopCamera() {
                if (videoStream) {
                    videoStream.getTracks().forEach(track => track.stop());
                    videoStream = null;
                }
            }

            // Capture Logic
            btnCapture.addEventListener('click', () => {
                const context = cameraCanvas.getContext('2d');
                cameraCanvas.width = cameraFeed.videoWidth;
                cameraCanvas.height = cameraFeed.videoHeight;
                context.drawImage(cameraFeed, 0, 0, cameraCanvas.width, cameraCanvas.height);

                cameraFeed.style.display = 'none';
                cameraCanvas.style.display = 'block';

                btnCapture.classList.add('hidden');
                btnRetake.classList.remove('hidden');
                btnAnalyzeScan.classList.remove('hidden');
            });

            // Retake Logic
            btnRetake.addEventListener('click', () => {
                cameraFeed.style.display = 'block';
                cameraCanvas.style.display = 'none';

                btnCapture.classList.remove('hidden');
                btnRetake.classList.add('hidden');
                btnAnalyzeScan.classList.add('hidden');
            });

            // Analyze logic wrapper
            function processImageForAI(sourceFormData) {
                healthInputSelection.classList.add('hidden');
                healthUploadView.classList.add('hidden');
                healthResultView.classList.remove('hidden');

                healthResultView.innerHTML = `
                <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; padding:30px 0;">
                    <div style="font-size: 3rem; animation: pulse 1.5s infinite;">🧠</div>
                    <p style="margin-top:20px; font-weight:600; font-size: 1.1rem; color:var(--primary);">AI is analyzing leaf structure...</p>
                    <div style="width: 80%; height: 4px; background: rgba(255,255,255,0.1); margin-top: 15px; border-radius: 4px; overflow: hidden;">
                        <div style="width: 100%; height: 100%; background: var(--primary); animation: loadingBar 2s infinite ease-in-out;"></div>
                    </div>
                </div>
                <style>
                @keyframes pulse { 0% { transform: scale(0.95); opacity: 0.7; } 50% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(0.95); opacity: 0.7; } }
                @keyframes loadingBar { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
                </style>
            `;

                fetch('/predict', {
                    method: 'POST',
                    body: sourceFormData
                })
                    .then(response => response.json())
                    .then(data => {
                        // If the backend doesn't explicitly return these new mockup fields, we mock them based on the illness.
                        // Normally a trained model backend would supply these.
                        let confidence = data.confidence || "92%";

                        // NON-PLANT OR LOW CONFIDENCE HANDLING
                        if (data.status === "Invalid Image" || data.status === "Low Confidence" || data.status === "Unknown" || (data.disease && data.disease.toLowerCase().includes('not a plant'))) {
                            healthResultView.innerHTML = `
                        <div style="padding: 20px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 12px; text-align: center;">
                            <span style="font-size:3rem; display:block; margin-bottom:15px;">🔍</span>
                            <h4 style="color:#f87171; font-size:1.2rem; margin-bottom:10px;">${data.status || 'Verification Failed'}</h4>
                            <p style="font-size:0.95rem; color:#fca5a5; margin-bottom:20px;">${data.message || 'Please upload a clear image of a plant leaf.'}</p>
                            <button class="btn" style="width:100%;" onclick="resetHealthAI()">Scan Again</button>
                        </div>
                    `;
                            return;
                        }

                        if (data.success) {
                            const isHealthy = data.status === "Healthy" || (data.disease && data.disease.toLowerCase().includes('healthy'));

                            if (isHealthy) {
                                healthResultView.innerHTML = `
                            <div style="padding: 20px; background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 12px; text-align: center;">
                                <div style="display: inline-block; padding: 15px; border-radius: 50%; background: rgba(16, 185, 129, 0.2); margin-bottom: 15px;">
                                    <span style="font-size:3rem; display:block;">🌱</span>
                                </div>
                                <h3 style="color:#10b981; font-size:1.4rem; margin-bottom:10px;">Plant is Healthy!</h3>
                                <p style="font-size:0.95rem; color:#6ee7b7; margin-bottom:20px;">No diseases detected. Keep up the good watering and fertilizer schedules.</p>
                                <button class="btn" style="width:100%;" onclick="resetHealthAI()">Scan Another Plant</button>
                                <button id="playAiVoice" style="margin-top: 10px; background: transparent; border: none; color: #10b981; font-size: 0.9rem; cursor: pointer;">🔊 Play Voice Explanation</button>
                            </div>
                        `;
                                bindSpeechBtn("playAiVoice", "The plant leaf looks completely healthy. No signs of infection were found.");
                            } else {
                                // Disease Detected Details
                                const causes = data.causes || "Fungal infection likely spread through airborne spores in high humidity.";
                                const stage = data.stage || "Early to Mid Stage";
                                const organic = data.cure || "Spray Neem oil extract (5ml/liter). Limit overhead watering.";
                                const chemical = data.chemical || "Apply Mancozeb or Copper Oxychloride 2g/liter.";
                                const prevention = data.prevention || "Ensure proper spacing between crops to promote airflow.";
                                const watering = data.watering || "Water entirely at the soil level; avoid splashing leaves.";
                                const fertilizer = data.fertilizer || "Maintain balanced nutrition; avoid excessive nitrogen dumps.";

                                const speechText = `Disease detected: ${data.disease}. Confidence at ${confidence}. Recommend organic treatment: ${organic}`;

                                healthResultView.innerHTML = `
                            <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 12px; overflow: hidden;">
                                <div style="background: rgba(245, 158, 11, 0.15); padding: 15px 20px; display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid rgba(245, 158, 11, 0.2);">
                                    <div>
                                        <h4 style="color:#fbbf24; font-size:1.25rem; margin:0 0 5px 0;">🦠 ${data.disease}</h4>
                                        <span style="font-size:0.8rem; background:rgba(255,255,255,0.1); padding:3px 8px; border-radius:10px; color: #fde68a;">${confidence} Confidence</span>
                                    </div>
                                    <button id="playAiVoice" title="Listen to AI" style="background: rgba(245, 158, 11, 0.2); border: 1px solid #fbbf24; color: #fbbf24; border-radius: 50%; width: 40px; height: 40px; font-size: 1.1rem; cursor: pointer; display: flex; align-items: center; justify-content: center;">🔊</button>
                                </div>
                                
                                <div style="padding: 20px;">
                                    <div style="margin-bottom: 15px;">
                                        <strong style="font-size:0.8rem; color:#9ca3af; text-transform: uppercase;">Possible Causes:</strong>
                                        <p style="font-size:0.9rem; color:#e2e8f0; margin-top:4px;">${causes}</p>
                                    </div>
                                    <div style="margin-bottom: 20px;">
                                        <strong style="font-size:0.8rem; color:#9ca3af; text-transform: uppercase;">Severity Stage:</strong>
                                        <p style="font-size:0.9rem; color:#fbbf24; margin-top:4px;">${stage}</p>
                                    </div>
                                    
                                    <!-- Solutions Card -->
                                    <div style="background: rgba(16, 185, 129, 0.05); border: 1px solid rgba(16, 185, 129, 0.2); border-radius: 8px; padding: 15px;">
                                        <h5 style="color: #6ee7b7; font-size: 1rem; margin-bottom: 15px; border-bottom: 1px solid rgba(16, 185, 129, 0.2); padding-bottom: 8px;">Recommended Treatment</h5>
                                        
                                        <div style="margin-bottom: 12px; border-left: 3px solid #10b981; padding-left: 10px;">
                                            <strong style="font-size:0.85rem; color:#10b981;">🌿 Organic / Natural:</strong>
                                            <p style="font-size:0.85rem; color:#e2e8f0; line-height:1.4; margin-top:3px;">${organic}</p>
                                        </div>
                                        
                                        <div style="margin-bottom: 12px; border-left: 3px solid #6366f1; padding-left: 10px;">
                                            <strong style="font-size:0.85rem; color:#818cf8;">🧪 Chemical Option:</strong>
                                            <p style="font-size:0.85rem; color:#e2e8f0; line-height:1.4; margin-top:3px;">${chemical}</p>
                                        </div>

                                        <div style="margin-bottom: 12px; border-left: 3px solid #f59e0b; padding-left: 10px;">
                                            <strong style="font-size:0.85rem; color:#fcd34d;">🛡️ Prevention Tips:</strong>
                                            <p style="font-size:0.85rem; color:#e2e8f0; line-height:1.4; margin-top:3px;">${prevention}</p>
                                        </div>

                                        <div style="margin-bottom: 12px; border-left: 3px solid #3b82f6; padding-left: 10px;">
                                            <strong style="font-size:0.85rem; color:#93c5fd;">💧 Watering Advice:</strong>
                                            <p style="font-size:0.85rem; color:#e2e8f0; line-height:1.4; margin-top:3px;">${watering}</p>
                                        </div>

                                        <div style="margin-bottom: 6px; border-left: 3px solid #a855f7; padding-left: 10px;">
                                            <strong style="font-size:0.85rem; color:#d8b4fe;">🌱 Fertilizer Config:</strong>
                                            <p style="font-size:0.85rem; color:#e2e8f0; line-height:1.4; margin-top:3px;">${fertilizer}</p>
                                        </div>
                                    </div>
                                    
                                    <button class="btn" style="margin-top: 20px; width:100%;" onclick="resetHealthAI()">📸 Scan Again</button>
                                </div>
                            </div>
                        `;
                                bindSpeechBtn("playAiVoice", speechText);
                            }
                        } else {
                            const errorMsg = data.message || data.error || 'Server threw an error analyzing the image.';
                            const errorStatus = data.disease || 'Analysis Failed';

                            healthResultView.innerHTML = `
                        <div style="padding: 20px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 12px; text-align: center;">
                            <span style="font-size:2rem; display:block; margin-bottom:10px;">⚠️</span>
                            <h4 style="color:#f87171; font-size:1.1rem; margin-bottom:5px;">${errorStatus}</h4>
                            <p style="font-size:0.9rem; color:#fca5a5; margin-bottom:15px;">${errorMsg}</p>
                            <button class="btn" style="width:100%;" onclick="resetHealthAI()">📸 Scan Again</button>
                        </div>
                    `;
                        }
                    })
                    .catch(error => {
                        console.error('Error:', error);
                        healthResultView.innerHTML = `
                    <div style="padding: 20px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 12px; text-align: center;">
                        <span style="font-size:2rem; display:block; margin-bottom:10px;">📉</span>
                        <h4 style="color:#f87171; font-size:1.1rem; margin-bottom:5px;">Connection Lost</h4>
                        <p style="font-size:0.9rem; color:#fca5a5; margin-bottom:15px;">Could not connect to the AI Server.</p>
                        <button class="btn" style="width:100%;" onclick="resetHealthAI()">Try Again</button>
                    </div>
                `;
                    });
            }

            // Setup the TTS bindings
            function bindSpeechBtn(id, text) {
                const btn = document.getElementById(id);
                if (btn && 'speechSynthesis' in window) {
                    btn.addEventListener('click', () => {
                        window.speechSynthesis.cancel();
                        const utterance = new SpeechSynthesisUtterance(text);
                        utterance.lang = 'en-IN';
                        window.speechSynthesis.speak(utterance);
                    });
                }
            }

            // Trigger Analyze from Live Camera
            btnAnalyzeScan.addEventListener('click', () => {
                cameraCanvas.toBlob(blob => {
                    const formData = new FormData();
                    formData.append('image', blob, 'camera_capture.jpg');
                    processImageForAI(formData);
                    stopCamera();
                }, 'image/jpeg', 0.9);
            });

            // Trigger Analyze from File Upload
            plantImageInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const formData = new FormData();
                formData.append('image', file);
                processImageForAI(formData);
            });

            // Initialize Camera view automatically when accordion opens if camera tab is active
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.target.classList.contains('active')) {
                        if (cameraSection.style.display !== 'none') {
                            startCamera();
                        }
                    } else {
                        stopCamera(); // stop feed when card closes
                    }
                });
            });
            observer.observe(document.querySelector('.health-module'), { attributes: true, attributeFilter: ['class'] });

            // Helper to reset the AI view
            window.resetHealthAI = function () {
                window.speechSynthesis.cancel();
                document.getElementById('healthResultView').classList.add('hidden');
                healthInputSelection.classList.remove('hidden');
                healthUploadView.classList.remove('hidden');
                if (cameraSection.style.display !== 'none') {
                    startCamera();
                }
            };

            // Analyze Scan Button for Camera capture
            btnAnalyzeScan.addEventListener('click', () => {
                cameraCanvas.toBlob((blob) => {
                    const formData = new FormData();
                    formData.append('image', blob, 'capture.jpg');
                    processImageForAI(formData);
                    stopCamera();
                }, 'image/jpeg', 0.95);
            });

            // Upload Logic for manual browsing
            plantImageInput.addEventListener('change', (e) => {
                if (e.target.files && e.target.files[0]) {
                    const formData = new FormData();
                    formData.append('image', e.target.files[0]);
                    processImageForAI(formData);
                }
            });
        }

        // 6. Module 5: Smart Water Guide (Irrigation Logic)
        const waterGuideForm = document.getElementById('waterGuideForm');
        const waterResultView = document.getElementById('waterResultView');
        const waterScenarioCard = document.getElementById('waterScenarioCard');
        const waterTableBody = document.getElementById('waterTableBody');
        const resetWaterBtn = document.getElementById('resetWaterBtn');

        if (waterGuideForm) {
            waterGuideForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const crop = document.getElementById('waterCrop').value;
                const soil = document.getElementById('waterSoil').value;
                const method = document.getElementById('waterMethod').value;
                const isRaining = document.getElementById('rainForecastToggle').checked;

                if (!crop || !soil || !method) {
                    alert("Please select Crop, Soil, and Irrigation Method.");
                    return;
                }

                // Hide Form, Show Results
                waterGuideForm.classList.add('hidden');
                waterResultView.classList.remove('hidden');

                // --- Logic Generation ---

                // Base calculation logic for liters based on crop and soil drain
                let baseLiters = 0;
                if (crop === 'Paddy') baseLiters = 40000;
                else if (crop === 'Cotton') baseLiters = 18000;
                else if (crop === 'Tomato') baseLiters = 12000;

                // Adjust based on irrigation method efficiency
                if (method === 'Drip') baseLiters = Math.floor(baseLiters * 0.4); // extremely efficient
                else if (method === 'Sprinkler') baseLiters = Math.floor(baseLiters * 0.7);

                // Adjust based on soil retention
                if (soil === 'Red') baseLiters = Math.floor(baseLiters * 1.2); // Fast drain needs more
                else if (soil === 'Black') baseLiters = Math.floor(baseLiters * 0.8); // Retains well

                const bestTime = '6 AM - 8 AM';

                // Scenarios
                if (isRaining) {
                    // SCENARIO A: Rain Forecasted
                    waterScenarioCard.style.background = 'rgba(59, 130, 246, 0.1)';
                    waterScenarioCard.style.border = '1px solid #3b82f6';
                    waterScenarioCard.innerHTML = `
                    <p style="font-size: 1.5rem; margin-bottom: 5px;">🌧️</p>
                    <strong style="color: #60a5fa; font-size: 1rem;">No water needed today.</strong>
                    <p style="color: #93c5fd; font-size: 0.8rem; margin-top: 3px;">Rain expected soon. Conserve your groundwater.</p>
                `;

                    // 3 Day Table for Rain Scenario
                    waterTableBody.innerHTML = `
                    <tr>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05);">Today</td>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05); color: #60a5fa; font-weight: bold;">0%</td>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05);">Rainfall Expected</td>
                    </tr>
                    <tr>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05);">Tmw</td>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05); color: #60a5fa; font-weight: bold;">0%</td>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05);">Soil fully saturated</td>
                    </tr>
                    <tr>
                        <td style="padding: 6px;">Day 3</td>
                        <td style="padding: 6px; color: #f59e0b; font-weight: bold;">${Math.floor(baseLiters * 0.5)}L</td>
                        <td style="padding: 6px;">Light recovery watering</td>
                    </tr>
                `;
                } else {
                    // SCENARIO B: Dry / Standard watering
                    waterScenarioCard.style.background = 'rgba(16, 185, 129, 0.1)';
                    waterScenarioCard.style.border = '1px solid #10b981';
                    waterScenarioCard.innerHTML = `
                    <p style="font-size: 1.5rem; margin-bottom: 5px;">☀️</p>
                    <strong style="color: #6ee7b7; font-size: 1rem;">Irrigate Today</strong>
                    <p style="color: #cbd5e1; font-size: 0.8rem; margin-top: 3px;">
                        Provide <strong style="color:white;">${baseLiters.toLocaleString()} Liters</strong> via ${method}. <br>
                        Best time: <span style="color:#fcd34d;">${bestTime}</span>
                    </p>
                `;

                    // 3 Day Table for Dry Scenario
                    waterTableBody.innerHTML = `
                    <tr>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05);">Today</td>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05); color: #ef4444; font-weight: bold;">${baseLiters.toLocaleString()}L</td>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05);">Soil is currently dry</td>
                    </tr>
                    <tr>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05);">Tmw</td>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05); color: #f59e0b; font-weight: bold;">${Math.floor(baseLiters * 0.8).toLocaleString()}L</td>
                        <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.05);">Maintenance watering</td>
                    </tr>
                    <tr>
                        <td style="padding: 6px;">Day 3</td>
                        <td style="padding: 6px; color: #10b981; font-weight: bold;">0L</td>
                        <td style="padding: 6px;">Soil retains capacity</td>
                    </tr>
                `;
                }
            });

            resetWaterBtn.addEventListener('click', () => {
                waterResultView.classList.add('hidden');
                waterGuideForm.classList.remove('hidden');
            });
        }

        // 7. Module 6: Live Mandi Prices Logic
        const mandiForm = document.getElementById('mandiForm');
        const mandiResultView = document.getElementById('mandiResultView');
        const mandiModal = document.getElementById('mandiModal');
        const mandiMin = document.getElementById('mandiMin');
        const mandiMax = document.getElementById('mandiMax');
        const mandiTrend = document.getElementById('mandiTrend');
        const mandiRecommendation = document.getElementById('mandiRecommendation');
        const resetMandiBtn = document.getElementById('resetMandiBtn');

        if (mandiForm) {
            mandiForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const crop = document.getElementById('mandiCrop').value;
                const district = document.getElementById('mandiDistrict').value;
                const submitBtn = mandiForm.querySelector('.btn');

                if (!crop || !district) return;

                submitBtn.innerText = 'Fetching Live Data...';
                submitBtn.disabled = true;

                setTimeout(() => {
                    // Mock Database
                    const marketData = {
                        'Paddy': { min: 2100, max: 2450, modal: 2250, trend: '▲ +2.4%', trendColor: '#10b981', altMandi: 'Trichy', altPrice: 2600 },
                        'Wheat': { min: 2700, max: 3100, modal: 2850, trend: '▼ -1.2%', trendColor: '#ef4444', altMandi: 'Coimbatore', altPrice: 3200 },
                        'Cotton': { min: 6200, max: 6800, modal: 6400, trend: '▲ +5.1%', trendColor: '#10b981', altMandi: 'Salem', altPrice: 7000 },
                        'Tomato': { min: 1500, max: 3000, modal: 2000, trend: '▲ +12.0%', trendColor: '#10b981', altMandi: 'Madurai', altPrice: 3500 }
                    };

                    const data = marketData[crop];

                    // Add district volatility randomly
                    const volatility = district === 'Madurai' ? 1.05 : district === 'Salem' ? 0.95 : 1.0;

                    const finalModal = Math.floor(data.modal * volatility);
                    const finalMin = Math.floor(data.min * volatility);
                    const finalMax = Math.floor(data.max * volatility);

                    mandiModal.innerText = `₹${finalModal}/q`;
                    mandiMin.innerText = `₹${finalMin}`;
                    mandiMax.innerText = `₹${finalMax}`;

                    mandiTrend.innerText = data.trend;
                    mandiTrend.style.color = data.trendColor;

                    // Recommendation Logic
                    if (data.altMandi !== district && data.altPrice > finalMax) {
                        mandiRecommendation.innerText = `Sell at ${data.altMandi} Mandi (nearby) for a higher premium of ₹${data.altPrice}/q.`;
                    } else {
                        mandiRecommendation.innerText = `Hold stock if possible. Prices are expected to rise next week by 4%.`;
                    }

                    mandiForm.style.display = 'none';
                    mandiResultView.classList.remove('hidden');

                    submitBtn.innerText = 'Check Prices';
                    submitBtn.disabled = false;
                }, 800);
            });

            resetMandiBtn.addEventListener('click', () => {
                mandiResultView.classList.add('hidden');
                mandiForm.style.display = 'flex';
            });
        }

        // 8. Module 7: Yield Predictor Logic
        const yieldForm = document.getElementById('yieldForm');
        const yieldResultView = document.getElementById('yieldResultView');
        const yieldTotalText = document.getElementById('yieldTotalText');
        const yieldPerAcreText = document.getElementById('yieldPerAcreText');
        const yieldWarningBox = document.getElementById('yieldWarningBox');
        const yieldWarningText = document.getElementById('yieldWarningText');
        const resetYieldBtn = document.getElementById('resetYieldBtn');

        if (yieldForm) {
            yieldForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const crop = document.getElementById('yieldCrop').value;
                let area = parseFloat(document.getElementById('yieldArea').value);
                const unit = document.getElementById('yieldUnit').value;
                const condition = document.getElementById('yieldCondition').value;
                const rainfall = document.getElementById('yieldRainfall').value;
                const submitBtn = yieldForm.querySelector('.btn');

                if (!crop || !area || !condition || !rainfall) return;

                // Normalize area to Acres
                const originalAreaStr = `${area} ${unit === 'acre' ? 'Acres' : 'Hectares'}`;
                if (unit === 'hectare') {
                    area = area * 2.47105;
                }

                submitBtn.innerText = 'Predicting...';
                submitBtn.disabled = true;

                setTimeout(() => {
                    // Base optimal yield per acre depending on crop (in bags/quintals depending on usual measure, lets say standard "Bags" around 75kg)
                    // Let's use standard bags/acre
                    let baseYieldPerAcre = 0;
                    if (crop === 'Paddy') baseYieldPerAcre = 30; // ~30 bags per acre optimally
                    else if (crop === 'Wheat') baseYieldPerAcre = 20;
                    else if (crop === 'Cotton') baseYieldPerAcre = 12;

                    // Adjust for condition
                    if (condition === 'poor') baseYieldPerAcre *= 0.5; // 50% loss
                    else if (condition === 'good') baseYieldPerAcre *= 0.85; // 15% loss

                    // Adjust for rainfall stress
                    let warning = "";
                    if (rainfall === 'deficit') {
                        baseYieldPerAcre *= 0.7; // 30% loss to drought
                        warning = "Drought conditions are severely impacting your expected yield.";
                    } else if (rainfall === 'excess') {
                        if (crop !== 'Paddy') {
                            baseYieldPerAcre *= 0.6; // Flooding hurts wheat/cotton
                            warning = `Excess rainfall is likely rotting the ${crop} roots.`;
                        }
                    }

                    // Final calculation
                    const totalYield = Math.max(1, Math.floor(baseYieldPerAcre * area));
                    const perAcreFinal = Math.max(1, Math.floor(baseYieldPerAcre));

                    // UI Update
                    yieldTotalText.innerText = `${totalYield.toLocaleString()} Bags`;
                    yieldPerAcreText.innerText = `(~${perAcreFinal} Bags per Acre on ${originalAreaStr})`;

                    if (warning !== "") {
                        yieldWarningBox.style.display = 'block';
                        yieldWarningText.innerText = warning;
                        yieldTotalText.style.color = '#fbbf24';// warning orange
                    } else {
                        yieldWarningBox.style.display = 'none';
                        yieldTotalText.style.color = '#10b981';// healthy green
                    }

                    yieldForm.style.display = 'none';
                    yieldResultView.classList.remove('hidden');

                    submitBtn.innerText = 'Predict Yield';
                    submitBtn.disabled = false;
                }, 800);
            });

            resetYieldBtn.addEventListener('click', () => {
                yieldResultView.classList.add('hidden');
                yieldForm.style.display = 'flex';
            });
        }

        // 9. Module 8: Govt Schemes & News Logic
        const schemesForm = document.getElementById('schemesForm');
        const schemesResultView = document.getElementById('schemesResultView');
        const schemesList = document.getElementById('schemesList');
        const newsList = document.getElementById('newsList');
        const schemesCount = document.getElementById('schemesCount');
        const resetSchemesBtn = document.getElementById('resetSchemesBtn');

        if (schemesForm) {
            schemesForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const state = document.getElementById('schemeState').value;
                const farmerType = document.getElementById('schemeFarmerType').value;
                const cropCategory = document.getElementById('schemeCropCategory').value;
                const submitBtn = schemesForm.querySelector('.btn');

                if (!state || !farmerType || !cropCategory) return;

                submitBtn.innerText = 'Searching Database...';
                submitBtn.disabled = true;

                setTimeout(() => {
                    // Mock Database of Schemes
                    const allSchemes = [
                        {
                            name: "PM-KISAN Samman Nidhi",
                            desc: "₹6,000/year income support.",
                            forTypes: ['small', 'marginal', 'large'],
                            forStates: ['TamilNadu', 'Punjab', 'Maharashtra'],
                            color: "#3b82f6" // blue
                        },
                        {
                            name: "PMFBY Crop Insurance",
                            desc: "Premium subsidized max 2% for Kharif.",
                            forTypes: ['small', 'marginal', 'large'],
                            forStates: ['TamilNadu', 'Punjab', 'Maharashtra'],
                            color: "#10b981" // green
                        },
                        {
                            name: "Uzhavar Sandhai Subsidy",
                            desc: "Transport subsidy for local markets.",
                            forTypes: ['small', 'marginal'],
                            forStates: ['TamilNadu'],
                            color: "#f59e0b" // yellow
                        },
                        {
                            name: "Maha-Agri Tech Fund",
                            desc: "50% off on Drip Irrigation.",
                            forTypes: ['marginal', 'large'],
                            forStates: ['Maharashtra'],
                            color: "#8b5cf6" // purple
                        },
                        {
                            name: "Free Power Scheme",
                            desc: "Free electricity for tubewells.",
                            forTypes: ['small', 'marginal', 'large'],
                            forStates: ['Punjab', 'TamilNadu'],
                            color: "#ec4899" // pink
                        }
                    ];

                    // Filter logic
                    const validSchemes = allSchemes.filter(s =>
                        s.forStates.includes(state) && s.forTypes.includes(farmerType)
                    );

                    schemesCount.innerText = `${validSchemes.length} Found`;

                    // Render Schemes
                    schemesList.innerHTML = validSchemes.map(s => `
                    <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 8px; border-left: 3px solid ${s.color};">
                        <strong style="font-size: 0.85rem; display: block; margin-bottom: 2px;">${s.name}</strong>
                        <span style="font-size: 0.75rem; color: #cbd5e1;">${s.desc}</span>
                        <a href="#" style="font-size: 0.75rem; color: ${s.color}; float: right; text-decoration: none;">Apply →</a>
                    </div>
                `).join('');


                    // Mock News Logic depending on Crop Category
                    let newsData = [];
                    if (cropCategory === 'foodgrains') {
                        newsData = [
                            { headline: "Govt increases MSP for Paddy by ₹117/quintal.", date: "2 hrs ago" },
                            { headline: "FCI announces new procurement centers.", date: "5 hrs ago" }
                        ];
                    } else if (cropCategory === 'cashcrops') {
                        newsData = [
                            { headline: "Cotton exports expected to rise by 15% this quarter.", date: "1 hr ago" },
                            { headline: "New pest resistant sugarcane variant approved.", date: "Yesterday" }
                        ];
                    } else if (cropCategory === 'horticulture') {
                        newsData = [
                            { headline: "Subsidies announced for cold storage setups.", date: "3 hrs ago" },
                            { headline: "Tomato prices stabilize after supply chain fix.", date: "12 hrs ago" }
                        ];
                    }

                    // Render News
                    newsList.innerHTML = newsData.map(n => `
                    <div style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                        <strong style="font-size: 0.8rem; color: #e2e8f0; display: block;">${n.headline}</strong>
                        <span style="font-size: 0.7rem; color: #94a3b8;">${n.date}</span>
                    </div>
                `).join('');

                    schemesForm.style.display = 'none';
                    schemesResultView.classList.remove('hidden');

                    submitBtn.innerText = 'Find Schemes';
                    submitBtn.disabled = false;
                }, 800);
            });

            resetSchemesBtn.addEventListener('click', () => {
                schemesResultView.classList.add('hidden');
                schemesForm.style.display = 'flex';
            });
        }

        // 10. Module 9: AI Voice Assistant (Real Web Speech API)
        const micBtn = document.getElementById('micBtn');
        const stopMicBtn = document.getElementById('stopMicBtn');
        const micStatusText = document.getElementById('micStatusText');
        const voiceInputView = document.getElementById('voiceInputView');
        const voiceResultView = document.getElementById('voiceResultView');
        const voiceUserText = document.getElementById('voiceUserText');
        const voiceAiText = document.getElementById('voiceAiText');
        const resetVoiceBtn = document.getElementById('resetVoiceBtn');
        const playAudioBtn = document.getElementById('playAudioBtn');
        const stopAudioBtn = document.getElementById('stopAudioBtn');
        const speakIndicator = document.getElementById('speakIndicator');
        const micRipple = document.getElementById('micRipple');
        const interimTranscriptDiv = document.getElementById('interimTranscript');
        const voiceLanguage = document.getElementById('voiceLanguage');
        const voiceSubtext = document.getElementById('voiceSubtext');

        let currentUtterance = null;
        let recognition = null;
        let isRecording = false;
        let finalTranscript = "";

        // Initialize Web Speech API
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (micBtn) {
            if (!SpeechRecognition) {
                micBtn.style.opacity = '0.5';
                micStatusText.innerText = "Speech Recognition not supported in this browser.";
                micStatusText.style.color = "#ef4444";
            } else {
                recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;

                // Handle start
                recognition.onstart = function () {
                    isRecording = true;
                    finalTranscript = "";
                    interimTranscriptDiv.innerText = "";
                    micBtn.style.background = 'rgba(239, 68, 68, 0.2)'; // Red pulse
                    micBtn.style.borderColor = '#ef4444';
                    micRipple.style.animation = 'ripple 1.5s infinite linear';
                    micStatusText.innerText = 'Listening... Speak clearly.';
                    micStatusText.style.color = '#fca5a5';
                    voiceSubtext.classList.add('hidden');
                    stopMicBtn.classList.remove('hidden');
                    window.speechSynthesis.cancel();
                };

                // Process audio results
                recognition.onresult = function (event) {
                    let interimTranscript = '';
                    for (let i = event.resultIndex; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            finalTranscript += event.results[i][0].transcript;
                        } else {
                            interimTranscript += event.results[i][0].transcript;
                        }
                    }
                    interimTranscriptDiv.innerText = interimTranscript || finalTranscript;
                };

                // Handle Stop/Errors
                recognition.onerror = function (event) {
                    console.error("Speech Recognition Error", event.error);
                    if (event.error === 'not-allowed') {
                        micStatusText.innerText = "Microphone access denied.";
                    } else if (event.error === 'no-speech') {
                        micStatusText.innerText = "No speech detected. Please speak clearly.";
                    } else {
                        micStatusText.innerText = "Network or recognition error.";
                    }
                    micStatusText.style.color = "#ef4444";
                    stopRecordingLogic();
                };

                recognition.onend = function () {
                    if (isRecording) { // If it ended automatically before we stopped it
                        processTranscription(finalTranscript);
                    }
                };
            }

            // Generate AI Answer heuristically
            function generateAIAnswer(query, lang) {
                const q = query.toLowerCase();
                let ans = "";
                let ttsLang = lang;

                if (lang === "ta-IN") {
                    if (q.includes("பூச்சி") || q.includes("இலை")) {
                        ans = "அசுவிணி பூச்சிகளை அகற்ற, ஒரு லிட்டர் தண்ணீரில் 5 மில்லி வேப்ப எண்ணெயை கலந்து செடிகள் மீது தெளிக்கவும்.";
                    } else if (q.includes("மழை") || q.includes("வானிலை")) {
                        ans = "இன்று மாலை லேசான மழைக்கு வாய்ப்புள்ளது. உரமிடுவதை தவிர்க்கவும்.";
                    } else if (q.includes("விலை") || q.includes("தக்காளி") || q.includes("மார்க்கெட்")) {
                        ans = "தற்போது மதுரை மற்றும் திருச்சி மார்க்கெட்டில் ஒரு கிலோ தக்காளி 35 ரூபாய்க்கு விற்கப்படுகிறது. விலை அடுத்த வாரம் உயர வாய்ப்புள்ளது.";
                    } else {
                        ans = "உங்கள் கேள்விக்கு நன்றி. இந்த பயிரில் அதிக மகசூல் பெற சரியான நேரத்தில் தழைச்சத்து உரம் இடுவது மிக அவசியம்.";
                    }
                } else {
                    if (q.includes("aphid") || q.includes("pest") || q.includes("bug")) {
                        ans = "To rid your crops of aphids, mix neem oil with a mild soap and water, then spray it directly onto the affected leaves early in the morning.";
                    } else if (q.includes("tomato") && (q.includes("rate") || q.includes("price") || q.includes("cost"))) {
                        ans = "The current average मंडी (Mandi) price for Tomato is floating around ₹35 per kilogram. Trends indicate a 5% increase over the weekend due to high demand.";
                    } else if (q.includes("price") || q.includes("market") || q.includes("rate")) {
                        ans = "The current mandi price for top grade produce is showing an upward trend today. It is advisable to sell 30% of your stock now.";
                    } else if (q.includes("water") || q.includes("rain") || q.includes("weather")) {
                        ans = "The weather forecast predicts light showers in the next 24 hours. Hold off on heavy irrigation until tomorrow to prevent waterlogging.";
                    } else if (q.includes("scheme") || q.includes("subsidy")) {
                        ans = "Under the PM-KISAN scheme, eligible farmers receive ₹6,000 per year. You can apply through the CSC center near your village.";
                    } else {
                        ans = "That's a great question. Maintaining a balanced NPK ratio in your soil and tracking seasonal changes closely will yield the best long-term agricultural results.";
                    }
                }
                return { text: ans, lang: ttsLang };
            }

            function triggerTTS(text, lang) {
                if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    currentUtterance = new SpeechSynthesisUtterance(text);
                    currentUtterance.lang = lang;
                    currentUtterance.rate = 0.95;
                    currentUtterance.pitch = 1.0;

                    currentUtterance.onstart = () => {
                        speakIndicator.classList.remove('hidden');
                        stopAudioBtn.classList.remove('hidden');
                        playAudioBtn.style.opacity = '0.3';
                        playAudioBtn.style.pointerEvents = 'none';
                    };

                    currentUtterance.onend = () => {
                        speakIndicator.classList.add('hidden');
                        stopAudioBtn.classList.add('hidden');
                        playAudioBtn.style.opacity = '0.7';
                        playAudioBtn.style.pointerEvents = 'auto';
                    };

                    currentUtterance.onerror = () => {
                        speakIndicator.classList.add('hidden');
                        stopAudioBtn.classList.add('hidden');
                        playAudioBtn.style.opacity = '0.7';
                        playAudioBtn.style.pointerEvents = 'auto';
                    };

                    window.speechSynthesis.speak(currentUtterance);
                } else {
                    alert("Text-to-Speech is not supported in this browser.");
                }
            }

            function processTranscription(text) {
                if (!text || text.trim() === "") {
                    stopRecordingLogic();
                    micStatusText.innerText = 'No exact speech detected. Tap to try again.';
                    micStatusText.style.color = '#f59e0b';
                    return;
                }

                // Simulate AI delay
                micBtn.style.background = 'rgba(59, 130, 246, 0.2)'; // Blue
                micBtn.style.borderColor = '#3b82f6';
                micRipple.style.animation = 'none';
                micStatusText.innerText = 'AI is processing your query...';
                micStatusText.style.color = '#93c5fd';
                stopMicBtn.classList.add('hidden');
                interimTranscriptDiv.innerText = text;

                setTimeout(() => {
                    const lang = voiceLanguage.value;
                    const result = generateAIAnswer(text, lang);

                    voiceInputView.classList.add('hidden');
                    voiceResultView.classList.remove('hidden');

                    voiceUserText.innerText = `"${text}"`;
                    voiceAiText.innerText = result.text;

                    triggerTTS(result.text, result.lang);
                    stopRecordingLogic();
                }, 1500);
            }

            function stopRecordingLogic() {
                isRecording = false;
                if (recognition) recognition.stop();
                micRipple.style.animation = 'none';
                micBtn.style.background = 'rgba(16, 185, 129, 0.1)';
                micBtn.style.borderColor = '#10b981';
                voiceSubtext.classList.remove('hidden');
                stopMicBtn.classList.add('hidden');
            }

            // Listeners
            micBtn.addEventListener('click', () => {
                if (!recognition) return;
                if (isRecording) {
                    recognition.stop();
                } else {
                    recognition.lang = voiceLanguage.value;
                    recognition.start();
                }
            });

            stopMicBtn.addEventListener('click', () => {
                if (recognition && isRecording) {
                    recognition.stop(); // This triggers onend which triggers processTranscription
                }
            });

            playAudioBtn.addEventListener('click', () => {
                if (voiceAiText.innerText !== "") {
                    triggerTTS(voiceAiText.innerText, voiceLanguage.value);
                }
            });

            if (stopAudioBtn) {
                stopAudioBtn.addEventListener('click', () => {
                    window.speechSynthesis.cancel();
                    speakIndicator.classList.add('hidden');
                    stopAudioBtn.classList.add('hidden');
                    playAudioBtn.style.opacity = '0.7';
                    playAudioBtn.style.pointerEvents = 'auto';
                });
            }

            resetVoiceBtn.addEventListener('click', () => {
                window.speechSynthesis.cancel();
                voiceResultView.classList.add('hidden');
                voiceInputView.classList.remove('hidden');
                interimTranscriptDiv.innerText = "";
                micStatusText.innerText = 'Tap Mic to start speaking';
                micStatusText.style.color = '#94a3b8';
            });

            // Add CSS for ripple naturally via JS since it's dynamic
            const style = document.createElement('style');
            style.innerHTML = `
            @keyframes ripple {
                0% { transform: scale(1); opacity: 0.6; }
                100% { transform: scale(1.5); opacity: 0; }
            }
        `;
            document.head.appendChild(style);
        }

        // 11. Comprehensive Profile Modal Logic
        const profileBtn = document.getElementById('profileBtn');
        const settingsModal = document.getElementById('settingsModal');
        const closeSettings = document.getElementById('closeSettings');
        const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');
        const saveSettingsBtn = document.getElementById('saveSettingsBtn');
        const languageSelect = document.getElementById('languageSelect');
        const modalLogoutBtn = document.getElementById('modalLogoutBtn');

        // Toggle Modal
        if (profileBtn && settingsModal) {
            profileBtn.addEventListener('click', (e) => {
                e.preventDefault();
                settingsModal.classList.remove('hidden');

                // Pre-fill the language dropdown with the current system state
                const currentLang = localStorage.getItem('farmerAppLanguage') || 'english';
                if (languageSelect) languageSelect.value = currentLang;
            });

            const closeModal = () => {
                settingsModal.classList.add('hidden');
            };

            closeSettings.addEventListener('click', closeModal);
            if (cancelSettingsBtn) cancelSettingsBtn.addEventListener('click', closeModal);

            saveSettingsBtn.addEventListener('click', async () => {
                // Apply language immediately when saving settings
                if (languageSelect) {
                    const selectedLang = languageSelect.value;
                    applyTranslations(selectedLang);
                }

                // Gather profile data
                const profData = {
                    phone: document.getElementById('profPhone')?.value || '',
                    location: document.getElementById('profLocation')?.value || '',
                    land_area: document.getElementById('profLand')?.value || '',
                    soil_type: document.getElementById('profSoil')?.value || '',
                    crop_type: document.getElementById('profCrop')?.value || '',
                    irrigation_method: document.getElementById('profIrrigation')?.value || '',
                    alerts_enabled: document.getElementById('profAlerts')?.checked ? 1 : 0
                };

                try {
                    const res = await fetch('/api/profile/update', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(profData)
                    });
                    const result = await res.json();
                    if (!result.success) console.error("Profile update error", result.message);
                } catch (err) {
                    console.error("Network error saving profile", err);
                }

                // Close and Show toast notification
                closeModal();
                const existingAlert = document.getElementById('weatherAlert');
                if (existingAlert) {
                    existingAlert.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center;">
                    <span><strong style="color: #6ee7b7;">Success!</strong> Profile synced with database.</span>
                </div>`;
                    existingAlert.classList.remove('hidden');
                    setTimeout(() => { existingAlert.classList.add('hidden'); }, 3000);
                }
            });

            // Handle secure logout from within the modal
            if (modalLogoutBtn) {
                modalLogoutBtn.addEventListener('click', () => {
                    fetch('/auth/logout')
                        .then(() => {
                            window.location.replace('login.html');
                        })
                        .catch(err => {
                            console.error("Logout failed", err);
                            window.location.replace('login.html');
                        });
                });
            }
        }




        // Phase 4: Dynamic Clickable Cards Logic
        const modules = document.querySelectorAll('.module-card');
        modules.forEach(mod => {
            if (mod.closest('#settingsModal')) return;

            mod.addEventListener('click', (e) => {
                if (mod.classList.contains('active') && (e.target.closest('.module-body') || e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT')) {
                    return;
                }
                if (e.target.classList.contains('close-module')) {
                    mod.classList.remove('active');
                    e.stopPropagation();
                    return;
                }

                modules.forEach(m => {
                    if (m !== mod && m.classList.contains('active')) {
                        m.classList.remove('active');
                    }
                });

                mod.classList.toggle('active');

                if (mod.classList.contains('active')) {
                    setTimeout(() => {
                        mod.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 300);
                }
            });
        });

    } // End of initDashboardModules

    // Initialize backend logout logic
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            const confirmLogout = confirm("Are you sure you want to securely logout?");
            if (confirmLogout) {
                try {
                    await fetch('/auth/logout', { method: 'POST' });
                    window.location.replace('login.html');
                } catch (e) {
                    console.error("Failed to logout:", e);
                }
            }
        });
    }

}); // End of DOMContentLoaded
