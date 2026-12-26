
// Check login before allowing checkout
const checkoutToken = localStorage.getItem("token");

if (!checkoutToken) {
    sessionStorage.setItem("checkoutAfterLogin", "true");
    window.location.replace("login.html");
} else {

// Get cart from localStorage
function getCheckoutCart() {
    try {
        const cart = JSON.parse(localStorage.getItem("shoppingCart")) || [];
        return Array.isArray(cart) ? cart : [];
    } catch (error) {
        return [];
    }
}

// Format currency
function formatPrice(price) {
    return "₹" + Number(price).toLocaleString("en-IN");
}

// Safely display product names
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Calculate total
function calculateTotal(cart) {
    return cart.reduce((total, item) => {
        return total +
            (Number(item.price) || 0) *
            (Number(item.quantity) || 0);
    }, 0);
}

// Fill customer details from logged-in account
function fillCustomerDetails() {
    try {
        const user = JSON.parse(localStorage.getItem("user"));

        if (user) {
            const nameInput = document.getElementById("customerName");
            const emailInput = document.getElementById("customerEmail");

            if (nameInput && !nameInput.value) {
                nameInput.value = user.name || "";
            }

            if (emailInput && !emailInput.value) {
                emailInput.value = user.email || "";
            }
        }
    } catch (error) {
        console.error("Could not load customer details:", error);
    }
}

// Display checkout products
function displayCheckout() {

    const cart = getCheckoutCart();

    const checkoutItems = document.getElementById("checkoutItems");

    if (!checkoutItems) return;

    if (cart.length === 0) {
        alert("Your cart is empty!");
        window.location.href = "cart.html";
        return;
    }

    checkoutItems.innerHTML = cart.map(item => {

        const price = Number(item.price) || 0;
        const quantity = Number(item.quantity) || 0;

        return `
            <div class="d-flex justify-content-between align-items-center mb-3">

                <div>
                    <h6>${escapeHTML(item.name)}</h6>
                    <small class="text-muted">
                        Quantity: ${quantity}
                    </small>
                </div>

                <strong>
                    ${formatPrice(price * quantity)}
                </strong>

            </div>
        `;

    }).join("");

    const total = calculateTotal(cart);

    document.getElementById("subtotal").textContent =
        formatPrice(total);

    document.getElementById("grandTotal").textContent =
        formatPrice(total);
}

// Place order
const checkoutForm = document.getElementById("checkoutForm");

if (checkoutForm) {
    checkoutForm.addEventListener("submit", function(event) {

        event.preventDefault();

        if (!localStorage.getItem("token")) {
            sessionStorage.setItem("checkoutAfterLogin", "true");
            window.location.href = "login.html";
            return;
        }

        if (!this.reportValidity()) {
            return;
        }

        const cart = getCheckoutCart();

        if (cart.length === 0) {
            alert("Your cart is empty!");
            window.location.href = "cart.html";
            return;
        }

        const total = calculateTotal(cart);

        const selectedPayment = document.querySelector(
            'input[name="paymentMethod"]:checked'
        );

        if (!selectedPayment) {
            alert("Please select a payment method.");
            return;
        }

        const paymentMethod = selectedPayment.value;

        const order = {

            orderId: "ORD" + Date.now(),

            customer: {
                name: document.getElementById("customerName").value.trim(),
                email: document.getElementById("customerEmail").value.trim(),
                phone: document.getElementById("customerPhone").value.trim(),
                address: document.getElementById("customerAddress").value.trim(),
                city: document.getElementById("customerCity").value.trim(),
                pincode: document.getElementById("customerPincode").value.trim()
            },

            products: cart,

            subtotal: total,

            delivery: 0,

            totalAmount: total,

            paymentMethod: paymentMethod,

            status: "Pending",

            orderDate: new Date().toISOString()

        };

        // Retrieve existing orders
        let orders = [];

        try {
            orders = JSON.parse(localStorage.getItem("shopEaseOrders")) || [];

            if (!Array.isArray(orders)) {
                orders = [];
            }

        } catch (error) {
            orders = [];
        }

        // Save new order
        orders.push(order);

        localStorage.setItem("shopEaseOrders", JSON.stringify(orders));

        // Clear cart
        localStorage.removeItem("shoppingCart");

        // Hide checkout form
        this.style.display = "none";

        // Hide order summary
        const orderSummary = document.querySelector(".col-lg-5");

        if (orderSummary) {
            orderSummary.style.display = "none";
        }

        // Display confirmation
        document.getElementById("orderSuccess").style.display = "block";

        document.getElementById("orderNumber").textContent =
            "Order ID: " + order.orderId;

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    });
}

// Initialize checkout page
document.addEventListener("DOMContentLoaded", function() {
    fillCustomerDetails();
    displayCheckout();
});

}
