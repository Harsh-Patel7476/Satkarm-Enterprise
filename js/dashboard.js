/* =========================================================
   SATKARM ENTERPRISE - DASHBOARD CONTROLLER & ANALYTICS
   ========================================================= */

document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = API.getCurrentUser();

  // If no logged in user, open Auth modal on dashboard page
  if (!currentUser) {
    if (typeof openAuthModal === 'function') {
      openAuthModal('login', 'Please sign in to access your Satkarm Dashboard.', (user) => {
        setupDashboardView(user);
        attachDashboardEvents();
        refreshDashboardData();
      });
    } else {
      window.location.href = "index.html";
    }
    return;
  }

  setupDashboardView(currentUser);
  attachDashboardEvents();
  await refreshDashboardData();
});

let currentViewRole = 'customer';
let cachedOrders = [];

function setupDashboardView(user) {
  currentViewRole = user.role;
  const userGreeting = document.getElementById("userGreeting");
  const userRoleDesc = document.getElementById("userRoleDesc");
  const adminToggleViewBtn = document.getElementById("adminToggleViewBtn");
  const custSection = document.getElementById("customerDashboardSection");
  const adminSection = document.getElementById("adminDashboardSection");
  const adminTopExportExcelBtn = document.getElementById("adminTopExportExcelBtn");
  const openGoogleSheetTopBtn = document.getElementById("openGoogleSheetTopBtn");

  userGreeting.textContent = `Welcome back, ${user.full_name}!`;

  if (user.role === 'admin') {
    userRoleDesc.textContent = "Owner & Admin Dashboard — Full visibility & business control over Satkarm Enterprise.";
    adminToggleViewBtn.classList.remove("hidden");
    adminToggleViewBtn.textContent = "👁️ Switch to Customer View";
    if (adminTopExportExcelBtn) adminTopExportExcelBtn.style.display = "inline-flex";
    if (openGoogleSheetTopBtn) openGoogleSheetTopBtn.style.display = "inline-flex";

    custSection.classList.add("hidden");
    adminSection.classList.remove("hidden");
  } else {
    userRoleDesc.textContent = "Customer Dashboard — Track your shipments, view booking history, and create new orders.";
    adminToggleViewBtn.classList.add("hidden");
    if (adminTopExportExcelBtn) adminTopExportExcelBtn.style.display = "none";
    if (openGoogleSheetTopBtn) openGoogleSheetTopBtn.style.display = "none";

    custSection.classList.remove("hidden");
    adminSection.classList.add("hidden");
  }
}

function attachDashboardEvents() {
  const adminToggleViewBtn = document.getElementById("adminToggleViewBtn");
  const dashLogoutBtn = document.getElementById("dashLogoutBtn");
  const openNewOrderBtn = document.getElementById("openNewOrderModalBtn");
  const closeOrderModalBtn = document.getElementById("closeOrderModalBtn");
  const closeUpdateModalBtn = document.getElementById("closeUpdateModalBtn");
  const closeViewModalBtn = document.getElementById("closeViewModalBtn");

  const createOrderForm = document.getElementById("createOrderForm");
  const updateStatusForm = document.getElementById("updateStatusForm");
  const analyticsDateRange = document.getElementById("analyticsDateRange");

  const adminSearchInput = document.getElementById("adminSearchInput");
  const adminStatusFilter = document.getElementById("adminStatusFilter");
  const adminTypeFilter = document.getElementById("adminTypeFilter");
  const custSearchInput = document.getElementById("custSearchInput");

  // Admin View Toggle Switcher (Strict Owner Admin Verification)
  if (adminToggleViewBtn) {
    adminToggleViewBtn.addEventListener("click", () => {
      const user = API.getCurrentUser();
      if (!user || user.role !== 'admin') {
        alert("Access Denied: Only the Satkarm Enterprise Owner has Admin privileges.");
        return;
      }

      const custSection = document.getElementById("customerDashboardSection");
      const adminSection = document.getElementById("adminDashboardSection");

      if (currentViewRole === 'admin') {
        currentViewRole = 'customer_preview';
        adminToggleViewBtn.textContent = "👑 Switch to Admin View";
        adminSection.classList.add("hidden");
        custSection.classList.remove("hidden");
      } else {
        currentViewRole = 'admin';
        adminToggleViewBtn.textContent = "👁️ Switch to Customer View";
        custSection.classList.add("hidden");
        adminSection.classList.remove("hidden");
      }
      renderOrders();
    });
  }

  // Logout
  if (dashLogoutBtn) {
    dashLogoutBtn.addEventListener("click", () => {
      API.logout().then(() => {
        window.location.href = "index.html";
      });
    });
  }

  // Open New Order Modal
  if (openNewOrderBtn) {
    openNewOrderBtn.addEventListener("click", () => {
      const user = API.getCurrentUser();
      if (user) {
        document.getElementById("ordCustName").value = user.full_name || "";
        document.getElementById("ordCustPhone").value = user.phone || "";
        document.getElementById("ordCustEmail").value = user.email || "";
      }
      document.getElementById("newOrderModal").classList.add("open");
    });
  }

  if (closeOrderModalBtn) {
    closeOrderModalBtn.addEventListener("click", () => {
      document.getElementById("newOrderModal").classList.remove("open");
    });
  }

  if (closeUpdateModalBtn) {
    closeUpdateModalBtn.addEventListener("click", () => {
      document.getElementById("updateStatusModal").classList.remove("open");
    });
  }

  if (closeViewModalBtn) {
    closeViewModalBtn.addEventListener("click", () => {
      document.getElementById("viewDetailModal").classList.remove("open");
    });
  }

  // Create Order Submit
  if (createOrderForm) {
    createOrderForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("orderFormError");
      errBox.textContent = "";

      const orderData = {
        customer_name: document.getElementById("ordCustName").value.trim(),
        customer_phone: document.getElementById("ordCustPhone").value.trim(),
        customer_email: document.getElementById("ordCustEmail").value.trim(),
        pickup_address: document.getElementById("ordPickupAddr").value.trim(),
        pickup_pincode: document.getElementById("ordPickupPin").value.trim(),
        delivery_address: document.getElementById("ordDelivAddr").value.trim(),
        delivery_pincode: document.getElementById("ordDelivPin").value.trim(),
        service_type: document.getElementById("ordServiceType").value,
        package_weight: document.getElementById("ordWeight").value.trim() || 'Not specified',
        package_contents: document.getElementById("ordNotes").value.trim() || 'General Cargo'
      };

      try {
        const res = await API.createOrder(orderData);
        alert(`Order Created Successfully! Tracking ID: ${res.order.tracking_id}`);
        document.getElementById("newOrderModal").classList.remove("open");
        createOrderForm.reset();
        await refreshDashboardData();
      } catch (err) {
        errBox.textContent = err.message || "Failed to create order.";
      }
    });
  }

  // Update Status Form Submit
  if (updateStatusForm) {
    updateStatusForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("updateFormError");
      errBox.textContent = "";

      const orderId = document.getElementById("updateTargetOrderId").value;
      const updateData = {
        status: document.getElementById("updateNewStatus").value,
        payment_status: document.getElementById("updatePaymentStatus").value,
        location: document.getElementById("updateLocation").value.trim() || 'Satkarm Central Hub',
        notes: document.getElementById("updateNotes").value.trim() || 'Status updated by Satkarm Admin'
      };

      try {
        await API.updateOrder(orderId, updateData);
        alert("Order status updated successfully!");
        document.getElementById("updateStatusModal").classList.remove("open");
        await refreshDashboardData();
      } catch (err) {
        errBox.textContent = err.message || "Failed to update status.";
      }
    });
  }

  // Filter Listeners
  if (adminSearchInput) adminSearchInput.addEventListener("input", renderOrders);
  if (adminStatusFilter) adminStatusFilter.addEventListener("change", renderOrders);
  if (adminTypeFilter) adminTypeFilter.addEventListener("change", renderOrders);
  if (custSearchInput) custSearchInput.addEventListener("input", renderOrders);

  if (analyticsDateRange) {
    analyticsDateRange.addEventListener("change", async () => {
      await loadAnalytics(analyticsDateRange.value);
    });
  }

  // Excel & CSV Export Listeners
  const bindExport = (btnId, format) => {
    const btn = document.getElementById(btnId);
    if (btn) {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        exportOrdersData(format);
      });
    }
  };

  bindExport("adminTopExportExcelBtn", "xlsx");
  bindExport("bannerExportExcelBtn", "xlsx");
  bindExport("bannerExportCsvBtn", "csv");
  bindExport("tableExportExcelBtn", "xlsx");
  bindExport("tableExportCsvBtn", "csv");

  // Google Sheets Live Integration Listeners & Modal Controls
  const sheetsModal = document.getElementById("sheetsSetupModal");
  const openSheetsBtn = document.getElementById("openSheetsSetupModalBtn");
  const closeSheetsBtn = document.getElementById("closeSheetsModalBtn");
  const cancelSheetsBtn = document.getElementById("cancelSheetsBtn");
  const sheetsForm = document.getElementById("sheetsConfigForm");
  const webhookInput = document.getElementById("sheetWebhookInput");
  const viewLinkInput = document.getElementById("sheetViewLinkInput");
  const topGoogleSheetBtn = document.getElementById("openGoogleSheetTopBtn");
  const bannerGoogleSheetBtn = document.getElementById("bannerGoogleSheetLink");

  const currentWebhook = localStorage.getItem("satkarm_google_sheet_webhook") || (window.SITE_CONFIG && window.SITE_CONFIG.googleSheetWebhookUrl) || "";
  const currentViewLink = localStorage.getItem("satkarm_google_sheet_view") || (window.SITE_CONFIG && window.SITE_CONFIG.googleSheetViewUrl) || "https://docs.google.com/spreadsheets";

  if (webhookInput) webhookInput.value = currentWebhook;
  if (viewLinkInput) viewLinkInput.value = currentViewLink;

  const updateSheetLinks = (url) => {
    const target = url || "https://docs.google.com/spreadsheets";
    if (topGoogleSheetBtn) topGoogleSheetBtn.href = target;
    if (bannerGoogleSheetBtn) bannerGoogleSheetBtn.href = target;
  };
  updateSheetLinks(currentViewLink);

  if (openSheetsBtn) {
    openSheetsBtn.addEventListener("click", () => {
      if (sheetsModal) sheetsModal.classList.add("open");
    });
  }

  const closeSheetsModal = () => {
    if (sheetsModal) sheetsModal.classList.remove("open");
  };

  if (closeSheetsBtn) closeSheetsBtn.addEventListener("click", closeSheetsModal);
  if (cancelSheetsBtn) cancelSheetsBtn.addEventListener("click", closeSheetsModal);

  if (sheetsForm) {
    sheetsForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const webhook = webhookInput ? webhookInput.value.trim() : "";
      const viewLink = (viewLinkInput && viewLinkInput.value.trim()) || "https://docs.google.com/spreadsheets";

      localStorage.setItem("satkarm_google_sheet_webhook", webhook);
      localStorage.setItem("satkarm_google_sheet_view", viewLink);

      updateSheetLinks(viewLink);

      if (window.location.protocol.startsWith("http")) {
        try {
          await fetch("/api/config/sheets", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + (API.getToken ? API.getToken() : "")
            },
            body: JSON.stringify({ webhook_url: webhook, sheet_view_url: viewLink })
          });
        } catch (err) {
          console.warn("Backend sheets config sync:", err);
        }
      }

      alert("Google Sheets connection saved! All new customer submissions will now appear in your Google Sheet.");
      closeSheetsModal();
    });
  }
}

async function refreshDashboardData() {
  const user = API.getCurrentUser();
  if (!user) return;

  try {
    const res = await API.getOrders();
    cachedOrders = res.orders || [];
    renderOrders();

    if (user.role === 'admin') {
      const range = document.getElementById("analyticsDateRange")?.value || '7d';
      await loadAnalytics(range);
    }
  } catch (err) {
    console.error("Error refreshing dashboard data:", err);
  }
}

function renderOrders() {
  const user = API.getCurrentUser();

  if (currentViewRole === 'admin') {
    renderAdminOrders();
  } else {
    renderCustomerOrders();
  }
}

function renderCustomerOrders() {
  const custTableBody = document.getElementById("custOrdersTableBody");
  const custSearch = (document.getElementById("custSearchInput")?.value || "").toLowerCase();

  let orders = cachedOrders;
  if (custSearch) {
    orders = orders.filter(o =>
      o.tracking_id.toLowerCase().includes(custSearch) ||
      o.pickup_address.toLowerCase().includes(custSearch) ||
      o.delivery_address.toLowerCase().includes(custSearch) ||
      o.service_type.toLowerCase().includes(custSearch)
    );
  }

  // Update Customer KPI Cards
  document.getElementById("custTotalOrders").textContent = orders.length;
  document.getElementById("custInTransitOrders").textContent = orders.filter(o => o.status === 'In-Transit' || o.status === 'Processing').length;
  document.getElementById("custDeliveredOrders").textContent = orders.filter(o => o.status === 'Delivered').length;

  if (orders.length === 0) {
    custTableBody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:30px; color:var(--muted);">
          No shipments found. Click "+ Create New Shipment" above to book your first order!
        </td>
      </tr>
    `;
    return;
  }

  custTableBody.innerHTML = orders.map(o => {
    const isIntl = o.is_international === 1 || (o.service_type || '').toLowerCase().includes('international');
    const statusClass = (o.status || 'pending').toLowerCase().replace(/\s+/g, '-');
    const dateStr = new Date(o.created_at).toLocaleDateString("en-IN", { day: 'numeric', month: 'short', year: 'numeric' });

    return `
      <tr>
        <td><strong style="color:var(--navy);">${o.tracking_id}</strong></td>
        <td>
          <span class="type-tag ${isIntl ? 'international' : 'domestic'}">
            ${isIntl ? '🌐 International' : '🇮🇳 Domestic'}
          </span>
          <div style="font-size:12px; color:var(--muted); margin-top:2px;">${o.service_type}</div>
        </td>
        <td>
          <div style="font-size:13px; font-weight:700;">${o.pickup_address} ➔ ${o.delivery_address}</div>
        </td>
        <td><small>${o.pickup_pincode} ➔ ${o.delivery_pincode}</small></td>
        <td><small>${dateStr}</small></td>
        <td>
          <span class="status-badge ${statusClass}">● ${o.status}</span>
        </td>
        <td>
          <button class="action-icon-btn" onclick="openViewDetailModal('${o.tracking_id}')">👁️ Details</button>
        </td>
      </tr>
    `;
  }).join('');
}

function renderAdminOrders() {
  const adminTableBody = document.getElementById("adminOrdersTableBody");
  const search = (document.getElementById("adminSearchInput")?.value || "").toLowerCase();
  const statusFilter = document.getElementById("adminStatusFilter")?.value || "All";
  const typeFilter = document.getElementById("adminTypeFilter")?.value || "All";

  let orders = cachedOrders;

  if (statusFilter !== "All") {
    orders = orders.filter(o => o.status === statusFilter);
  }

  if (typeFilter !== "All") {
    if (typeFilter === "Domestic") {
      orders = orders.filter(o => o.is_international === 0 && !(o.service_type || '').toLowerCase().includes('international'));
    } else {
      orders = orders.filter(o => o.is_international === 1 || (o.service_type || '').toLowerCase().includes('international'));
    }
  }

  if (search) {
    orders = orders.filter(o =>
      o.tracking_id.toLowerCase().includes(search) ||
      (o.customer_name || '').toLowerCase().includes(search) ||
      (o.customer_phone || '').toLowerCase().includes(search) ||
      (o.pickup_pincode || '').includes(search) ||
      (o.delivery_pincode || '').includes(search)
    );
  }

  if (orders.length === 0) {
    adminTableBody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align:center; padding:30px; color:var(--muted);">
          No matching customer orders found.
        </td>
      </tr>
    `;
    return;
  }

  adminTableBody.innerHTML = orders.map(o => {
    const isIntl = o.is_international === 1 || (o.service_type || '').toLowerCase().includes('international');
    const statusClass = (o.status || 'pending').toLowerCase().replace(/\s+/g, '-');
    const dateStr = new Date(o.created_at).toLocaleDateString("en-IN", { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    return `
      <tr>
        <td><strong style="color:var(--navy);">${o.tracking_id}</strong></td>
        <td>
          <div style="font-weight:700; color:var(--navy);">${o.customer_name}</div>
          <div style="font-size:12px; color:var(--muted);">📞 ${o.customer_phone}</div>
        </td>
        <td><small>${o.pickup_address}</small></td>
        <td><small>${o.delivery_address}</small></td>
        <td><small><strong>${o.pickup_pincode}</strong> ➔ <strong>${o.delivery_pincode}</strong></small></td>
        <td>
          <span class="type-tag ${isIntl ? 'international' : 'domestic'}">
            ${isIntl ? 'Worldwide' : 'Domestic'}
          </span>
        </td>
        <td><small>${dateStr}</small></td>
        <td>
          <span class="status-badge ${statusClass}">● ${o.status}</span>
        </td>
        <td>
          <small style="font-weight:700; color:${o.payment_status === 'Paid' ? 'var(--success)' : 'var(--warning)'};">
            ${o.payment_status || 'Pending'}
          </small>
        </td>
        <td>
          <button class="action-icon-btn" onclick="openViewDetailModal('${o.tracking_id}')" title="View details">👁️</button>
          <button class="action-icon-btn" onclick="openUpdateStatusModal(${o.id}, '${o.tracking_id}', '${o.status}', '${o.payment_status || 'Pending'}')" title="Update Status">✏️</button>
        </td>
      </tr>
    `;
  }).join('');
}

async function loadAnalytics(range = '7d') {
  try {
    const res = await API.getAnalytics(range);
    const ov = res.overview || {};

    // Populate Admin KPI Overview Cards
    document.getElementById("kpiTotal").textContent = ov.total || 0;
    document.getElementById("kpiToday").textContent = ov.today || 0;
    document.getElementById("kpiMonth").textContent = ov.month || 0;
    document.getElementById("kpiPending").textContent = ov.pending || 0;
    document.getElementById("kpiInTransit").textContent = ov.in_transit || 0;
    document.getElementById("kpiDelivered").textContent = ov.delivered || 0;
    document.getElementById("kpiCancelled").textContent = ov.cancelled || 0;

    // Domestic vs International breakdown
    const domCount = res.type_breakdown?.domestic || 0;
    const intlCount = res.type_breakdown?.international || 0;
    const totalCount = domCount + intlCount || 1;

    document.getElementById("domesticCountVal").textContent = domCount;
    document.getElementById("intlCountVal").textContent = intlCount;

    document.getElementById("domesticBarFill").style.width = `${Math.round((domCount / totalCount) * 100)}%`;
    document.getElementById("intlBarFill").style.width = `${Math.round((intlCount / totalCount) * 100)}%`;

    // Render Visual Bar Chart for Daily Trends
    renderDailyTrendChart(res.daily_trend || []);
  } catch (err) {
    console.error("Error loading analytics:", err);
  }
}

function renderDailyTrendChart(trendData) {
  const chartContainer = document.getElementById("dailyTrendChart");
  if (!chartContainer) return;

  if (!trendData || trendData.length === 0) {
    chartContainer.innerHTML = `<div style="margin:auto; color:var(--muted); font-size:13px;">No trend data available for selected range</div>`;
    return;
  }

  const maxVal = Math.max(...trendData.map(d => d.count), 1);

  chartContainer.innerHTML = trendData.map(d => {
    const heightPercent = Math.max(Math.round((d.count / maxVal) * 100), 12);
    const dayLabel = d.date ? d.date.split('-').slice(1).join('/') : '';

    return `
      <div class="chart-bar-col">
        <div class="chart-bar-fill" style="height: ${heightPercent}%;">
          <span class="chart-bar-val">${d.count}</span>
        </div>
        <span class="chart-bar-label">${dayLabel}</span>
      </div>
    `;
  }).join('');
}

function openUpdateStatusModal(orderId, trackingId, currentStatus, currentPayment) {
  document.getElementById("updateTargetOrderId").value = orderId;
  document.getElementById("updateModalSubtitle").textContent = `Tracking ID: ${trackingId}`;
  document.getElementById("updateNewStatus").value = currentStatus || 'Pending';
  document.getElementById("updatePaymentStatus").value = currentPayment || 'Pending';
  document.getElementById("updateLocation").value = '';
  document.getElementById("updateNotes").value = '';
  document.getElementById("updateStatusModal").classList.add("open");
}

async function openViewDetailModal(trackingId) {
  const modal = document.getElementById("viewDetailModal");
  const modalBody = document.getElementById("viewModalBody");
  modalBody.innerHTML = `<div style="padding:20px; text-align:center;">Loading shipment details...</div>`;
  modal.classList.add("open");

  try {
    const res = await API.trackOrder(trackingId);
    const order = res.order;

    if (!order) {
      modalBody.innerHTML = `<div style="padding:20px; color:var(--danger);">Order not found.</div>`;
      return;
    }

    const historyHTML = (order.history || []).map(h => `
      <div class="timeline-item">
        <div class="timeline-dot"></div>
        <div class="timeline-title">${h.status} — ${h.location || 'Hub'}</div>
        <div class="timeline-sub">${h.description}</div>
        <div style="font-size:11px; color:var(--muted); margin-top:2px;">
          ${new Date(h.timestamp).toLocaleString("en-IN")}
        </div>
      </div>
    `).join('');

    modalBody.innerHTML = `
      <div style="background:var(--soft); padding:14px; border-radius:10px; margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <strong style="font-size:16px; color:var(--navy);">${order.tracking_id}</strong>
          <span class="status-badge ${(order.status || '').toLowerCase().replace(/\s+/g, '-')}">● ${order.status}</span>
        </div>
        <div style="font-size:13px; color:var(--muted);">
          <strong>Service:</strong> ${order.service_type} • 
          <strong>Weight:</strong> ${order.package_weight || 'N/A'} • 
          <strong>Est. Delivery:</strong> ${order.estimated_delivery || 'TBD'}
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:13px; margin-bottom:16px;">
        <div style="background:#fff; border:1px solid var(--line); padding:12px; border-radius:8px;">
          <small style="color:var(--muted); font-weight:700;">PICKUP DETAILS</small>
          <div style="font-weight:700; margin-top:4px;">${order.customer_name}</div>
          <div>📞 ${order.customer_phone}</div>
          <div style="margin-top:4px;">📍 ${order.pickup_address}</div>
          <div><strong>Pincode:</strong> ${order.pickup_pincode}</div>
        </div>

        <div style="background:#fff; border:1px solid var(--line); padding:12px; border-radius:8px;">
          <small style="color:var(--muted); font-weight:700;">DELIVERY DESTINATION</small>
          <div style="font-weight:700; margin-top:4px;">Destination</div>
          <div style="margin-top:4px;">📍 ${order.delivery_address}</div>
          <div><strong>Pincode:</strong> ${order.delivery_pincode}</div>
        </div>
      </div>

      <h4 style="font-size:14px; font-weight:800; color:var(--navy); margin:16px 0 10px 0;">📍 Live Tracking History</h4>
      <div class="timeline-list">
        ${historyHTML || '<div style="font-size:13px; color:var(--muted);">No tracking events recorded yet.</div>'}
      </div>
    `;
  } catch (err) {
    modalBody.innerHTML = `<div style="padding:20px; color:var(--danger);">${err.message || 'Failed to load details'}</div>`;
  }
}

window.openUpdateStatusModal = openUpdateStatusModal;
window.openViewDetailModal = openViewDetailModal;

async function exportOrdersData(format = 'xlsx') {
  // 1. If backend server is running on http, trigger direct download from server
  const isServer = window.location.protocol.startsWith('http');
  if (isServer) {
    const exportEndpoint = format === 'csv' ? '/api/export/csv' : '/api/export/excel';
    window.location.href = exportEndpoint;
    return;
  }

  // 2. Client-side fallback for static/offline execution: generate CSV with UTF-8 BOM
  try {
    const res = await API.getOrders();
    const orders = res.orders || cachedOrders || [];

    if (!orders.length) {
      alert("No consignments or orders available to export.");
      return;
    }

    const headers = [
      "Order ID",
      "Consignment No (AWB)",
      "Booking Date & Time",
      "Customer Name",
      "Customer Phone",
      "Customer Email",
      "Service Type",
      "Pickup Address",
      "Pickup Pincode",
      "Delivery Destination",
      "Delivery Pincode",
      "Shipment Type",
      "Package Weight",
      "Package Contents",
      "Tracking Status",
      "Payment Status",
      "Estimated Delivery",
      "Special Customer Notes"
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).split('"').join('""');
      return `"${str}"`;
    };

    const csvRows = [headers.map(escapeCsv).join(",")];

    orders.forEach(o => {
      csvRows.push([
        escapeCsv(o.id || ""),
        escapeCsv(o.tracking_id || ""),
        escapeCsv(o.created_at || ""),
        escapeCsv(o.customer_name || ""),
        escapeCsv(o.customer_phone || ""),
        escapeCsv(o.customer_email || ""),
        escapeCsv(o.service_type || ""),
        escapeCsv(o.pickup_address || ""),
        escapeCsv(o.pickup_pincode || ""),
        escapeCsv(o.delivery_address || ""),
        escapeCsv(o.delivery_pincode || ""),
        escapeCsv(o.is_international ? "International" : "Domestic"),
        escapeCsv(o.package_weight || "Not specified"),
        escapeCsv(o.package_contents || "General Parcel"),
        escapeCsv(o.status || "Pending"),
        escapeCsv(o.payment_status || "Pending"),
        escapeCsv(o.estimated_delivery || ""),
        escapeCsv(o.special_notes || "")
      ].join(","));
    });

    const blob = new Blob(["\uFEFF" + csvRows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Satkarm_Orders_Master_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err) {
    alert("Export failed: " + (err.message || err));
  }
}

window.exportOrdersData = exportOrdersData;
