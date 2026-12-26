
// Application initialization
console.log("ShopEase Application Loaded Successfully!");

// Get cart count
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem("shoppingCart")) || [];

    const cartCount = document.getElementById("cartCount");

    if (cartCount) {
        cartCount.textContent = cart.reduce(
            (total, item) => total + item.quantity,
            0
        );
    }
}

document.addEventListener("DOMContentLoaded", updateCartCount);
