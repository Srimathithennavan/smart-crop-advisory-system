document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registerForm');
    const loginForm = document.getElementById('loginForm');
    const successMessage = document.getElementById('successMessage');
    const loginError = document.getElementById('loginError');

    // Pre-fill language if user had selected one previously (improves UX)
    const savedLang = localStorage.getItem('farmer_pref_language');
    if (savedLang) {
        const langSelect = document.getElementById('language');
        if (langSelect) langSelect.value = savedLang;

        applyTranslations(savedLang); // Apply to login page if we are there
    }

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            // 1. Extract values
            const username = document.getElementById('username').value;
            const phone = document.getElementById('phone').value;
            const location = document.getElementById('location').value;
            const language = document.getElementById('language').value;
            const password = document.getElementById('password').value; // In a real app, hash and send to backend

            // 2. Store preference for app translation
            // "When a language is selected, the database stores this preference to translate the entire app experience"
            localStorage.setItem('farmer_pref_language', language);

            const userData = {
                username,
                phone,
                location,
                language,
                registeredAt: new Date().toISOString()
            };
            localStorage.setItem('farmer_user_profile', JSON.stringify(userData));

            console.log('User registered with language preference:', language);
            console.log('User Profile Data:', userData);

            // 3. UI Transition: Hide form and display success message based on language chosen
            form.style.opacity = '0';

            setTimeout(() => {
                form.style.display = 'none';
                successMessage.classList.remove('hidden');
                successMessage.innerHTML = getTranslatedSuccess(language);

                // Redirect to login page after success
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            }, 300);
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const usernameInput = document.getElementById('loginUsername').value;
            const passwordInput = document.getElementById('loginPassword').value;

            // Basic mock authentication check using localStorage data
            const savedProfile = localStorage.getItem('farmer_user_profile');

            if (savedProfile) {
                const profileStr = JSON.parse(savedProfile);
                // Currently registering doesn't save passwords in mock, so we just check username
                if (usernameInput === profileStr.username) {
                    console.log('Login successful for:', usernameInput);
                    // Hide error if it was shown
                    loginError.classList.add('hidden');

                    // Button effect
                    const submitBtn = document.getElementById('loginBtn');
                    submitBtn.innerHTML = '<span>Success... / வெற்றிகரமானது</span>';
                    submitBtn.style.background = '#059669';

                    // Redirect to Smart Crop Dashboard
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 800);
                    return;
                }
            }

            // If we get here, login failed
            loginError.classList.remove('hidden');
            // Shake animation for error
            loginForm.style.transform = 'translateX(-10px)';
            setTimeout(() => loginForm.style.transform = 'translateX(10px)', 100);
            setTimeout(() => loginForm.style.transform = 'translateX(-10px)', 200);
            setTimeout(() => loginForm.style.transform = 'translateX(0)', 300);
        });
    }

    /**
     * Applies basic localized text to login page elements if language is saved
     * based on user's exact dropdown selection.
     */
    function getTranslatedSuccess(lang) {
        const translations = {
            english: "Registration successful! <br>We're setting up your portal...",
            tamil: "பதிவு வெற்றிகரமானது! <br>உங்கள் தளம் தயாராகிறது...",
            thanglish: "Registration success! <br>Ungal portal load aaguthu...",
            hindi: "पंजीकरण सफल! <br>हम आपका पोर्टल तैयार कर रहे हैं...",
            punjabi: "ਰਜਿਸਟਰੇਸ਼ਨ ਸਫਲ! <br>ਤੁਹਾਡਾ ਪੋਰਟਲ ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ...",
            telugu: "నమోదు విజయవంతమైంది! <br>మీ పోర్టల్ సిద్ధమవుతోంది...",
            kannada: "ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿದೆ! <br>ನಿಮ್ಮ ಪೋರ್ಟಲ್ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...",
            malayalam: "രജിസ്ട്രേഷൻ വിജയകരം! <br>നിങ്ങളുടെ പോർട്ടൽ സജ്ജീകരിക്കുന്നു...",
            marathi: "नोंदणी यशस्वी! <br>तुमचे पोर्टल तयार होत आहे...",
            bengali: "নিবন্ধন সফল! <br>আপনার পোর্টাল সেট আপ করা হচ্ছে...",
            gujarati: "નોંધણી સફળ! <br>અમે તમારું પોર્ટલ સુયોજિત કરી રહ્યા છીએ..."
        };

        return translations[lang] || translations.english;
    }

    function applyTranslations(lang) {
        if (!document.getElementById('loginForm')) return; // Only run on login page

        const titleMap = { tamil: "உழவர் உள்நுழைவு", hindi: "किसान लॉगिन", telugu: "రైతు లాగిన్" };
        const userMap = { tamil: "பயனர் பெயர்", hindi: "उपयोगकर्ता नाम" };
        const passMap = { tamil: "கடவுச்சொல்", hindi: "पासवर्ड" };
        const btnMap = { tamil: "உள்நுழைவு", hindi: "लॉगिन करें" };

        if (titleMap[lang]) {
            document.getElementById('loginTitle').innerText = titleMap[lang];
            document.getElementById('labelUsername').innerText = `Username / ${userMap[lang] || userMap.tamil}`;
            document.getElementById('labelPassword').innerText = `Password / ${passMap[lang] || passMap.tamil}`;
            document.getElementById('loginBtn').innerHTML = `<span>Login / ${btnMap[lang] || btnMap.tamil}</span>`;
        }
    }

    // ==========================================
    // Phase 2: Dashboard Logic
    // ==========================================
    const dashboardUser = document.getElementById('dashboardUser');
    const weatherTemp = document.getElementById('weatherTemp');
    const weatherCondition = document.getElementById('weatherCondition');
    const weatherAlert = document.getElementById('weatherAlert');

    if (dashboardUser) {
        // 1. Greet the user
        const savedProfileStr = localStorage.getItem('farmer_user_profile');
        if (savedProfileStr) {
            const profile = JSON.parse(savedProfileStr);
            // Displaying welcome message with user's name
            dashboardUser.innerText = `Welcome, Farmer ${profile.username}!`;
        } else {
            dashboardUser.innerText = `Welcome, Farmer!`;
        }

        // 2. Weather & Alerts Logic
        // Simulating Real-time Weather Data & Smart Logic

        // Randomize whether it will rain or not for demo purposes
        const isRainPredicted = Math.random() > 0.5;

        // Simulate API Call delay
        setTimeout(() => {
            if (isRainPredicted) {
                weatherTemp.innerText = '28°C';
                weatherCondition.innerText = 'Cloudy / மேகமூட்டம்';

                // Smart Logic Alert
                weatherAlert.classList.remove('hidden');
                weatherAlert.innerHTML = `
                <div class="alert-icon">⚠️</div>
                <div class="alert-content">
                    <strong>Smart Alert:</strong> Rain predicted within 48 hours. Postpone pesticide spray. <br>
                    <span style="font-size: 0.85rem; color: #fbbf24;">(மழை பெய்ய வாய்ப்புள்ளது. மருந்து அடிப்பதை ஒத்திவைக்கவும்)</span>
                </div>
            `;
                weatherAlert.classList.add('alert-warning');
            } else {
                weatherTemp.innerText = '32°C';
                weatherCondition.innerText = 'Sunny / வெயில்';

                // Safe condition, no alert or just a tiny neutral note
                weatherAlert.classList.remove('hidden');
                weatherAlert.innerHTML = `
                <div class="alert-icon" style="color:#10b981;">✅</div>
                <div class="alert-content">
                    <strong>Weather Clear:</strong> Optimal conditions for field work.
                </div>
            `;
                weatherAlert.classList.add('alert-safe');
            }
        }, 1000);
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
            const submitBtn = cropForm.querySelector('.mini-btn');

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
                    <button class="mini-btn" style="margin-top: 15px; width: 100%; background: transparent; border: 1px solid var(--primary); color: var(--primary);" onclick="document.getElementById('cropForm').style.display='flex'; document.getElementById('cropResult').classList.add('hidden');">Recalculate</button>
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
            const submitBtn = fertForm.querySelector('.mini-btn');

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
                    
                    <button class="mini-btn" style="margin-top: 15px; width: 100%; background: transparent; border: 1px solid #3b82f6; color: #60a5fa;" onclick="document.getElementById('fertForm').style.display='flex'; document.getElementById('fertResult').classList.add('hidden');">Recalculate</button>
                `;

                submitBtn.innerText = 'Calculate N-P-K';
                submitBtn.disabled = false;
            }, 600);
        });
    }

    // 5. Module 4: Plant Health Doctor (AI Camera)
    const plantImageInput = document.getElementById('plantImage');
    const healthUploadView = document.getElementById('healthUploadView');
    const healthResultView = document.getElementById('healthResultView');

    if (plantImageInput) {
        // Add hover effect via JS for the pseudo-button
        const uploadArea = document.getElementById('healthUploadArea');
        if (uploadArea) {
            uploadArea.addEventListener('mouseover', () => uploadArea.style.background = 'rgba(16,185,129,0.15)');
            uploadArea.addEventListener('mouseout', () => uploadArea.style.background = 'rgba(16,185,129,0.05)');
        }

        // Allow clicking the camera icon in the header to trigger upload too
        const healthIcon = document.querySelector('.health-module .module-icon');
        if (healthIcon) {
            healthIcon.style.cursor = 'pointer';
            healthIcon.addEventListener('click', () => plantImageInput.click());
        }

        plantImageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // Transition to loading state
            healthUploadView.classList.add('hidden');
            healthResultView.classList.remove('hidden');
            healthResultView.innerHTML = `
                <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; padding:20px 0;">
                    <div style="font-size: 2rem; animation: pulse 1.5s infinite;">🔍</div>
                    <p style="margin-top:15px; font-weight:500; color:var(--primary);">AI is analyzing image...</p>
                    <p style="font-size:0.8rem; color:var(--text-muted); margin-top:5px;">Scanning for nature patterns...</p>
                </div>
                <style>@keyframes pulse { 0% { transform: scale(0.95); opacity: 0.7; } 50% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(0.95); opacity: 0.7; } }</style>
            `;

            // Send to real backend
            const formData = new FormData();
            formData.append('image', file);

            fetch('http://localhost:5000/predict', {
                method: 'POST',
                body: formData
            })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        const isHealthy = data.status === "Healthy";
                        const colorHex = isHealthy ? "#10b981" : "#f59e0b"; // Green or Orange

                        healthResultView.innerHTML = `
                        <div style="padding: 15px; background: rgba(15, 23, 42, 0.6); border: 1px solid ${colorHex}50; border-radius: 12px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom:10px;">
                                <h4 style="color:${colorHex}; font-size:1.1rem; margin:0;">${isHealthy ? '✅' : '🦠'} ${data.disease}</h4>
                                <span style="font-size:0.75rem; background:rgba(255,255,255,0.1); padding:3px 8px; border-radius:10px;">${data.confidence} Match</span>
                            </div>
                            
                            <p style="font-size:0.9rem; color:#fca5a5; margin-bottom:15px;">${data.message}</p>
                            
                            <div style="background: rgba(16, 185, 129, 0.1); border-left: 3px solid #10b981; padding: 10px; margin-top: 10px; border-radius: 0 8px 8px 0;">
                                <strong style="font-size:0.85rem; color:#6ee7b7; display:block; margin-bottom:4px;">🌿 Natural/Organic Solution:</strong>
                                <p style="font-size:0.85rem; color:#e2e8f0; line-height:1.4;">${data.cure}</p>
                            </div>
                            
                            <button class="mini-btn" style="margin-top: 15px; width:100%; background:transparent; border:1px solid var(--primary); color:var(--primary);" onclick="resetHealthAI()">Scan Another</button>
                        </div>
                    `;
                    } else {
                        healthResultView.innerHTML = `
                        <div style="padding: 15px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 12px; text-align: center;">
                            <span style="font-size:2rem; display:block; margin-bottom:10px;">🚫</span>
                            <h4 style="color:#f87171; font-size:1.1rem; margin-bottom:5px;">Error</h4>
                            <p style="font-size:0.9rem; color:#fca5a5; margin-bottom:15px;">${data.error || 'Failed to process image.'}</p>
                            <button class="mini-btn" style="width:100%; background:transparent; border:1px solid #ef4444; color:#fca5a5;" onclick="resetHealthAI()">Try Again</button>
                        </div>
                    `;
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    healthResultView.innerHTML = `
                    <div style="padding: 15px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 12px; text-align: center;">
                        <span style="font-size:2rem; display:block; margin-bottom:10px;">📉</span>
                        <h4 style="color:#f87171; font-size:1.1rem; margin-bottom:5px;">Server Error</h4>
                        <p style="font-size:0.9rem; color:#fca5a5; margin-bottom:15px;">Could not connect to the AI Backend Server.</p>
                        <button class="mini-btn" style="width:100%; background:transparent; border:1px solid #ef4444; color:#fca5a5;" onclick="resetHealthAI()">Try Again</button>
                    </div>
                `;
                });
        });

        // Helper to reset the AI view
        window.resetHealthAI = function () {
            document.getElementById('healthResultView').classList.add('hidden');
            document.getElementById('healthUploadView').classList.remove('hidden');
        };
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
            const submitBtn = mandiForm.querySelector('.mini-btn');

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
            const submitBtn = yieldForm.querySelector('.mini-btn');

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
            const submitBtn = schemesForm.querySelector('.mini-btn');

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

    // 10. Module 9: AI Voice Assistant
    const micBtn = document.getElementById('micBtn');
    const micStatusText = document.getElementById('micStatusText');
    const voiceInputView = document.getElementById('voiceInputView');
    const voiceResultView = document.getElementById('voiceResultView');
    const voiceUserText = document.getElementById('voiceUserText');
    const voiceAiText = document.getElementById('voiceAiText');
    const resetVoiceBtn = document.getElementById('resetVoiceBtn');
    const playAudioBtn = document.getElementById('playAudioBtn');

    let currentUtterance = null; // Store speech instance

    if (micBtn) {
        let isRecording = false;

        micBtn.addEventListener('click', () => {
            if (isRecording) return;
            isRecording = true;

            // Stop any playing audio
            window.speechSynthesis.cancel();

            // 1. Simulate "Listening" State
            micBtn.style.background = 'rgba(239, 68, 68, 0.2)'; // Red background
            micBtn.style.borderColor = '#ef4444';
            micBtn.style.transform = 'scale(1.1)';
            // Removing missing 'pulse' animation reference to prevent crash
            micStatusText.innerText = 'Listening... Speak now.';
            micStatusText.style.color = '#fca5a5';

            // 2. Simulate User Speech Duration
            setTimeout(() => {
                // Change to "Analyzing State"
                micBtn.style.animation = 'none';
                micBtn.style.background = 'rgba(59, 130, 246, 0.2)'; // Blue
                micBtn.style.borderColor = '#3b82f6';
                micStatusText.innerText = 'Processing speech to text...';
                micStatusText.style.color = '#93c5fd';

                // 3. Simulate AI Processing & Response
                setTimeout(() => {
                    // Reset Button UI implicitly by hiding it
                    voiceInputView.classList.add('hidden');
                    voiceResultView.classList.remove('hidden');

                    // Set Mock Data
                    const mockQuestion = "How do I get rid of aphids naturally?";
                    const mockResponse = "To get rid of aphids naturally, mix one part milk with nine parts water, and spray it on the affected leaves. Neem oil is also a highly effective organic solution.";

                    voiceUserText.innerText = `"${mockQuestion}"`;
                    voiceAiText.innerText = mockResponse;

                    // 4. Trigger Text-To-Speech (Browser Native API)
                    triggerTTS(mockResponse);

                    isRecording = false;
                }, 1500); // end of processing delay
            }, 3000); // end of listening delay
        });

        // Helper func to trigger TTS
        function triggerTTS(text) {
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel(); // Clear queue
                currentUtterance = new SpeechSynthesisUtterance(text);
                currentUtterance.lang = 'en-IN'; // Indian English accent if available
                currentUtterance.rate = 0.9; // Slightly slower
                currentUtterance.pitch = 1.1;
                window.speechSynthesis.speak(currentUtterance);
            }
        }

        // Play audio again button
        playAudioBtn.addEventListener('click', () => {
            if (voiceAiText.innerText !== "") {
                triggerTTS(voiceAiText.innerText);
            }
        });

        // Reset state
        resetVoiceBtn.addEventListener('click', () => {
            window.speechSynthesis.cancel(); // Stop talking if still talking
            voiceResultView.classList.add('hidden');
            voiceInputView.classList.remove('hidden');

            // Reset mic button CSS
            micBtn.style.background = 'rgba(16, 185, 129, 0.1)';
            micBtn.style.borderColor = '#10b981';
            micBtn.style.transform = 'scale(1)';
            micStatusText.innerText = 'Tap to ask a farming question';
            micStatusText.style.color = '#94a3b8';
        });
    }

    // 11. Phase 3: Global Settings & Localization
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsModal = document.getElementById('settingsModal');
    const closeSettings = document.getElementById('closeSettings');
    const saveSettingsBtn = document.getElementById('saveSettingsBtn');
    const languageSelect = document.getElementById('languageSelect');

    // Toggle Modal
    if (settingsBtn && settingsModal) {
        settingsBtn.addEventListener('click', () => {
            settingsModal.classList.remove('hidden');
        });

        closeSettings.addEventListener('click', () => {
            settingsModal.classList.add('hidden');
        });

        saveSettingsBtn.addEventListener('click', () => {
            // Apply language immediately when saving settings
            if (languageSelect) {
                const selectedLang = languageSelect.value;
                applyTranslations(selectedLang);
                localStorage.setItem('farmerAppLanguage', selectedLang);
                // Also update the register page preference to keep it synced
                localStorage.setItem('farmer_pref_language', selectedLang);
            }

            // Save logic
            settingsModal.classList.add('hidden');
            // Show toast notification
            const existingAlert = document.getElementById('weatherAlert');
            if (existingAlert) {
                existingAlert.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center;">
                    <span><strong style="color: #6ee7b7;">Success!</strong> Settings saved successfully.</span>
                </div>`;
                existingAlert.classList.remove('hidden');
                setTimeout(() => { existingAlert.classList.add('hidden'); }, 3000);
            }
        });
    }

    // Localization Engine
    function applyTranslations(lang) {
        // translations variable comes from translations.js which is loaded before script.js
        if (typeof translations === 'undefined') {
            console.error("Translations dictionary not found.");
            return;
        }

        const elements = document.querySelectorAll('[data-i18n]');
        elements.forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (translations[key] && translations[key][lang]) {
                el.innerText = translations[key][lang];
            }
        });

        // Save preference to localStorage
        localStorage.setItem('farmerAppLanguage', lang);
    }

    if (languageSelect) {
        // Listen for immediate changes
        languageSelect.addEventListener('change', (e) => {
            applyTranslations(e.target.value);
        });

        // Initialize from localStorage if exists on load
        const savedLang = localStorage.getItem('farmerAppLanguage');
        if (savedLang) {
            languageSelect.value = savedLang;
            applyTranslations(savedLang);
        }
    }

});
