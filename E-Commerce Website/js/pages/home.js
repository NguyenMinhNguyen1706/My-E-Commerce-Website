/**
 * ════════════════════════════════════════════════════════════
 * HOME.JS — Logic trang chủ (index.html)
 * ════════════════════════════════════════════════════════════
 * Render: categories, featured products, new arrivals
 * Dùng MOCK data trước khi backend sẵn sàng
 */

// ── Navbar scroll effect (add shadow khi scroll down) ──────────────────────────

/**
 * Khi user scroll > 10px → thêm class 'scrolled' vào navbar
 * → CSS sẽ thêm box-shadow để làm navbar nổi bật
 */
window.addEventListener('scroll', () => {
  document.querySelector('.navbar')
    ?.classList.toggle('scrolled', window.scrollY > 10);
});

// ── RENDER FUNCTIONS ──────────────────────────────────────────────────────────

/**
 * Render product card HTML
 * Hiển thị: hình ảnh (emoji), giá, tên, nút thêm vào giỏ
 * Tham số:
 * - product: { id, name, price, oldPrice, category, icon, isNew }
 * - delay: animation delay (để tạo stagger effect)
 */
function renderProductCard(product, delay = 0) {
  // Tính % giảm giá
  const disc = calcDiscount(product.price, product.oldPrice);
  
  return `
    <article class="product-card fade-up" style="animation-delay:${delay}s"
             onclick="window.location.href='product-detail.html?id=${product.id}'">
      <div class="product-card__img">
        <!-- Emoji icon của sản phẩm -->
        <span class="product-card__img-icon">${product.icon || '📦'}</span>
        
        <!-- Badge giảm giá hoặc "Mới" -->
        ${disc ? `<span class="badge badge-accent product-card__badge">-${disc}%</span>` : ''}
        ${product.isNew && !disc ? `<span class="badge badge-green product-card__badge">Mới</span>` : ''}
      </div>
      <div class="product-card__body">
        <!-- Danh mục sản phẩm -->
        <p class="product-card__cat">${product.category}</p>
        
        <!-- Tên sản phẩm -->
        <h3 class="product-card__name">${product.name}</h3>
        
        <!-- Giá + nút thêm vào giỏ -->
        <div class="product-card__price-row">
          <div>
            <span class="product-card__price">${formatPrice(product.price)}</span>
            ${product.oldPrice ? `<span class="product-card__price-old">${formatPrice(product.oldPrice)}</span>` : ''}
          </div>
          <!-- Nút + để thêm vào giỏ (không redirect trang) -->
          <button class="product-card__add"
                  onclick="event.stopPropagation(); addToCart(${product.id})"
                  aria-label="Thêm vào giỏ hàng">+</button>
        </div>
      </div>
    </article>
  `;
}

/**
 * Render category card HTML
 * Hiển thị: icon emoji, tên danh mục, số lượng sản phẩm
 */
function renderCategoryCard(cat, delay = 0) {
  return `
    <div class="cat-card fade-up" style="animation-delay:${delay}s"
         onclick="window.location.href='products.html?category=${encodeURIComponent(cat.name)}'">
      <div class="cat-card__icon">${cat.icon}</div>
      <div class="cat-card__name">${cat.name}</div>
      <div class="cat-card__count">${cat.count} sản phẩm</div>
    </div>
  `;
}

// ── SKELETON LOADER ───────────────────────────────────────────────────────────

/**
 * Render skeleton loader (placeholder) cho loading state
 * Hiển thị hình ảnh + 3 placeholder text như phát sáng
 */
function renderSkeletonCards(count) {
  return Array.from({ length: count }, () => `
    <div class="product-card">
      <div class="product-card__img skeleton" style="aspect-ratio:1"></div>
      <div class="product-card__body">
        <div class="skeleton" style="height:12px;width:50%;margin-bottom:8px"></div>
        <div class="skeleton" style="height:16px;width:80%;margin-bottom:12px"></div>
        <div class="skeleton" style="height:20px;width:60%"></div>
      </div>
    </div>
  `).join('');
}

// ── ADD TO CART ───────────────────────────────────────────────────────────────

/**
 * Thêm sản phẩm vào giỏ hàng (local)
 * Được gọi khi user click nút + trên product card
 */
function addToCart(productId) {
  const product = MOCK.products.find(p => p.id === productId);  // Tìm sản phẩm
  if (!product) return;
  LocalCart.add(product, 1);  // Thêm vào LocalCart + hiển thị toast
}

// ── INITIALIZE PAGE ───────────────────────────────────────────────────────────

/**
 * Khởi tạo trang chủ
 * - Update navbar + cart badge
 * - Render danh mục
 * - Render featured products (skeleton → real data)
 * - Render new arrivals
 * - Render hero showcase
 */
async function initHomePage() {
  // 1. Cập nhật navbar theo auth state
  updateNavbarAuth();
  updateCartBadge();

  // 2. Render categories grid
  const catGrid = document.getElementById('categories-grid');
  if (catGrid) {
    catGrid.innerHTML = MOCK.categories
      .map((cat, i) => renderCategoryCard(cat, i * 0.05))  // Stagger: 0s, 0.05s, 0.1s, ...
      .join('');
  }

  // 3. Render featured products
  //    - Trước tiên: hiển thị skeleton (loading)
  //    - Sau đó: render real data sau 500ms
  const featuredGrid = document.getElementById('featured-grid');
  if (featuredGrid) {
    featuredGrid.innerHTML = renderSkeletonCards(8);
    
    // Simulate API delay (remove when backend ready)
    await new Promise(r => setTimeout(r, 500));
    
    // Thay skeleton bằng real products
    featuredGrid.innerHTML = MOCK.products
      .map((p, i) => renderProductCard(p, i * 0.05))
      .join('');
  }

  // 4. Render new arrivals (lọc isNew = true, lấy 4 sản phẩm)
  const newGrid = document.getElementById('new-arrivals-grid');
  if (newGrid) {
    const newProducts = MOCK.products.filter(p => p.isNew).slice(0, 4);
    newGrid.innerHTML = newProducts
      .map((p, i) => renderProductCard(p, i * 0.05))
      .join('');
  }

  // 5. Render hero showcase (mini cards ở phần banner chính)
  const heroShowcase = document.getElementById('hero-showcase');
  if (heroShowcase) {
    const showcaseItems = MOCK.products.slice(0, 4);  // Lấy 4 sản phẩm đầu
    heroShowcase.innerHTML = showcaseItems.map(p => `
      <div class="hero__mini-card"
           onclick="window.location.href='products.html?category=${encodeURIComponent(p.category)}'">
        <div class="hero__mini-icon">${p.icon}</div>
        <div class="hero__mini-name">${p.category}</div>
        <div class="hero__mini-price">${formatPrice(p.price)}</div>
      </div>
    `).join('');
  }
}

// ── RUN INIT WHEN DOM IS READY ────────────────────────────────────────────────

/**
 * Chạy initHomePage() khi DOM load xong
 */
document.addEventListener('DOMContentLoaded', initHomePage);
