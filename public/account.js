async function initAccountSettings() {
    const auth = window.AppAuth;
    const token = auth.getToken();
    const session = await auth.validateCurrentSession({
        expectedRole: "customer",
        afterLogin: "account.html"
    });
    if (!session) return;

    const form = document.getElementById("deleteAccountForm");
    const password = document.getElementById("currentPassword");
    const button = form.querySelector("button");
    const message = document.getElementById("msg");

    document.getElementById("accountEmail").textContent = session.user.email;
    document.getElementById("accountSettings").hidden = false;

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (button.disabled) return;
        if (auth.getToken() !== token) {
            window.location.reload();
            return;
        }

        message.textContent = "";
        button.disabled = true;
        let leavingPage = false;

        try {
            const response = await fetch(`${auth.API_BASE}/auth/account`, {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ password: password.value })
            });

            if (response.status === 401) {
                leavingPage = true;
                window.location.reload();
                return;
            }

            if (!response.ok) {
                const data = await response.json().catch(() => null);
                message.textContent = data?.message || "Could not delete your account. Please try again.";
                return;
            }

            if (auth.getToken() === token) {
                auth.clearStoredSession();
                localStorage.removeItem("storeCarts");
                localStorage.removeItem("afterLogin");
            }
            sessionStorage.setItem("freshMartAccountDeleted", "true");
            leavingPage = true;
            window.location.replace("login.html");
        } catch {
            message.textContent = "Could not delete your account. Please try again.";
        } finally {
            if (!leavingPage) button.disabled = false;
        }
    });
}

initAccountSettings();
