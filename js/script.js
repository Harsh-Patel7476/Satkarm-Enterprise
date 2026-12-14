/* =========================================================
   SATKARM ENTERPRISE — OFFICIAL PRODUCTION ENGINE
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const config = window.SITE_CONFIG || {};

  // 1. HELPER: Normalize WhatsApp phone number
  function getFormattedWhatsappNumber(raw) {
    let num = (raw || "").replace(/\D/g, "");
    if (num.length === 10) {
      num = "91" + num;
    }
    return num || "919427272555";
  }

  // 2. BIND DATA-EDIT ATTRIBUTES FROM CONFIG
  document.querySelectorAll("[data-edit]").forEach(element => {
    const key = element.dataset.edit;
    if (config[key]) {
      element.textContent = config[key];
    }
  });

  // Phone links
  const phone = (config.phone || "").replace(/\D/g, "");
  document.querySelectorAll('a[href^="tel:"]').forEach(link => {
    if (phone) link.href = "tel:" + phone;
  });

  // Email links
  document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
    if (config.email) link.href = "mailto:" + config.email;
  });

  // WhatsApp links
  const waFormatted = getFormattedWhatsappNumber(config.whatsapp || config.phone);
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(link => {
    if (waFormatted) link.href = "https://wa.me/" + waFormatted;
  });

  // Google Maps links
  if (config.mapsUrl) {
    document.querySelectorAll('a[data-maps]').forEach(link => {
      link.href = config.mapsUrl;
    });
  }

  // 3. FIXED TOP BAR OFFSET & MOBILE NAVIGATION DRAWER
  const fixedTopBar = document.querySelector(".site-top-fixed");
  const menuButton = document.querySelector(".menu");
  const navigation = document.querySelector(".nav-links");
  const navBackdrop = document.getElementById("mobileNavBackdrop");

  function syncFixedHeaderOffset() {
    if (!fixedTopBar || document.body.classList.contains("dashboard-body")) return;
    const barHeight = fixedTopBar.offsetHeight;
    if (barHeight > 0) {
      document.body.style.paddingTop = barHeight + "px";
      if (navigation && window.innerWidth <= 991) {
        navigation.style.top = barHeight + "px";
        navigation.style.maxHeight = `calc(100vh - ${barHeight}px)`;
      } else if (navigation) {
        navigation.style.top = "";
        navigation.style.maxHeight = "";
      }
    }
  }

  syncFixedHeaderOffset();
  window.addEventListener("resize", syncFixedHeaderOffset);

  function closeMobileMenu() {
    if (navigation) navigation.classList.remove("open");
    if (menuButton) {
      menuButton.setAttribute("aria-expanded", "false");
      const icon = menuButton.querySelector(".menu-icon") || menuButton;
      icon.textContent = "☰";
    }
    document.body.classList.remove("nav-open");
  }

  function toggleMobileMenu() {
    if (!navigation) return;
    const isOpening = !navigation.classList.contains("open");
    navigation.classList.toggle("open", isOpening);
    if (menuButton) {
      menuButton.setAttribute("aria-expanded", isOpening ? "true" : "false");
      const icon = menuButton.querySelector(".menu-icon") || menuButton;
      icon.textContent = isOpening ? "✕" : "☰";
    }
    document.body.classList.toggle("nav-open", isOpening);
  }

  if (menuButton && navigation) {
    menuButton.addEventListener("click", event => {
      event.stopPropagation();
      toggleMobileMenu();
    });
  }

  if (navBackdrop) {
    navBackdrop.addEventListener("click", closeMobileMenu);
  }

  document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", () => {
      closeMobileMenu();
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && navigation?.classList.contains("open")) {
      closeMobileMenu();
    }
  });

  // 4. HERO CONSOLE TABS SWITCHER
  const consoleTabBtns = document.querySelectorAll(".console-tab-btn");
  const consolePanels = document.querySelectorAll(".console-panel");

  consoleTabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetTab = btn.getAttribute("data-tab");
      consoleTabBtns.forEach(b => b.classList.remove("active"));
      consolePanels.forEach(p => p.classList.remove("active"));

      btn.classList.add("active");
      const activePanel = document.getElementById(targetTab);
      if (activePanel) activePanel.classList.add("active");
    });
  });

  // Quick chips inside tracking tabs
  document.querySelectorAll(".console-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      const code = chip.getAttribute("data-code");
      const trackInput = document.getElementById("consoleTrackInput") || document.getElementById("trackingNumber");
      if (trackInput && code) {
        trackInput.value = code;
        trackInput.focus();
        handleTrackingLookup(code, "consoleTrackResult");
      }
    });
  });

  // Quick tracking lookup in Hero Console
  const consoleTrackBtn = document.getElementById("consoleTrackBtn");
  if (consoleTrackBtn) {
    consoleTrackBtn.addEventListener("click", () => {
      const code = document.getElementById("consoleTrackInput")?.value.trim();
      if (code) {
        handleTrackingLookup(code, "consoleTrackResult");
      }
    });
  }

  const consoleTrackInput = document.getElementById("consoleTrackInput");
  if (consoleTrackInput) {
    consoleTrackInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const code = consoleTrackInput.value.trim();
        if (code) handleTrackingLookup(code, "consoleTrackResult");
      }
    });
  }

  // 5. UNIFIED MULTI-CARRIER TRACKING ENGINE
  async function handleTrackingLookup(trackingNumber, targetContainerId) {
    const container = document.getElementById(targetContainerId);
    if (!container) return;

    const trimmed = (trackingNumber || "").trim();
    if (!trimmed) {
      container.innerHTML = `<div style="padding:12px; color:#f87171; font-size:12px;">Please enter a valid tracking number or AWB.</div>`;
      return;
    }

    container.innerHTML = `
      <div style="padding:14px; text-align:center; color:#94a3b8; font-size:12px;">
        <span class="pulse-dot-green"></span> Searching Satkarm dispatch database for <strong>${trimmed}</strong>...
      </div>
    `;

    // 1. Try Satkarm API / LocalStorage DB
    try {
      let order = null;
      if (window.API) {
        try {
          const res = await window.API.trackOrder(trimmed);
          if (res && res.order) order = res.order;
        } catch (apiErr) {
          // Check local storage fallback directly
          const localOrders = JSON.parse(localStorage.getItem('satkarm_orders_db') || '[]');
          order = localOrders.find(o => o.tracking_id && o.tracking_id.toLowerCase() === trimmed.toLowerCase());
        }
      }

      if (order) {
        renderTrackingResult(order, container);
        return;
      }
    } catch (e) {
      // Proceed to partner check
    }

    // 2. Check for Blue Dart AWB (Numerical 9 to 11 digits)
    const isPureDigits = /^\d{9,11}$/.test(trimmed.replace(/\s+/g, ""));
    const isBlueDartFormat = isPureDigits || trimmed.toUpperCase().startsWith("BD");

    if (isBlueDartFormat) {
      renderPartnerTracking(trimmed, "Blue Dart Express Ltd.", container);
      return;
    }

    // 3. Fallback for unlisted docket / new pickup
    renderNotFoundTracking(trimmed, container);
  }

  function getStepProgress(status) {
    const s = (status || "").toLowerCase();
    if (s.includes("delivered")) return { step: 5, pct: 100, badgeClass: "badge-delivered" };
    if (s.includes("out for delivery")) return { step: 4, pct: 75, badgeClass: "badge-in-transit" };
    if (s.includes("transit") || s.includes("dispatch")) return { step: 3, pct: 50, badgeClass: "badge-in-transit" };
    if (s.includes("process") || s.includes("picked")) return { step: 2, pct: 25, badgeClass: "badge-pending" };
    return { step: 1, pct: 10, badgeClass: "badge-pending" };
  }

  function renderTrackingResult(order, container) {
    const { step, pct, badgeClass } = getStepProgress(order.status);
    const targetWa = getFormattedWhatsappNumber(config.whatsapp || config.phone);
    const waText = encodeURIComponent(`Hello Satkarm Enterprise, I am inquiring about my consignment tracking ID: ${order.tracking_id} (${order.customer_name}). Please share the latest dispatch update.`);

    container.innerHTML = `
      <div class="tracking-card-container">
        <div class="tracking-header-meta">
          <div>
            <span style="font-size:11px; color:#64748b; display:block;">CONSIGNMENT NO:</span>
            <strong style="font-size:16px; color:var(--navy); letter-spacing:0.5px;">${order.tracking_id}</strong>
          </div>
          <span class="tracking-status-badge ${badgeClass}">
            ● ${order.status}
          </span>
        </div>

        <!-- 5-STEP MILESTONE STEPPER -->
        <div class="stepper-timeline">
          <div class="stepper-timeline-progress" style="width: ${pct}%;"></div>
          
          <div class="stepper-step ${step >= 1 ? (step === 1 ? 'active' : 'completed') : ''}">
            <div class="step-node">${step > 1 ? '✓' : '1'}</div>
            <span class="step-label">Booked</span>
          </div>

          <div class="stepper-step ${step >= 2 ? (step === 2 ? 'active' : 'completed') : ''}">
            <div class="step-node">${step > 2 ? '✓' : '2'}</div>
            <span class="step-label">Picked Up</span>
          </div>

          <div class="stepper-step ${step >= 3 ? (step === 3 ? 'active' : 'completed') : ''}">
            <div class="step-node">${step > 3 ? '✓' : '3'}</div>
            <span class="step-label">In-Transit</span>
          </div>

          <div class="stepper-step ${step >= 4 ? (step === 4 ? 'active' : 'completed') : ''}">
            <div class="step-node">${step > 4 ? '✓' : '4'}</div>
            <span class="step-label">Out for Delivery</span>
          </div>

          <div class="stepper-step ${step >= 5 ? 'completed' : ''}">
            <div class="step-node">${step >= 5 ? '✓' : '5'}</div>
            <span class="step-label">Delivered</span>
          </div>
        </div>

        <div class="tracking-detail-grid">
          <div class="tracking-detail-item">
            <strong>Route:</strong>
            <span>${order.pickup_pincode || 'Bhuj'} ➔ ${order.delivery_pincode || 'Destination'}</span>
          </div>
          <div class="tracking-detail-item">
            <strong>Service Type:</strong>
            <span>${order.service_type || 'Domestic Express'}</span>
          </div>
          <div class="tracking-detail-item">
            <strong>Recipient / Dest:</strong>
            <span>${order.delivery_address || 'Verified Address'}</span>
          </div>
          <div class="tracking-detail-item">
            <strong>Expected Delivery:</strong>
            <span>${order.estimated_delivery || 'Within 2-3 Days'}</span>
          </div>
        </div>

        <div style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap;">
          <a href="https://wa.me/${targetWa}?text=${waText}" target="_blank" class="btn blue" style="flex:1; padding:9px 12px; font-size:11px; text-decoration:none;">
            💬 Check Live Status on WhatsApp ↗
          </a>
          <a href="tel:9427272555" class="btn outline" style="padding:9px 12px; font-size:11px; text-decoration:none; color:var(--navy); border-color:#cbd5e1;">
            📞 Call Office
          </a>
        </div>
      </div>
    `;
  }

  function renderPartnerTracking(awb, partnerName, container) {
    const cleanNum = awb.replace(/\D/g, "");
    const blueDartUrl = `https://www.bluedart.com/`;
    const targetWa = getFormattedWhatsappNumber(config.whatsapp || config.phone);
    const waText = encodeURIComponent(`Hello Satkarm Enterprise, please verify Blue Dart / Partner AWB status: ${awb}`);

    container.innerHTML = `
      <div class="tracking-card-container">
        <div class="tracking-header-meta">
          <div>
            <span style="font-size:11px; color:#64748b; display:block;">PARTNER CARRIER AWB:</span>
            <strong style="font-size:16px; color:var(--navy);">${awb}</strong>
          </div>
          <span class="tracking-status-badge badge-blue-dart">
            ● ${partnerName}
          </span>
        </div>

        <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:12px; font-size:12px; color:#991b1b; margin-bottom:12px;">
          📦 <strong>Carrier Recognized:</strong> This AWB is routed through our official partner carrier network (<strong>${partnerName}</strong>).
        </div>

        <div style="display:flex; flex-direction:column; gap:8px;">
          <a href="${blueDartUrl}" target="_blank" rel="noopener noreferrer" class="btn blue" style="padding:10px 14px; font-size:12px; text-decoration:none; text-align:center;">
            Track on Blue Dart Official Portal ↗
          </a>
          <a href="https://wa.me/${targetWa}?text=${waText}" target="_blank" class="btn outline" style="padding:9px 12px; font-size:11px; text-decoration:none; text-align:center; color:var(--navy); border-color:#cbd5e1;">
            💬 Verify AWB with Bhuj Dispatch Desk on WhatsApp
          </a>
        </div>
      </div>
    `;
  }

  function renderNotFoundTracking(trimmed, container) {
    const targetWa = getFormattedWhatsappNumber(config.whatsapp || config.phone);
    const waText = encodeURIComponent(`Hello Satkarm Enterprise, I would like to track my shipment reference / receipt: ${trimmed}. Please check with your dispatch team.`);

    container.innerHTML = `
      <div class="tracking-card-container" style="border-color:#cbd5e1; background:#ffffff;">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:10px;">
          <span style="font-size:18px;">📋</span>
          <div>
            <strong style="color:var(--navy); font-size:14px;">Docket Reference: ${trimmed}</strong>
            <small style="display:block; color:#64748b; font-size:11px;">Consignment Lookup</small>
          </div>
        </div>

        <p style="font-size:12.5px; color:#475569; line-height:1.6; margin:0 0 12px;">
          New parcel bookings generally appear in online tracking within <strong>2 to 4 hours</strong> of doorstep pickup. For immediate live dispatch verification, our Bhuj office is ready to assist you.
        </p>

        <a href="https://wa.me/${targetWa}?text=${waText}" target="_blank" class="btn blue" style="display:block; text-align:center; padding:10px 14px; font-size:12px; text-decoration:none;">
          💬 Inquire Directly with Bhuj Office on WhatsApp ↗
        </a>
      </div>
    `;
  }

  // Tracking form in main body `#tracking`
  const trackForm = document.getElementById("trackForm");
  if (trackForm) {
    trackForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = document.getElementById("trackingNumber")?.value.trim();
      if (code) {
        handleTrackingLookup(code, "trackMessage");
      }
    });
  }

  // 6. PRE-FILL BHUJ ADDRESS BUTTON IN QUOTE FORM
  const useBhujBtn = document.getElementById("useBhujPickupBtn");
  if (useBhujBtn) {
    useBhujBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const fromInput = document.querySelector('[name="from"]');
      const fromPincodeInput = document.querySelector('[name="from_pincode"]') || document.querySelector('[name="fromPincode"]');
      if (fromInput) fromInput.value = "Shop no.7, Meet Complex, Nr. Aatmaram Circle, Bhuj";
      if (fromPincodeInput) fromPincodeInput.value = "370001";
    });
  }

  // Auto-fill logged-in user info into quote form
  function autoFillUserQuoteDetails(user) {
    const quoteForm = document.getElementById("quoteForm");
    if (!quoteForm || !user) return;
    const nameInput = quoteForm.querySelector('[name="name"]');
    const phoneInput = quoteForm.querySelector('[name="phone"]');

    if (nameInput && (!nameInput.value || nameInput.value.trim() === "")) {
      nameInput.value = user.full_name || "";
    }
    if (phoneInput && (!phoneInput.value || phoneInput.value.trim() === "")) {
      phoneInput.value = user.phone || "";
    }
  }

  if (window.API) {
    const currentUser = window.API.getCurrentUser();
    if (currentUser) {
      autoFillUserQuoteDetails(currentUser);
    }
  }

  // Real-time Cloud Forwarder to Google Sheets
  function sendToGoogleSheetsClient(orderData) {
    const webhookUrl = (window.SITE_CONFIG && window.SITE_CONFIG.googleSheetWebhookUrl) || localStorage.getItem('satkarm_google_sheet_webhook');
    if (!webhookUrl || !webhookUrl.startsWith("http")) return;
    try {
      fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData)
      }).catch(function(e) { console.log("Google Sheets post note:", e); });
    } catch (e) {}
  }

  // 8. DOORSTEP PICKUP & QUOTE FORM SUBMISSION (NO FORCED SIGN-IN BLOCKS!)
  const quoteForm = document.getElementById("quoteForm");
  if (quoteForm) {
    quoteForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const currentUser = window.API ? window.API.getCurrentUser() : null;
      const currentConfig = window.SITE_CONFIG || {};

      const name = (quoteForm.querySelector('[name="name"]')?.value || (currentUser ? currentUser.full_name : "")).trim();
      const userPhone = (quoteForm.querySelector('[name="phone"]')?.value || (currentUser ? currentUser.phone : "")).trim();
      const from = (quoteForm.querySelector('[name="from"]')?.value || "").trim();
      const fromPincode = (quoteForm.querySelector('[name="from_pincode"]')?.value || quoteForm.querySelector('[name="fromPincode"]')?.value || "").trim();
      const to = (quoteForm.querySelector('[name="to"]')?.value || "").trim();
      const toPincode = (quoteForm.querySelector('[name="to_pincode"]')?.value || quoteForm.querySelector('[name="toPincode"]')?.value || "").trim();
      const service = quoteForm.querySelector('[name="service"]')?.value || "Domestic Express Courier";
      const weight = (quoteForm.querySelector('[name="weight"]')?.value || "").trim() || "Approx. 1-5 kg";
      const contents = (quoteForm.querySelector('[name="contents"]')?.value || "").trim() || "Household Goods / Parcels / Samples";
      const userMsg = (quoteForm.querySelector('[name="message"]')?.value || "").trim() || "None";

      // Form validation
      const errors = [];
      if (!name) errors.push("• Please enter your Full Name");
      if (!userPhone || userPhone.replace(/\D/g, "").length < 7) {
        errors.push("• Please enter a valid Contact Phone Number");
      }
      if (!from) errors.push("• Please enter Pickup City or Area");
      if (!fromPincode) errors.push("• Please enter Pickup Pincode");
      if (!to) errors.push("• Please enter Delivery City or Country");
      if (!toPincode) errors.push("• Please enter Delivery Pincode / Zip");

      if (errors.length > 0) {
        alert("Please complete the required booking details:\n\n" + errors.join("\n"));
        return;
      }

      // Generate verified consignment tracking reference
      let trackingId = `SAT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

      // Save order into database / localStorage in the background
      try {
        if (window.API) {
          const res = await window.API.createOrder({
            customer_name: name,
            customer_phone: userPhone,
            customer_email: currentUser ? currentUser.email : "guest@satkarm.com",
            pickup_address: from,
            pickup_pincode: fromPincode,
            delivery_address: to,
            delivery_pincode: toPincode,
            service_type: service,
            package_weight: weight,
            package_contents: contents,
            special_notes: userMsg
          });
          if (res && res.order && res.order.tracking_id) {
            trackingId = res.order.tracking_id;
          }
        }
      } catch (err) {
        console.warn("Local storage recording:", err.message);
      }

      // Automatically forward live submission to Google Sheets
      sendToGoogleSheetsClient({
        tracking_id: trackingId,
        customer_name: name,
        customer_phone: userPhone,
        customer_email: currentUser ? currentUser.email : "guest@satkarm.com",
        pickup_address: from,
        pickup_pincode: fromPincode,
        delivery_address: to,
        delivery_pincode: toPincode,
        service_type: service,
        package_weight: weight,
        package_contents: contents,
        status: "Pending",
        special_notes: userMsg
      });

      // Format WhatsApp Message
      const targetWa = getFormattedWhatsappNumber(currentConfig.whatsapp || currentConfig.phone);
      const formattedMessage = [
        "📦 *NEW SHIPMENT ENQUIRY / PICKUP REQUEST*",
        `*${currentConfig.businessName || "Satkarm Enterprise"}* (Bhuj, Kutch)`,
        `🏷️ *Consignment Ref:* ${trackingId}`,
        "",
        "👤 *Customer Information:*",
        `• *Name:* ${name}`,
        `• *Phone:* ${userPhone}`,
        currentUser ? `• *Account:* Verified (${currentUser.email})` : "• *Booking Type:* Direct Website Inquiry",
        "",
        "📍 *Shipment Route:*",
        `• *Pickup Address:* ${from} (PIN: ${fromPincode})`,
        `• *Delivery Destination:* ${to} (PIN/ZIP: ${toPincode})`,
        "",
        "🚚 *Package & Service Details:*",
        `• *Service:* ${service}`,
        `• *Approx Weight:* ${weight}`,
        `• *Package Contents:* ${contents}`,
        userMsg !== "None" ? `• *Special Instructions:* ${userMsg}` : "",
        "",
        "---",
        "_Sent via Satkarm Enterprise Official Website — Bhuj, Kutch_"
      ].filter(Boolean).join("\n");

      // Show inline confirmation in form
      const confirmContainer = document.getElementById("quoteConfirmNotice");
      if (confirmContainer) {
        confirmContainer.innerHTML = `
          <div class="quote-confirmation-box">
            <h4>✅ Pickup Enquiry Recorded!</h4>
            <p>Your consignment enquiry <strong>${trackingId}</strong> has been logged in our dispatch schedule. Opening WhatsApp to connect with our Bhuj office...</p>
            <div style="display:flex; gap:8px;">
              <a href="https://wa.me/${targetWa}?text=${encodeURIComponent(formattedMessage)}" target="_blank" class="btn blue" style="padding:8px 14px; font-size:11px; text-decoration:none;">
                Re-open WhatsApp ↗
              </a>
              <a href="dashboard.html" class="btn outline" style="padding:8px 14px; font-size:11px; text-decoration:none; color:var(--navy); border-color:#cbd5e1;">
                Open Client Portal →
              </a>
            </div>
          </div>
        `;
        confirmContainer.scrollIntoView({ behavior: "smooth" });
      }

      // Open WhatsApp automatically
      const waUrl = `https://wa.me/${targetWa}?text=${encodeURIComponent(formattedMessage)}`;
      window.open(waUrl, "_blank");
    });
  }

  // 9. FAQ ACCORDION LOGIC
  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach(item => {
    const question = item.querySelector(".faq-question");
    if (question) {
      question.addEventListener("click", () => {
        const isActive = item.classList.contains("active");
        faqItems.forEach(i => i.classList.remove("active"));
        if (!isActive) item.classList.add("active");
      });
    }
  });

  // 10. SCROLL TO TOP & FLOATING ACTIONS
  const topBtn = document.getElementById("floatingTopBtn");
  window.addEventListener("scroll", () => {
    if (topBtn) {
      if (window.scrollY > 350) {
        topBtn.classList.add("visible");
      } else {
        topBtn.classList.remove("visible");
      }
    }
  });

  if (topBtn) {
    topBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
});
