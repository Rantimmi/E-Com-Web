// ===== CONFIGURATION =====
const API_URL = 'http://localhost:5000/api';  // Flask backend URL

// ===== STATE MANAGEMENT =====
let currentCategory = 'all';
let cart = [];

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    loadCart();
    
    // Search input enter key
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchProducts();
    });
});

// ===== API COMMUNICATION FUNCTIONS =====

/**
 * Fetch products from Flask backend
 * Connects to: app.py -> @app.route('/api/products')
 */
async function loadProducts(category = 'all', search = '') {
    try {
        let url = `${API_URL}/products`;
        const params = new URLSearchParams();
        
        if (category !== 'all') params.append('category', category);
        if (search) params.append('search', search);
        
        if (params.toString()) url += '?' + params.toString();
        
        // Fetch data from Python backend
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            displayProducts(data.products);
        }
    } catch (error) {
        console.error('Error loading products:', error);
        showToast('Failed to load products', 'error');
    }
}

/**
 * Fetch cart from Flask backend
 * Connects to: app.py -> @app.route('/api/cart')
 */
async function loadCart() {
    try {
        const response = await fetch(`${API_URL}/cart`);
        const data = await response.json();
        
        if (data.success) {
            cart = data.cart;
            updateCartUI(data);
        }
    } catch (error) {
        console.error('Error loading cart:', error);
    }
}

/**
 * Add item to cart
 * Connects to: app.py -> @app.route('/api/cart', methods=['POST'])
 */
async function addToCart(productId) {
    try {
        const response = await fetch(`${API_URL}/cart`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                product_id: productId,
                quantity: 1
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            cart = data.cart;
            updateCartCount();
            showToast(data.message, 'success');
            
            // Refresh cart if sidebar is open
            if (document.getElementById('cartSidebar').classList.contains('open')) {
                loadCart();
            }
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        showToast('Failed to add item', 'error');
    }
}

/**
 * Remove item from cart
 * Connects to: app.py -> @app.route('/api/cart/<int:product_id>', methods=['DELETE'])
 */
async function removeFromCart(productId) {
    try {
        const response = await fetch(`${API_URL}/cart/${productId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            cart = data.cart;
            loadCart(); // Refresh cart display
            showToast('Item removed', 'success');
        }
    } catch (error) {
        console.error('Error removing from cart:', error);
    }
}

/**
 * Checkout
 * Connects to: app.py -> @app.route('/api/checkout', methods=['POST'])
 */
async function checkout() {
    if (cart.length === 0) {
        showToast('Your cart is empty!', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/checkout`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            cart = [];
            updateCartCount();
            toggleCart();
            showToast(`Order #${data.order.order_id} confirmed!`, 'success');
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        console.error('Checkout error:', error);
        showToast('Checkout failed', 'error');
    }
}

// ===== UI FUNCTIONS =====

function displayProducts(products) {
    const grid = document.getElementById('productsGrid');
    
    if (products.length === 0) {
        grid.innerHTML = '<div class="loading">No products found</div>';
        return;
    }
    
    grid.innerHTML = products.map(product => `
        <div class="product-card">
            <img src="${product.image}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <div class="product-category">${product.category}</div>
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-footer">
                    <span class="product-price">$${product.price}</span>
                    <button class="add-to-cart" onclick="addToCart(${product.id})">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function updateCartUI(data) {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    const cartCount = document.getElementById('cartCount');
    
    // Update total and count
    cartTotal.textContent = `$${data.total.toFixed(2)}`;
    cartCount.textContent = data.item_count;
    
    // Update items list
    if (data.cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-basket"></i>
                <p>Your cart is empty</p>
            </div>
        `;
    } else {
        cartItems.innerHTML = data.cart.map(item => `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}" class="cart-item-image">
                <div class="cart-item-details">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">$${item.price}</div>
                    <div class="cart-item-quantity">Qty: ${item.quantity}</div>
                </div>
                <button class="remove-item" onclick="removeFromCart(${item.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');
    }
}

function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartCount').textContent = count;
}

function toggleCart() {
    const sidebar = document.getElementById('cartSidebar');
    const overlay = document.getElementById('cartOverlay');
    
    sidebar.classList.toggle('open');
    overlay.classList.toggle('open');
    
    if (sidebar.classList.contains('open')) {
        loadCart();
    }
}

function filterCategory(category) {
    currentCategory = category;
    
    // Update active button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.textContent === (category === 'all' ? 'All' : category)) {
            btn.classList.add('active');
        }
    });
    
    loadProducts(category);
}

function searchProducts() {
    const search = document.getElementById('searchInput').value;
    loadProducts(currentCategory, search);
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}