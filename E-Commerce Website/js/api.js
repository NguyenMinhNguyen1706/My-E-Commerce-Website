/**
 * ════════════════════════════════════════════════════════════
 * API.JS — Service Layer (tất cả API calls)
 * ════════════════════════════════════════════════════════════
 * Lợi ích tập trung API calls:
 * - Dễ dàng đổi BASE_URL khi backend thay đổi
 * - Xử lý chung: auto-refresh token, error handling, headers
 * - Quản lý chung mock data
 */

const BASE_URL = 'http://localhost:3000/api';  // Thay đổi URL backend ở đây

// ── HELPER FUNCTIONS ─────────────────────────────────────────────────────────

/**
 * Lấy header Authorization từ accessToken nếu có
 * → { 'Authorization': 'Bearer ...' } hoặc {}
 */
function getAuthHeaders() {
  const token = localStorage.getItem('accessToken');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}

/**
 * Hàm fetch chung cho tất cả request
 * Xử lý:
 * - Tự động thêm headers (Content-Type + Authorization)
 * - Nếu 401 → thử refresh token
 * - Nếu error → throw Error
 * - Trả về JSON response
 */
async function request(method, path, body = null) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),  // Thêm token nếu có
    },
  };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE_URL}${path}`, opts);

  // ✓ Token hết hạn → thử refresh
  if (res.status === 401) {
    const refreshed = await AuthAPI.refresh();
    if (refreshed) {
      // Token mới được lưu → retry request với token mới
      opts.headers = { ...opts.headers, ...getAuthHeaders() };
      return fetch(`${BASE_URL}${path}`, opts).then(r => r.json());
    } else {
      // Refresh thất bại → logout + redirect login
      AuthAPI.logout();
      window.location.href = '/login.html';
      return;
    }
  }

  // ✗ Response error (4xx, 5xx)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  return res.json();
}

// ── AUTH API ─────────────────────────────────────────────────────────────────

/**
 * API endpoints liên quan xác thực
 */
const AuthAPI = {
  /**
   * POST /auth/register — Tạo tài khoản mới
   * Params: { email, password, name }
   */
  register: (data) => request('POST', '/auth/register', data),

  /**
   * POST /auth/login — Đăng nhập
   * Params: { email, password }
   * Return: { accessToken, refreshToken, user: { id, name, role } }
   */
  login:    (data) => request('POST', '/auth/login', data),

  /**
   * POST /auth/refresh — Lấy token mới từ refreshToken
   * Khi accessToken hết hạn, gọi hàm này để lấy token mới
   */
  async refresh() {
    const rToken = localStorage.getItem('refreshToken');
    if (!rToken) return false;
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rToken }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      localStorage.setItem('accessToken', data.accessToken);  // Cập nhật token mới
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Logout: xóa token khỏi localStorage
   */
  logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  },

  isLoggedIn() { return !!localStorage.getItem('accessToken'); },

  getUser() {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  },
};

// ── PRODUCTS API ─────────────────────────────────────────────────────────────

/**
 * API endpoints sản phẩm
 */
const ProductAPI = {
  /**
   * GET /products?page=1&limit=20&sort=...&category=...
   * Lấy danh sách sản phẩm với filter/sort
   */
  getAll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request('GET', `/products${qs ? '?' + qs : ''}`);
  },

  /** GET /products/:id — Lấy chi tiết 1 sản phẩm */
  getById:  (id)   => request('GET',  `/products/${id}`),

  /** GET /products?featured=true&limit=8 — Lấy sản phẩm nổi bật */
  getFeatured: ()  => request('GET',  '/products?featured=true&limit=8'),

  /** GET /products?sort=newest&limit=4 — Lấy sản phẩm mới nhất */
  getNewArrivals: () => request('GET', '/products?sort=newest&limit=4'),
};

// ── CART API ─────────────────────────────────────────────────────────────────

/**
 * API endpoints giỏ hàng (cần auth)
 */
const CartAPI = {
  /** GET /cart — Lấy giỏ hàng của user */
  get:    ()           => request('GET',    '/cart'),

  /** POST /cart — Thêm sản phẩm vào giỏ */
  add:    (productId, quantity) => request('POST', '/cart', { productId, quantity }),

  /** PUT /cart/:itemId — Cập nhật số lượng */
  update: (itemId, quantity)    => request('PUT',  `/cart/${itemId}`, { quantity }),

  /** DELETE /cart/:itemId — Xóa sản phẩm khỏi giỏ */
  remove: (itemId)     => request('DELETE', `/cart/${itemId}`),
};

// ── ORDERS API ────────────────────────────────────────────────────────────────

/**
 * API endpoints đơn hàng (cần auth)
 */
const OrderAPI = {
  /** POST /orders — Tạo đơn hàng mới */
  create: (data) => request('POST', '/orders', data),

  /** GET /orders — Lấy danh sách đơn hàng của user */
  getAll: ()     => request('GET',  '/orders'),

  /** GET /orders/:id — Lấy chi tiết 1 đơn hàng */
  getById: (id)  => request('GET',  `/orders/${id}`),
};

// ── ADMIN API ─────────────────────────────────────────────────────────────────

/**
 * API endpoints admin (cần admin role)
 */
const AdminAPI = {
  /** GET /admin/products — Lấy tất cả sản phẩm (admin) */
  getProducts:  ()     => request('GET',    '/admin/products'),

  /** POST /admin/products — Tạo sản phẩm mới */
  createProduct:(data) => request('POST',   '/admin/products', data),

  /** PUT /admin/products/:id — Chỉnh sửa sản phẩm */
  updateProduct:(id, data) => request('PUT',`/admin/products/${id}`, data),

  /** DELETE /admin/products/:id — Xóa sản phẩm */
  deleteProduct:(id)   => request('DELETE', `/admin/products/${id}`),

  /** GET /admin/orders — Lấy tất cả đơn hàng (admin) */
  getOrders:    ()     => request('GET',    '/admin/orders'),

  /** PUT /admin/orders/:id — Cập nhật trạng thái đơn hàng */
  updateOrder:  (id, data) => request('PUT',`/admin/orders/${id}`, data),
};

// ── MOCK DATA (dùng trước khi backend sẵn sàng) ───────────────────────────────

/**
 * Dữ liệu mock để test UI trước khi backend xong
 * Khi backend sẵn sàng → thay bằng API call thực tế
 */
const MOCK = {
  // Danh sách sản phẩm mock
  products: [
    { id: 1, name: 'Laptop ABC Pro 2024', price: 15990000, oldPrice: 18500000, category: 'Laptop',     stock: 12, featured: true,  isNew: false, icon: '💻' },
    { id: 2, name: 'Phone XYZ 15 Pro',   price: 8490000,  oldPrice: null,      category: 'Điện thoại', stock: 8,  featured: true,  isNew: true,  icon: '📱' },
    { id: 3, name: 'Tai nghe K Pro Max', price: 1290000,  oldPrice: 1590000,   category: 'Phụ kiện',  stock: 25, featured: true,  isNew: false, icon: '🎧' },
    { id: 4, name: 'Bàn phím Mech TKL',  price: 890000,   oldPrice: null,      category: 'Phụ kiện',  stock: 30, featured: true,  isNew: true,  icon: '⌨️' },
    { id: 5, name: 'Màn hình 4K 27"',    price: 6490000,  oldPrice: 7200000,   category: 'Màn hình',  stock: 6,  featured: true,  isNew: false, icon: '🖥️' },
    { id: 6, name: 'Chuột G Pro X',      price: 690000,   oldPrice: null,      category: 'Phụ kiện',  stock: 45, featured: true,  isNew: true,  icon: '🖱️' },
    { id: 7, name: 'Tablet S8 Ultra',    price: 12900000, oldPrice: 14500000,  category: 'Tablet',    stock: 4,  featured: false, isNew: true,  icon: '📟' },
    { id: 8, name: 'Đồng hồ Watch 4',   price: 3290000,  oldPrice: null,      category: 'Wearable',  stock: 15, featured: false, isNew: true,  icon: '⌚' },
  ],

  // Danh sách danh mục mock
  categories: [
    { name: 'Laptop',      icon: '💻', count: 48 },
    { name: 'Điện thoại',  icon: '📱', count: 126 },
    { name: 'Phụ kiện',    icon: '🎧', count: 312 },
    { name: 'Màn hình',    icon: '🖥️', count: 54 },
    { name: 'Wearable',    icon: '⌚', count: 33 },
  ],
};

// ── EXPORT ────────────────────────────────────────────────────────────────────
// Không cần module bundler — dùng trực tiếp trong browser thông qua <script> tags
