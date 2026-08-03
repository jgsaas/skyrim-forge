const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const playtime = document.getElementById("playtime");
const playtimeLabel = document.getElementById("playtime-label");
const playtimeDetail = document.getElementById("playtime-detail");
const detectSteamBtn = document.getElementById("detect-steam");
const steamOut = document.getElementById("steam-out");
const installBtn = document.getElementById("install-mod");
const installDir = document.getElementById("install-dir");
const installOut = document.getElementById("install-out");

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginStatus.textContent = "Signing in…";
  loginStatus.className = "status";
  const fd = new FormData(loginForm);
  try {
    const data = await api("/api/login", {
      method: "POST",
      body: JSON.stringify({
        email: fd.get("email"),
        password: fd.get("password"),
      }),
    });
    loginStatus.textContent = data.offlineStub
      ? "Signed in with offline stub (gateway unreachable)."
      : "Signed in via gateway /accounts.";
    loginStatus.className = "status ok";
    playtime.hidden = false;
    playtimeLabel.textContent = data.playtime.label;
    playtimeDetail.textContent = `${data.account.email} · ${data.playtime.remainingTicks} ticks @ $${data.playtime.usdPerHour}/h`;
  } catch (err) {
    loginStatus.textContent = String(err.message || err);
    loginStatus.className = "status err";
    playtime.hidden = true;
  }
});

detectSteamBtn.addEventListener("click", async () => {
  steamOut.textContent = "Detecting…";
  try {
    const data = await api("/api/steam");
    steamOut.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    steamOut.textContent = String(err.message || err);
  }
});

installBtn.addEventListener("click", async () => {
  installOut.textContent = "Installing stub package…";
  try {
    const body = {};
    if (installDir.value.trim()) {
      body.destinationDir = installDir.value.trim();
    }
    const data = await api("/api/install", {
      method: "POST",
      body: JSON.stringify(body),
    });
    installOut.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    installOut.textContent = String(err.message || err);
  }
});

api("/api/mod/manifest")
  .then((data) => {
    if (data.defaultInstallRoot && !installDir.value) {
      installDir.placeholder = data.defaultInstallRoot;
    }
  })
  .catch(() => {
    /* ignore bootstrap errors */
  });
