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
