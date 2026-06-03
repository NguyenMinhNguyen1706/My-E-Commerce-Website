/**
 * ════════════════════════════════════════════════════════════
 * AUTH.JS — Quản lý trạng thái xác thực (Authentication)
 * ════════════════════════════════════════════════════════════
 * Dùng trên mọi trang để:
 * - Lưu/xóa token và thông tin user
 * - Kiểm tra trạng thái đăng nhập
 * - Cập nhật navbar theo trạng thái auth
 * - Bảo vệ các trang cần xác thực
 */

const Auth = {
  /**
   * Lưu token + thông tin user vào localStorage
   * Được gọi khi login thành công
   */
  saveSession(data) {
    localStorage.setItem('accessToken',  data.accessToken);   // Token dùng cho API calls
    localStorage.setItem('refreshToken', data.refreshToken);  // Token dùng để refresh
    localStorage.setItem('user', JSON.stringify(data.user));  // Thông tin user (id, name, role)
  },

  /**
   * Xóa toàn bộ session (logout)
   */
  clear() {
    ['accessToken', 'refreshToken', 'user'].forEach(k => localStorage.removeItem(k));
  },

  /**
   * Kiểm tra user đã đăng nhập chưa
   * → true nếu accessToken tồn tại
   */
  isLoggedIn() { return !!localStorage.getItem('accessToken'); },

  /**
   * Lấy thông tin user từ localStorage
   * → null nếu lỗi parse JSON hoặc không tồn tại
   */
  getUser() {
    try { return JSON.parse(localStorage.getItem('user')); }
    catch { return null; }
  },

  /**
   * Kiểm tra user có phải admin không
   * → true nếu role === 'admin'
   */
  isAdmin() { return this.getUser()?.role === 'admin'; },

  /**
   * Bảo vệ trang: redirect về login nếu chưa đăng nhập
   * Dùng: Auth.requireAuth() ở đầu các trang như orders.html, cart.html
   */
  requireAuth(redirectTo = '/login.html') {
    if (!this.isLoggedIn()) window.location.href = redirectTo;
  },

  /**
   * Bảo vệ trang admin: redirect về home nếu không phải admin
   * Dùng: Auth.requireAdmin() ở đầu /admin/index.html
   */
  requireAdmin(redirectTo = '/index.html') {
    if (!this.isAdmin()) window.location.href = redirectTo;
  },
};

/**
 * ════════════════════════════════════════════════════════════
 * Cập nhật navbar tùy theo trạng thái đăng nhập
 * ════════════════════════════════════════════════════════════
 * - Nếu user đã đăng nhập: hiển thị tên user + nút Đơn hàng + Đăng xuất
 * - Nếu admin: thêm nút Admin
 * - Nếu chưa đăng nhập: hiển thị Đăng nhập + Đăng ký
 * Gọi hàm này ở mọi trang sau khi DOM load xong (document.addEventListener('DOMContentLoaded'))
 */
function updateNavbarAuth() {
  const user = Auth.getUser();
  const actionsEl = document.getElementById('navbar-actions');  // Div chứa nút auth
  if (!actionsEl) return;

  if (user) {
    // User đã đăng nhập → hiển thị tên user + các nút đươi đã đăng nhập
    actionsEl.innerHTML = `
      <span style="font-size:.85rem;color:var(--c-muted)">Xin chào, <strong style="color:var(--c-text)">${user.name}</strong></span>
      ${Auth.isAdmin() ? `<a href="/admin/index.html" class="btn btn-outline btn-sm">Admin</a>` : ''}
      <a href="/orders.html" class="btn btn-ghost btn-sm">Đơn hàng</a>
      <button onclick="handleLogout()" class="btn btn-ghost btn-sm">Đăng xuất</button>
    `;
  } else {
    // User chưa đăng nhập → hiển thị nút Đăng nhập + Đăng ký
    actionsEl.innerHTML = `
      <a href="/login.html"    class="btn btn-ghost btn-sm">Đăng nhập</a>
      <a href="/register.html" class="btn btn-primary btn-sm">Đăng ký</a>
    `;
  }
}

/**
 * Xử lý logout: xóa session + redirect về home
 * Được gọi khi user click nút "Đăng xuất"
 */
async function handleLogout() {
  Auth.clear();                    // Xóa accessToken, refreshToken, user
  window.location.href = '/index.html';  // Quay về trang chủ
}
