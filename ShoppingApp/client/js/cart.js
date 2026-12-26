
// Get cart from browser storage
function getCart() {
    return JSON.parse(localStorage.getItem("shoppingCart")) || [];
}

// Save cart
function saveCart(cart) {
    localStorage.setItem("shoppingCart", JSON.stringify(cart));
    updateCartCount();
}

// Add product to cart
function addToCart(productId) {
    const product = allProducts.find(item => item._id === productId);

    if (!product) {
        alert("Product not found!");
        return;
    }

    if (product.stock <= 0) {
        alert("This product is out of stock!");
        return;
    }

    const cart = getCart();

    const existingItem = cart.find(item => item.productId === productId);

    if (existingItem) {
        if (existingItem.quantity >= product.stock) {
            alert("You cannot add more than the available stock!");
            return;
        }

        existingItem.quantity++;
    } else {
        cart.push({
            productId: product._id,
            name: product.name,
            price: product.price,
            image: product.image,
            stock: product.stock,
            quantity: 1
        });
    }

    saveCart(cart);

    alert(product.name + " added to cart!");
}

// Update cart count
function updateCartCount() {
    const cart = getCart();
    const count = cart.reduce((total, item) => total + item.quantity, 0);

    const cartCount = document.getElementById("cartCount");

    if (cartCount) {
        cartCount.textContent = count;
    }
}

// Display cart items
function displayCart() {
    const cartItems = document.getElementById("cartItems");
    const cartTotal = document.getElementById("cartTotal");

    if (!cartItems || !cartTotal) return;

    const cart = getCart();

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="text-center py-5">
                <h4>Your cart is empty!</h4>
                <a href="index.html#products" class="btn btn-success mt-3">
                    Continue Shopping
                </a>
            </div>
        `;

        cartTotal.textContent = "₹0";
        return;
    }

    cartItems.innerHTML = cart.map(item => `
        <div class="row align-items-center border-bottom py-3">

            <div class="col-3 col-md-2">
                <img
                    src="${item.image || 'https://placehold.co/150'}"
                    alt="${item.name}"
                    class="img-fluid rounded"
                    style="max-height:100px; object-fit:cover;"
                >
            </div>

            <div class="col-9 col-md-4">
                <h6>${item.name}</h6>
                <p class="text-success fw-bold">
                    ₹${item.price.toLocaleString("en-IN")}
                </p>
            </div>

            <div class="col-6 col-md-3">
                <button class="btn btn-outline-secondary btn-sm"
                    onclick="changeQuantity('${item.productId}', -1)">−</button>

                <span class="mx-2">${item.quantity}</span>

                <button class="btn btn-outline-secondary btn-sm"
                    onclick="changeQuantity('${item.productId}', 1)">+</button>
            </div>

            <div class="col-6 col-md-3 text-end">
                <button class="btn btn-danger btn-sm"
                    onclick="removeFromCart('${item.productId}')">
                    Remove
                </button>
            </div>

        </div>
    `).join("");

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    cartTotal.textContent = "₹" + total.toLocaleString("en-IN");
}

// Change quantity
function changeQuantity(productId, change) {
    const cart = getCart();

    const item = cart.find(item => item.productId === productId);

    if (!item) return;

    const newQuantity = item.quantity + change;

    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }

    if (newQuantity > item.stock) {
        alert("Maximum available stock reached!");
        return;
    }

    item.quantity = newQuantity;

    saveCart(cart);
    displayCart();
}

// Remove product
function removeFromCart(productId) {
    let cart = getCart();

    cart = cart.filter(item => item.productId !== productId);

    saveCart(cart);
    displayCart();
}

// Proceed to checkout with login protection
function proceedToCheckout() {
    const cart = getCart();

    if (cart.length === 0) {
        alert("Your cart is empty! Add products before checkout.");
        return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
        sessionStorage.setItem("checkoutAfterLogin", "true");
        window.location.href = "login.html";
        return;
    }

    window.location.href = "checkout.html";
}

// Initialize cart page
document.addEventListener("DOMContentLoaded", () => {
    updateCartCount();
    displayCart();
});
