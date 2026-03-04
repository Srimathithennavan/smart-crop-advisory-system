import os
import subprocess

file_path = 'farmer-auth/script.js'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the end of saveSettingsBtn event listener, which is around line 1358
# It looks like:
#                 setTimeout(() => { existingAlert.classList.add('hidden'); }, 3000);
#             }
#         });
#     }

start_idx = 0
for i, line in enumerate(lines):
    if "saveSettingsBtn.addEventListener" in line:
        start_idx = i
        break

end_idx = 0
for i in range(start_idx, len(lines)):
    if "Localization Engine" in lines[i]:
        end_idx = i
        break

# The structure we WANT from Localization Engine downwards:
fixed_tail = """
    // Localization Engine
    function applyTranslations(lang) {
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

        localStorage.setItem('farmerAppLanguage', lang);
    }

    if (languageSelect) {
        languageSelect.addEventListener('change', (e) => {
            applyTranslations(e.target.value);
        });

        const savedLang = localStorage.getItem('farmerAppLanguage');
        if (savedLang) {
            languageSelect.value = savedLang;
            applyTranslations(savedLang);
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
"""

new_lines = lines[:end_idx]
with open(file_path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
    f.write(fixed_tail)

print("File written. Testing syntax...")
result = subprocess.run(["node", "-c", file_path], capture_output=True, text=True)
print("STDOUT:", result.stdout)
print("STDERR:", result.stderr)
