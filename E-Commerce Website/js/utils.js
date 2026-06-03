/**
 * ════════════════════════════════════════════════════════════
 * UTILS.JS — Tiện ích dùng chung (formatter, cart, toast)
 * ════════════════════════════════════════════════════════════
 */

// ── FORMAT FUNCTIONS ─────────────────────────────────────────────────────────

/**
 * Format số tiền theo tiêu chuẩn Việt Nam
 * VD: 15990000 → "15.990.000đ"
 */
function formatPrice(amount) {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}

/**
 * Tính % giảm giá
 * VD: price=8490000, oldPrice=9990000 → 15%
 */
function calcDiscount(price, oldPrice) {
  if (!oldPrice || oldPrice <= price) return null;
  return Math.round((1 - price / oldPrice) * 100);
}

/**
 * Format ngày ISO sang định dạng Việt
 * VD: "2024-05-15" → "15/05/2024"
 */
function formatDate(isoStr) {
  return new Date(isoStr).toLocaleDateString('vi-VN');
}

// ── TOAST NOTIFICATIONS ─────────────────────────────────────────────────────

/**
 * Hiển thị thông báo toast (góc dưới phải)
 * VD: showToast('Thêm vào giỏ thành công', 'success')
 * Types: 'success' | 'error' | 'info' | 'warning'
 */
function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  // Biểu tượng + màu sắc cho từng loại
  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  const colors = {
    success: 'var(--c-navy)',
    error:   '#C62828',
    info:    'var(--c-blue)',
    warning: '#E65100',
  };

  // Tạo element toast
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.background = colors[type] || colors.success;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.success}</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);

  // Tự động ẩn sau 3s với animation
  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
  }, 3000);
}

// ── CART BADGE MANAGEMENT ───────────────────────────────────────────────────

/**
 * Lấy số lượng sản phẩm trong giỏ từ localStorage
 * → tính tổng quantity của tất cả items
 */
function getCartCount() {
  try {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  } catch { return 0; }
}

/**
 * Cập nhật số trên icon giỏ hàng ở navbar
 * - Hiển thị số lượng nếu > 0
 * - Ẩn nếu = 0
 */
function updateCartBadge() {
  const badge = document.querySelector('.navbar__cart-count');
  if (!badge) return;
  const count = getCartCount();
  badge.textContent = count;
  badge.style.display = count > 0 ? 'flex' : 'none';
}

// ── LOCAL CART (trước khi có backend) ────────────────────────────────────────

/**
 * LocalCart: quản lý giỏ hàng lưu trữ trên localStorage
 * Dùng trước khi backend sẵn sàng
 */
const LocalCart = {
  /**
   * Lấy giỏ hàng từ localStorage
   * → mảng các items { id, name, price, quantity, ... }
   */
  get() {
    try { return JSON.parse(localStorage.getItem('cart') || '[]'); }
    catch { return []; }
  },

  /**
   * Lưu giỏ hàng vào localStorage + update badge
   */
  save(items) {
    localStorage.setItem('cart', JSON.stringify(items));
    updateCartBadge();  // Cập nhật số lượng trên icon
  },

  /**
   * Thêm sản phẩm vào giỏ
   * - Nếu sản phẩm đã tồn tại → tăng quantity
   * - Nếu mới → thêm mới vào giỏ
   */
  add(product, quantity = 1) {
    const items = this.get();
    const existing = items.find(i => i.id === product.id);
    if (existing) {
      existing.quantity += quantity;
    } else {
      items.push({ ...product, quantity });
    }
    this.save(items);
    showToast(`Đã thêm "${product.name}" vào giỏ hàng`);
  },

  /**
   * Xóa sản phẩm khỏi giỏ
   */
  remove(productId) {
    const items = this.get().filter(i => i.id !== productId);
    this.save(items);
  },

  /**
   * Cập nhật số lượng sản phẩm
   * - Tối thiểu = 1
   */
  update(productId, quantity) {
    const items = this.get();
    const item = items.find(i => i.id === productId);
    if (item) {
      item.quantity = Math.max(1, quantity);
      this.save(items);
    }
  },

  /**
   * Xóa toàn bộ giỏ hàng
   */
  clear() { this.save([]); },

  /**
   * Tính tổng giá tiền của giỏ hàng
   * → sum(price * quantity)
   */
  total() {
    return this.get().reduce((sum, i) => sum + i.price * i.quantity, 0);
  },
};

// ── MISC UTILITIES ───────────────────────────────────────────────────────────

/**
 * Debounce: hàm xử lý delay để tránh call quá nhiều lần
 * Dùng cho: search input, resize event, ...
 * VD: const debouncedSearch = debounce(search, 300)
 */
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Scroll to top nhanh với animation smooth
 */
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
