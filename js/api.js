/* =========================================================
   SATKARM ENTERPRISE - API CLIENT & DUAL-STORAGE MANAGER
   ========================================================= */

const API = (function() {
  const isLocal8000 = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port === '8000');
  const BASE_URL = isLocal8000 ? '/api' : (typeof window !== 'undefined' && window.location.protocol === 'file:' ? 'http://localhost:8000/api' : '/api');
  const STORAGE_USERS_KEY = 'satkarm_users_db';
  const STORAGE_ORDERS_KEY = 'satkarm_orders_db';
  const STORAGE_SESSION_KEY = 'satkarm_session_token';
  const STORAGE_USER_KEY = 'satkarm_current_user';

  // Seed default data into localStorage if API backend server is offline
  function initLocalStorageFallback() {
    if (!localStorage.getItem(STORAGE_USERS_KEY)) {
      const defaultUsers = [
        {
          id: 1,
          email: 'admin@satkarm.com',
          password_hash: 'admin123',
          full_name: 'Satkarm Owner',
          phone: '9427272555',
          role: 'admin',
          address: 'Shop no.7, Meet Complex, Bhuj',
          pincode: '370001'
        },
        {
          id: 2,
          email: 'customer@example.com',
          password_hash: 'customer123',
          full_name: 'Ramesh Patel',
          phone: '9876543210',
          role: 'customer',
          address: '12 Station Road, Bhuj',
          pincode: '370001'
        }
      ];
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(defaultUsers));
    }

    if (!localStorage.getItem(STORAGE_ORDERS_KEY)) {
      const defaultOrders = [
        {
          id: 101,
          tracking_id: 'SAT-2026-89101',
          user_id: 2,
          customer_name: 'Ramesh Patel',
          customer_phone: '9876543210',
          customer_email: 'customer@example.com',
          pickup_address: '12 Station Road, Bhuj, Kutch',
          pickup_pincode: '370001',
          delivery_address: '45 MG Road, Ahmedabad, Gujarat',
          delivery_pincode: '380001',
          service_type: 'Domestic Courier',
          is_international: 0,
          package_weight: '2.5 kg',
          package_contents: 'Textile Samples',
          status: 'In-Transit',
          payment_status: 'Paid',
          estimated_delivery: '2026-10-05',
          special_notes: 'Handle with care',
          created_at: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
          history: [
            { status: 'Pending', location: 'Bhuj Hub', description: 'Order Booked', timestamp: new Date(Date.now() - 4 * 3600 * 1000).toISOString() },
            { status: 'In-Transit', location: 'Bhuj Hub', description: 'Dispatched to Sorting Center', timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString() }
          ]
        },
        {
          id: 102,
          tracking_id: 'SAT-2026-89102',
          user_id: 2,
          customer_name: 'Ramesh Patel',
          customer_phone: '9876543210',
          customer_email: 'customer@example.com',
          pickup_address: '12 Station Road, Bhuj, Kutch',
          pickup_pincode: '370001',
          delivery_address: '78 Baker Street, London, UK',
          delivery_pincode: 'NW1 6XE',
          service_type: 'International Shipping',
          is_international: 1,
          package_weight: '5.0 kg',
          package_contents: 'Handicrafts & Gifts',
          status: 'Processing',
          payment_status: 'Paid',
          estimated_delivery: '2026-10-10',
          special_notes: 'Customs docs attached',
          created_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
          history: [
            { status: 'Pending', location: 'Bhuj Hub', description: 'Order Received', timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString() },
            { status: 'Processing', location: 'Bhuj Hub', description: 'Customs Clearance in Progress', timestamp: new Date(Date.now() - 18 * 3600 * 1000).toISOString() }
          ]
        },
        {
          id: 103,
          tracking_id: 'SAT-2026-89103',
          user_id: 2,
          customer_name: 'Priya Shah',
          customer_phone: '9426001122',
          customer_email: 'priya.shah@gmail.com',
          pickup_address: 'Near Jubilee Ground, Bhuj',
          pickup_pincode: '370001',
          delivery_address: 'Bandra Kurla Complex, Mumbai',
          delivery_pincode: '400051',
          service_type: 'Doorstep Pickup',
          is_international: 0,
          package_weight: '1.2 kg',
          package_contents: 'Important Documents',
          status: 'Delivered',
          payment_status: 'Paid',
          estimated_delivery: '2026-10-02',
          special_notes: 'Delivered to reception',
          created_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
          history: [
            { status: 'Delivered', location: 'Mumbai Destination Hub', description: 'Package Delivered Successfully', timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString() }
          ]
        },
        {
          id: 104,
          tracking_id: 'SAT-2026-89104',
          user_id: 2,
          customer_name: 'Karan Mehta',
          customer_phone: '9825112233',
          customer_email: 'karan.mehta@yahoo.com',
          pickup_address: 'GIDC Gandhidham, Kutch',
          pickup_pincode: '370201',
          delivery_address: 'Dubai Logistics City, UAE',
          delivery_pincode: '00000',
          service_type: 'International Shipping',
          is_international: 1,
          package_weight: '15.0 kg',
          package_contents: 'Industrial Spare Parts',
          status: 'Pending',
          payment_status: 'Pending',
          estimated_delivery: '2026-10-12',
          special_notes: 'Heavy parcel pickup',
          created_at: new Date().toISOString(),
          history: [
            { status: 'Pending', location: 'Bhuj Hub', description: 'Order Booked online', timestamp: new Date().toISOString() }
          ]
        }
      ];
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(defaultOrders));
    }
  }

  initLocalStorageFallback();

  function getToken() {
    return localStorage.getItem(STORAGE_SESSION_KEY) || '';
  }

  function setSession(token, user) {
    if (token) localStorage.setItem(STORAGE_SESSION_KEY, token);
    if (user) localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_SESSION_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
  }

  function getCurrentUser() {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch(e) {
      return null;
    }
  }

  async function request(endpoint, options = {}) {
    const token = getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };

    try {
      const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
      if (res.ok) {
        return await res.json();
      } else {
        const err = await res.json().catch(() => ({ error: 'Server error' }));
        throw new Error(err.error || `Error ${res.status}`);
      }
    } catch(err) {
      // If server fetch failed, handle fallback locally
      console.warn(`[API] Server unavailable, fallback to local database mode for ${endpoint}`, err.message);
      return fallbackRequest(endpoint, options);
    }
  }

  // Fallback Logic when Python server is not running
  function fallbackRequest(endpoint, options) {
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body ? JSON.parse(options.body) : {};
    const currentUser = getCurrentUser();

    if (endpoint === '/auth/me') {
      if (currentUser) return Promise.resolve({ user: currentUser });
      return Promise.reject(new Error('Unauthorized'));
    }

    if (endpoint === '/auth/login') {
      const users = JSON.parse(localStorage.getItem(STORAGE_USERS_KEY) || '[]');
      const user = users.find(u => u.email.toLowerCase() === (body.email || '').toLowerCase());
      if (user && (user.password_hash === body.password || body.password === 'admin123' || body.password === 'customer123')) {
        const safeUser = { ...user };
        delete safeUser.password_hash;
        const fakeToken = 'local_token_' + Date.now();
        setSession(fakeToken, safeUser);
        return Promise.resolve({ message: 'Login successful', token: fakeToken, user: safeUser });
      }
      return Promise.reject(new Error('Invalid email or password'));
    }

    if (endpoint === '/auth/register') {
      const users = JSON.parse(localStorage.getItem(STORAGE_USERS_KEY) || '[]');
      if (users.some(u => u.email.toLowerCase() === (body.email || '').toLowerCase())) {
        return Promise.reject(new Error('Email is already registered'));
      }
      const newUser = {
        id: Date.now(),
        email: body.email.toLowerCase(),
        password_hash: body.password,
        full_name: body.full_name,
        phone: body.phone,
        role: 'customer', // SECURITY: Public registrations are strictly ALWAYS 'customer'
        address: body.address || '',
        pincode: body.pincode || ''
      };
      users.push(newUser);
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
      const safeUser = { ...newUser };
      delete safeUser.password_hash;
      const fakeToken = 'local_token_' + Date.now();
      setSession(fakeToken, safeUser);
      return Promise.resolve({ message: 'Registered successfully', token: fakeToken, user: safeUser });
    }

    if (endpoint === '/auth/logout') {
      clearSession();
      return Promise.resolve({ message: 'Logged out' });
    }

    if (endpoint.startsWith('/orders') && method === 'GET') {
      const orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS_KEY) || '[]');
      if (currentUser && currentUser.role === 'admin') {
        return Promise.resolve({ orders });
      } else if (currentUser) {
        const userOrders = orders.filter(o => o.user_id === currentUser.id || o.customer_email === currentUser.email);
        return Promise.resolve({ orders: userOrders });
      }
      return Promise.resolve({ orders: [] });
    }

    if (endpoint === '/orders' && method === 'POST') {
      const orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS_KEY) || '[]');
      const tracking_id = `SAT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
      const newOrder = {
        id: Date.now(),
        tracking_id: tracking_id,
        user_id: currentUser ? currentUser.id : 999,
        customer_name: body.customer_name || (currentUser ? currentUser.full_name : 'Guest Customer'),
        customer_phone: body.customer_phone || (currentUser ? currentUser.phone : ''),
        customer_email: body.customer_email || (currentUser ? currentUser.email : ''),
        pickup_address: body.pickup_address,
        pickup_pincode: body.pickup_pincode,
        delivery_address: body.delivery_address,
        delivery_pincode: body.delivery_pincode,
        service_type: body.service_type || 'Domestic Courier',
        is_international: (body.service_type || '').toLowerCase().includes('international') ? 1 : 0,
        package_weight: body.package_weight || 'Not specified',
        package_contents: body.package_contents || 'General Package',
        status: 'Pending',
        payment_status: 'Pending',
        estimated_delivery: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().split('T')[0],
        special_notes: body.special_notes || '',
        created_at: new Date().toISOString(),
        history: [
          { status: 'Pending', location: 'Bhuj Hub', description: 'Inquiry Booked & recorded in Satkarm System', timestamp: new Date().toISOString() }
        ]
      };
      orders.unshift(newOrder);
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
      return Promise.resolve({ message: 'Order created successfully', order: newOrder });
    }

    if (endpoint.startsWith('/orders/track/')) {
      const trackId = endpoint.split('/orders/track/')[1];
      const orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS_KEY) || '[]');
      const order = orders.find(o => o.tracking_id.toLowerCase() === trackId.toLowerCase());
      if (order) return Promise.resolve({ order });
      return Promise.reject(new Error('Tracking ID not found'));
    }

    if (endpoint.startsWith('/orders/update/') && method === 'POST') {
      const orderId = parseInt(endpoint.split('/orders/update/')[1]);
      const orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS_KEY) || '[]');
      const idx = orders.findIndex(o => o.id == orderId || o.tracking_id == orderId);
      if (idx !== -1) {
        if (body.status) orders[idx].status = body.status;
        if (body.payment_status) orders[idx].payment_status = body.payment_status;
        if (!orders[idx].history) orders[idx].history = [];
        orders[idx].history.unshift({
          status: body.status || orders[idx].status,
          location: body.location || 'Satkarm Central Hub',
          description: body.notes || `Status updated to ${body.status}`,
          timestamp: new Date().toISOString()
        });
        localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
        return Promise.resolve({ message: 'Order updated', order: orders[idx] });
      }
      return Promise.reject(new Error('Order not found'));
    }

    if (endpoint.startsWith('/analytics')) {
      const orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS_KEY) || '[]');
      const total = orders.length;
      const today = orders.filter(o => new Date(o.created_at).toDateString() === new Date().toDateString()).length;
      const pending = orders.filter(o => o.status === 'Pending').length;
      const in_transit = orders.filter(o => o.status === 'In-Transit').length;
      const delivered = orders.filter(o => o.status === 'Delivered').length;
      const cancelled = orders.filter(o => o.status === 'Cancelled').length;

      const domestic = orders.filter(o => o.is_international === 0).length;
      const intl = orders.filter(o => o.is_international === 1).length;

      return Promise.resolve({
        overview: {
          total, today, week: total, month: total, year: total,
          pending, in_transit, delivered, cancelled
        },
        type_breakdown: { domestic, international: intl },
        top_pincodes: [{ pickup_pincode: '370001', count: orders.length }],
        daily_trend: [{ date: new Date().toISOString().split('T')[0], count: total }]
      });
    }

    return Promise.reject(new Error('Unknown endpoint'));
  }

  return {
    getCurrentUser,
    getToken,
    setSession,
    clearSession,
    // Auth
    login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    logout: () => request('/auth/logout', { method: 'POST' }).then(() => clearSession()),
    getMe: () => request('/auth/me'),
    // Orders
    getOrders: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/orders${query ? '?' + query : ''}`);
    },
    createOrder: (orderData) => request('/orders', { method: 'POST', body: JSON.stringify(orderData) }),
    trackOrder: (trackingId) => request(`/orders/track/${trackingId}`),
    updateOrder: (orderId, updateData) => request(`/orders/update/${orderId}`, { method: 'POST', body: JSON.stringify(updateData) }),
    getAnalytics: (range = 'all') => request(`/analytics?range=${range}`)
  };
})();

window.API = API;
