from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing

# Mock database - In production, use real database like PostgreSQL, MongoDB
products_db = [
    {
        "id": 1,
        "name": "Wireless Headphones",
        "price": 79.99,
        "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
        "category": "Electronics",
        "description": "High-quality wireless headphones with noise cancellation"
    },
    {
        "id": 2,
        "name": "Smart Watch",
        "price": 199.99,
        "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
        "category": "Electronics",
        "description": "Track your fitness and stay connected"
    },
    {
        "id": 3,
        "name": "Running Shoes",
        "price": 89.99,
        "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
        "category": "Sports",
        "description": "Comfortable running shoes for all terrains"
    },
    {
        "id": 4,
        "name": "Coffee Maker",
        "price": 129.99,
        "image": "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400",
        "category": "Home",
        "description": "Brew perfect coffee every morning"
    }
]

cart = []  # In-memory cart (use Redis/Database in production)

# ============ API ROUTES ============

@app.route('/')
def home():
    return "E-commerce API is running! Visit index.html for the frontend."

# GET all products
@app.route('/api/products', methods=['GET'])
def get_products():
    category = request.args.get('category')
    search = request.args.get('search')
    
    filtered_products = products_db
    
    if category:
        filtered_products = [p for p in filtered_products if p['category'] == category]
    
    if search:
        filtered_products = [p for p in filtered_products 
                           if search.lower() in p['name'].lower()]
    
    return jsonify({
        "success": True,
        "count": len(filtered_products),
        "products": filtered_products
    })

# GET single product
@app.route('/api/products/<int:product_id>', methods=['GET'])
def get_product(product_id):
    product = next((p for p in products_db if p['id'] == product_id), None)
    if product:
        return jsonify({"success": True, "product": product})
    return jsonify({"success": False, "error": "Product not found"}), 404

# GET cart
@app.route('/api/cart', methods=['GET'])
def get_cart():
    total = sum(item['price'] * item['quantity'] for item in cart)
    return jsonify({
        "success": True,
        "cart": cart,
        "total": round(total, 2),
        "item_count": sum(item['quantity'] for item in cart)
    })

# ADD to cart
@app.route('/api/cart', methods=['POST'])
def add_to_cart():
    data = request.get_json()
    product_id = data.get('product_id')
    quantity = data.get('quantity', 1)
    
    product = next((p for p in products_db if p['id'] == product_id), None)
    if not product:
        return jsonify({"success": False, "error": "Product not found"}), 404
    
    # Check if already in cart
    existing_item = next((item for item in cart if item['id'] == product_id), None)
    if existing_item:
        existing_item['quantity'] += quantity
    else:
        cart.append({
            "id": product['id'],
            "name": product['name'],
            "price": product['price'],
            "image": product['image'],
            "quantity": quantity
        })
    
    return jsonify({
        "success": True,
        "message": f"Added {product['name']} to cart",
        "cart": cart
    })

# REMOVE from cart
@app.route('/api/cart/<int:product_id>', methods=['DELETE'])
def remove_from_cart(product_id):
    global cart
    cart = [item for item in cart if item['id'] != product_id]
    return jsonify({"success": True, "message": "Item removed", "cart": cart})

# CHECKOUT (mock)
@app.route('/api/checkout', methods=['POST'])
def checkout():
    global cart
    if not cart:
        return jsonify({"success": False, "error": "Cart is empty"}), 400
    
    total = sum(item['price'] * item['quantity'] for item in cart)
    order = {
        "order_id": 1001,
        "items": cart.copy(),
        "total": round(total, 2),
        "status": "confirmed"
    }
    cart = []  # Clear cart
    return jsonify({
        "success": True,
        "message": "Order placed successfully!",
        "order": order
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)