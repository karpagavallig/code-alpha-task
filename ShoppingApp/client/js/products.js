
const API_URL = "http://localhost:5000/api/products";

window.allProducts = [];

async function fetchProducts() {
    const productList = document.getElementById("productList");

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch products");
        }

        const data = await response.json();

        window.allProducts = data.products || [];

        displayProducts(window.allProducts);

    } catch (error) {
        console.error("Product loading error:", error);

        productList.innerHTML = `
            <div class="col-12 text-center">
                <h4 class="text-danger">Unable to load products</h4>
                <p>Make sure your backend server is running.</p>
                <button class="btn btn-success" onclick="fetchProducts()">
                    Try Again
                </button>
            </div>
        `;
    }
}

function displayProducts(products) {
    const productList = document.getElementById("productList");

    if (!products || products.length === 0) {
        productList.innerHTML = `
            <div class="col-12 text-center">
                <h4>No products found</h4>
            </div>
        `;
        return;
    }

    productList.innerHTML = products.map(product => `
        <div class="col-lg-4 col-md-6">
            <div class="product-card">
                <img
                    src="${product.image || 'https://placehold.co/600x400?text=Product'}"
                    alt="${product.name}"
                    onerror="this.src='https://placehold.co/600x400?text=Product'"
                >

                <div class="product-info">
                    <p class="product-category">${product.category}</p>
                    <h5>${product.name}</h5>
                    <p>${product.description}</p>

                    <h5 class="product-price">
                        ₹${Number(product.price).toLocaleString("en-IN")}
                    </h5>

                    <p>Available Stock: ${product.stock}</p>

                    <button
                        class="add-cart-btn"
                        onclick="window.addToCart('${product._id}')"
                        ${product.stock <= 0 ? "disabled" : ""}
                    >
                        ${product.stock <= 0 ? "Out of Stock" : "Add to Cart"}
                    </button>
                </div>
            </div>
        </div>
    `).join("");
}

function searchProducts() {
    const searchValue = document.getElementById("searchInput").value.toLowerCase();

    const filteredProducts = window.allProducts.filter(product =>
        product.name.toLowerCase().includes(searchValue) ||
        product.category.toLowerCase().includes(searchValue)
    );

    displayProducts(filteredProducts);
}

document.addEventListener("DOMContentLoaded", () => {
    fetchProducts();

    document.getElementById("searchInput")
        .addEventListener("input", searchProducts);
});
