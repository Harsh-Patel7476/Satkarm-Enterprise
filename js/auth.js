/* =========================================================
   SATKARM ENTERPRISE - AUTH & SESSION UI CONTROLLER
   ========================================================= */

let authSuccessCallback = null;

document.addEventListener("DOMContentLoaded", () => {
  initAuthUI();
});

function initAuthUI() {
  injectAuthModalHTML();
  updateHeaderAuthNav();
  attachAuthEventListeners();
}

// Inject Login / Register Modal markup dynamically
function injectAuthModalHTML() {
  if (document.getElementById("authModal")) return;

  const modalHTML = `
  <div class="auth-modal-backdrop" id="authModal">
    <div class="auth-modal-card">
      <button class="auth-modal-close" id="closeAuthModalBtn">&times;</button>
      
      <!-- DYNAMIC BANNER NOTICE FOR QUOTE / ENQUIRY INTENT -->
      <div id="authModalNotice" class="auth-hint-box hidden" style="background:#fef2f2; border-left:4px solid #c81e1e; margin-bottom:16px;">
        <span id="authNoticeText" style="font-weight:700; color:#0c2340; font-size:13px;"></span>
      </div>

      <div class="auth-tabs">
        <button class="auth-tab-btn active" id="tabLoginBtn">Sign In</button>
        <button class="auth-tab-btn" id="tabRegisterBtn">Create Customer Account</button>
      </div>

      <!-- LOGIN FORM -->
      <form class="auth-form" id="loginForm">
        <h3 class="auth-form-title">Client &amp; Partner Portal</h3>
        <p class="auth-form-subtitle">Sign in to track consignments, manage bookings, and view verified dispatch records.</p>

        <div class="auth-field">
          <label>Email Address</label>
          <input type="email" id="loginEmail" required placeholder="your.name@example.com">
        </div>

        <div class="auth-field">
          <label>Password</label>
          <input type="password" id="loginPassword" required placeholder="Enter your password">
        </div>

        <div class="auth-error-msg" id="loginError"></div>

        <button type="submit" class="btn blue auth-submit-btn" id="loginSubmitBtn">
          Sign In to Portal ➔
        </button>

        <!-- Subtle staff / quick-fill helper -->
        <div style="margin-top: 14px; text-align: center; font-size: 11px; color: var(--muted);">
          <span style="cursor: pointer; text-decoration: underline;" id="quickStaffToggle">Staff / Test Access</span>
          <div id="quickStaffBox" style="display:none; margin-top:8px; padding:8px; background:#f8fafc; border-radius:6px; font-size:11px; text-align:left; border:1px dashed #cbd5e1;">
            <div><button type="button" class="btn outline" style="padding:4px 8px; font-size:10px; margin:2px;" id="quickAdminFill">Fill Admin (admin@satkarm.com)</button></div>
            <div><button type="button" class="btn outline" style="padding:4px 8px; font-size:10px; margin:2px;" id="quickCustFill">Fill Customer (customer@example.com)</button></div>
          </div>
        </div>
      </form>

      <!-- REGISTER FORM (ALWAYS REGISTERS AS CUSTOMER USER) -->
      <form class="auth-form hidden" id="registerForm">
        <h3 class="auth-form-title">Create Customer Account</h3>
        <p class="auth-form-subtitle">Register to book shipments, get instant quotes, and track orders.</p>

        <div class="auth-field">
          <label>Full Name *</label>
          <input type="text" id="regFullName" required placeholder="Your full name">
        </div>

        <div class="auth-field">
          <label>Phone Number *</label>
          <input type="tel" id="regPhone" required placeholder="10-digit mobile number">
        </div>

        <div class="auth-field">
          <label>Email Address *</label>
          <input type="email" id="regEmail" required placeholder="name@example.com">
        </div>

        <div class="auth-field">
          <label>Password *</label>
          <input type="password" id="regPassword" required placeholder="Min 6 characters">
        </div>

        <div class="auth-error-msg" id="regError"></div>

        <button type="submit" class="btn blue auth-submit-btn" id="regSubmitBtn">
          Create Account ➔
        </button>
      </form>

    </div>
  </div>
  `;

  document.body.insertAdjacentHTML("beforeend", modalHTML);
}

function updateHeaderAuthNav() {
  const user = API.getCurrentUser();
  const navContainer = document.querySelector(".nav-links");
  if (!navContainer) return;

  // Remove existing auth elements if present
  const existingNavAuth = document.getElementById("navAuthElement");
  if (existingNavAuth) existingNavAuth.remove();

  const authWrapper = document.createElement("div");
  authWrapper.id = "navAuthElement";
  authWrapper.className = "nav-auth-wrapper";

  if (user) {
    const isDashboardPage = window.location.pathname.includes("dashboard.html");
    const roleBadgeClass = user.role === 'admin' ? 'badge-admin' : 'badge-customer';
    const roleLabel = user.role === 'admin' ? '👑 Owner Admin' : '👤 Customer';

    authWrapper.innerHTML = `
      <div class="user-menu-trigger">
        <a href="${isDashboardPage ? '#' : 'dashboard.html'}" class="nav-dash-btn">
          <span class="user-role-tag ${roleBadgeClass}">${roleLabel}</span>
          <span class="user-name-text">${user.full_name.split(' ')[0]}</span>
          <span class="dash-icon">📊</span>
        </a>
        <button class="nav-logout-btn" id="navLogoutBtn" title="Logout">Logout</button>
      </div>
    `;
  } else {
    authWrapper.innerHTML = `
      <button class="nav-login-btn" id="navOpenAuthBtn" title="Client & Partner Portal">
        <span>🔐 Client Portal</span>
      </button>
    `;
  }

  navContainer.appendChild(authWrapper);
}

function attachAuthEventListeners() {
  const modal = document.getElementById("authModal");
  const closeBtn = document.getElementById("closeAuthModalBtn");
  const tabLogin = document.getElementById("tabLoginBtn");
  const tabRegister = document.getElementById("tabRegisterBtn");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");

  // Staff quick helper listeners
  const staffToggle = document.getElementById("quickStaffToggle");
  const staffBox = document.getElementById("quickStaffBox");
  if (staffToggle && staffBox) {
    staffToggle.addEventListener("click", () => {
      staffBox.style.display = staffBox.style.display === "none" ? "block" : "none";
    });
  }
  const adminFill = document.getElementById("quickAdminFill");
  if (adminFill) {
    adminFill.addEventListener("click", () => {
      const emailEl = document.getElementById("loginEmail");
      const passEl = document.getElementById("loginPassword");
      if (emailEl && passEl) {
        emailEl.value = "admin@satkarm.com";
        passEl.value = "admin123";
      }
    });
  }
  const custFill = document.getElementById("quickCustFill");
  if (custFill) {
    custFill.addEventListener("click", () => {
      const emailEl = document.getElementById("loginEmail");
      const passEl = document.getElementById("loginPassword");
      if (emailEl && passEl) {
        emailEl.value = "customer@example.com";
        passEl.value = "customer123";
      }
    });
  }

  // Open Modal Listener (delegated)
  document.addEventListener("click", (e) => {
    if (e.target.closest("#navOpenAuthBtn") || e.target.closest(".trigger-auth-modal")) {
      e.preventDefault();
      openAuthModal();
    }
    if (e.target.closest("#navLogoutBtn")) {
      e.preventDefault();
      API.logout().then(() => {
        updateHeaderAuthNav();
        if (window.location.pathname.includes("dashboard.html")) {
          window.location.href = "index.html";
        } else {
          window.location.reload();
        }
      });
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", () => closeAuthModal());
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeAuthModal();
    });
  }

  if (tabLogin && tabRegister) {
    tabLogin.addEventListener("click", () => {
      tabLogin.classList.add("active");
      tabRegister.classList.remove("active");
      loginForm.classList.remove("hidden");
      registerForm.classList.add("hidden");
    });

    tabRegister.addEventListener("click", () => {
      tabRegister.classList.add("active");
      tabLogin.classList.remove("active");
      registerForm.classList.remove("hidden");
      loginForm.classList.add("hidden");
    });
  }

  // Handle Login Form Submit
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value.trim();
      const errBox = document.getElementById("loginError");
      errBox.textContent = "";

      try {
        const res = await API.login(email, password);
        API.setSession(res.token, res.user);
        closeAuthModal();
        updateHeaderAuthNav();

        if (authSuccessCallback) {
          const cb = authSuccessCallback;
          authSuccessCallback = null;
          cb(res.user);
        } else {
          window.location.href = "dashboard.html";
        }
      } catch (err) {
        errBox.textContent = err.message || "Failed to sign in. Check email and password.";
      }
    });
  }

  // Handle Register Form Submit (PUBLIC REGISTRATION STRICTLY CREATES CUSTOMER USER)
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fullName = document.getElementById("regFullName").value.trim();
      const phone = document.getElementById("regPhone").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const password = document.getElementById("regPassword").value.trim();
      const errBox = document.getElementById("regError");
      errBox.textContent = "";

      try {
        const res = await API.register({
          full_name: fullName,
          phone: phone,
          email: email,
          password: password,
          role: 'customer' // STRICT CUSTOMER ROLE
        });
        API.setSession(res.token, res.user);
        closeAuthModal();
        updateHeaderAuthNav();

        if (authSuccessCallback) {
          const cb = authSuccessCallback;
          authSuccessCallback = null;
          cb(res.user);
        } else {
          window.location.href = "dashboard.html";
        }
      } catch (err) {
        errBox.textContent = err.message || "Failed to register account.";
      }
    });
  }
}

function openAuthModal(defaultTab = 'login', noticeMessage = '', onCompleteCallback = null) {
  const modal = document.getElementById("authModal");
  if (!modal) return;
  
  authSuccessCallback = onCompleteCallback;

  const noticeBox = document.getElementById("authModalNotice");
  const noticeText = document.getElementById("authNoticeText");

  if (noticeMessage) {
    noticeText.textContent = noticeMessage;
    noticeBox.classList.remove("hidden");
  } else {
    noticeBox.classList.add("hidden");
  }

  modal.classList.add("open");

  if (defaultTab === 'register') {
    document.getElementById("tabRegisterBtn")?.click();
  } else {
    document.getElementById("tabLoginBtn")?.click();
  }
}

function closeAuthModal() {
  const modal = document.getElementById("authModal");
  if (modal) modal.classList.remove("open");
  authSuccessCallback = null;
  if (window.location.pathname.includes("dashboard.html") && !API.getCurrentUser()) {
    window.location.href = "index.html";
  }
}

window.openAuthModal = openAuthModal;
window.closeAuthModal = closeAuthModal;
