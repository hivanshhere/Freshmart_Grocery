const API_BASE = window.AppAuth?.API_BASE || (window.location.origin && /^https?:/i.test(window.location.origin)
    ? window.location.origin
    : "http://localhost:3000");

const storeId = localStorage.getItem("storeId");

if (!storeId) {
    alert("No store selected");
    window.location.href = "stores.html";
}

const container = document.getElementById("productList");
const productHomeEl = document.getElementById("productHome");
const productResultsEl = document.getElementById("productResults");
const featuredProductsEl = document.getElementById("featuredProducts");
const trendingProductsEl = document.getElementById("trendingProducts");
const bestSellerProductsEl = document.getElementById("bestSellerProducts");
const productSearchEl = document.getElementById("productSearch");
const categoryFilterEl = document.getElementById("categoryFilter");
const resultsTitleEl = document.getElementById("resultsTitle");
const resultsSummaryEl = document.getElementById("resultsSummary");

const storeInfoNameEl = document.getElementById("storeInfoName");
const storeInfoDeliveryEl = document.getElementById("storeInfoDelivery");
const storeInfoPickupEl = document.getElementById("storeInfoPickup");
const storeInfoFeeEl = document.getElementById("storeInfoFee");

const CATEGORY_NAMES = ["Fruits", "Vegetables", "Dairy", "Snacks", "Beverages"];
const CATEGORY_KEYWORDS = {
    Fruits: ["apple", "banana", "orange", "mango", "grape", "watermelon", "melon", "pineapple", "berry", "strawberry", "fruit", "kiwi", "papaya"],
    Vegetables: ["vegetable", "tomato", "potato", "onion", "carrot", "cabbage", "spinach", "broccoli", "cauliflower", "peas", "beans", "capsicum", "lettuce"],
    Dairy: ["milk", "curd", "paneer", "cheese", "butter", "cream", "yogurt", "ghee", "dairy"],
    Snacks: ["chips", "biscuit", "cookie", "namkeen", "snack", "chocolate", "cracker", "popcorn", "wafer"],
    Beverages: ["juice", "drink", "tea", "coffee", "soda", "water", "beverage", "cola", "shake"]
};

let allProducts = [];
let activeCategory = "All";

function getCartData() {
    return JSON.parse(localStorage.getItem("storeCarts")) || {};
}

function saveCartData(carts) {
    localStorage.setItem("storeCarts", JSON.stringify(carts));
}

function buildPriceText(price, quantity, unit) {
    const unitText = unit ? ` ${unit}` : "";
    return `Rs. ${price} / ${quantity}${unitText}`;
}

function buildItemKey(name, priceText) {
    return `${name}||${priceText}`;
}

function buildImageUrl(image) {
    return image ? `${API_BASE}/uploads/${encodeURIComponent(image)}` : "";
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function inferCategory(product) {
    const explicit = String(product?.category || "").trim();
    if (CATEGORY_NAMES.includes(explicit)) return explicit;

    const searchable = `${product?.name || ""} ${product?.description || ""}`.toLowerCase();
    for (const category of CATEGORY_NAMES) {
        if (CATEGORY_KEYWORDS[category].some((keyword) => searchable.includes(keyword))) {
            return category;
        }
    }
    return "Snacks";
}

function normalizeProduct(product) {
    return {
        ...product,
        category: inferCategory(product)
    };
}

function getQtyInCart(itemKey) {
    const carts = getCartData();
    const storeCart = carts[storeId];
    const items = storeCart && storeCart.items;
    if (!items || typeof items !== "object") return 0;
    const it = items[itemKey];
    return it ? (Number(it.qty) || 0) : 0;
}

function setQtyInCart(itemKey, itemPayload, nextQty) {
    const carts = getCartData();
    const selectedStoreName = localStorage.getItem("storeName") || "";
    const storeName = /^Store\s+[a-f0-9]{24}$/i.test(selectedStoreName.trim()) ? "" : selectedStoreName;

    if (!carts[storeId]) {
        carts[storeId] = { storeName, items: {} };
    } else if (storeName) {
        carts[storeId].storeName = storeName;
    }

    const items = carts[storeId].items;

    if (nextQty <= 0) {
        delete items[itemKey];
        if (Object.keys(items).length === 0) delete carts[storeId];
        saveCartData(carts);
        return;
    }

    if (!items[itemKey]) {
        items[itemKey] = { ...itemPayload, qty: 0 };
    }

    items[itemKey].qty = nextQty;
    saveCartData(carts);
}

function updateStepperUi(stepperEl, itemKey) {
    const qty = getQtyInCart(itemKey);
    const decBtn = stepperEl.querySelector("[data-action='dec']");
    const qtyEl = stepperEl.querySelector(".qty-value");

    const card = stepperEl.closest(".store-card");
    const addBtn = card.querySelector(".add-to-cart-btn");

    qtyEl.innerText = qty;
    decBtn.disabled = qty <= 0;

    if (qty <= 0) {
        stepperEl.style.display = "none";
        addBtn.style.display = "inline-block";
    } else {
        stepperEl.style.display = "inline-flex";
        addBtn.style.display = "none";
    }
}

function createProductCard(product) {
    const name = product.name;
    const quantity = product.quantity || 1;
    const unit = String(product.unit || "").trim();
    const description = String(product.description || "").trim();
    const category = inferCategory(product);
    const priceText = buildPriceText(product.price, quantity, unit);
    const itemKey = buildItemKey(name, priceText);
    const imageUrl = buildImageUrl(product.image);

    const div = document.createElement("div");
    div.classList.add("store-card", "store-card--product");

    div.innerHTML = `
        ${imageUrl ? `<img src="${imageUrl}" class="product-img" alt="${escapeHtml(name)}">` : ""}

        <div class="product-card__top">
            <span class="product-card__category">${escapeHtml(category)}</span>
            <h3 class="product-card__name">${escapeHtml(name)}</h3>
            <p class="product-card__price">${escapeHtml(priceText)}</p>
        </div>

        ${description ? `<p class="product-card__description">${escapeHtml(description)}</p>` : ""}

        <div class="product-card__actions">
            <button class="add-to-cart-btn">Add to Cart</button>

            <div class="qty-stepper">
                <button data-action="dec">-</button>
                <span class="qty-value">0</span>
                <button data-action="inc">+</button>
            </div>
        </div>
    `;

    const stepper = div.querySelector(".qty-stepper");
    const addBtn = div.querySelector(".add-to-cart-btn");
    const incBtn = div.querySelector("[data-action='inc']");
    const decBtn = div.querySelector("[data-action='dec']");

    const payload = { name, price: priceText, quantity, unit, category, image: product.image || "" };

    incBtn.onclick = () => {
        const current = getQtyInCart(itemKey);
        setQtyInCart(itemKey, payload, current + 1);
        updateStepperUi(stepper, itemKey);
    };

    addBtn.onclick = () => {
        const current = getQtyInCart(itemKey);
        setQtyInCart(itemKey, payload, Math.max(1, current + 1));
        updateStepperUi(stepper, itemKey);
    };

    decBtn.onclick = () => {
        const current = getQtyInCart(itemKey);
        setQtyInCart(itemKey, payload, current - 1);
        updateStepperUi(stepper, itemKey);
    };

    updateStepperUi(stepper, itemKey);

    return div;
}

function renderProductGrid(targetEl, products, emptyTitle, emptyText) {
    if (!targetEl) return;

    if (!products || products.length === 0) {
        targetEl.innerHTML = `<div class="store-card store-card--empty"><h2>${escapeHtml(emptyTitle)}</h2><p>${escapeHtml(emptyText)}</p></div>`;
        return;
    }

    targetEl.innerHTML = "";
    products.forEach((product) => targetEl.appendChild(createProductCard(product)));
}

function uniqueProducts(products) {
    const seen = new Set();
    return products.filter((product) => {
        const key = product.id || `${product.name}-${product.price}-${product.quantity}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function takeSectionProducts(products, startIndex) {
    if (!products.length) return [];
    const rotated = [...products.slice(startIndex), ...products.slice(0, startIndex)];
    return uniqueProducts(rotated).slice(0, 4);
}

function renderHomeSections() {
    if (!allProducts.length) {
        if (productHomeEl) productHomeEl.style.display = "block";
        renderProductGrid(featuredProductsEl, [], "No products available", "This store has not added products yet.");
        renderProductGrid(trendingProductsEl, [], "No products available", "This store has not added products yet.");
        renderProductGrid(bestSellerProductsEl, [], "No products available", "This store has not added products yet.");
        return;
    }

    const imageFirst = [...allProducts].sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));
    const premiumFirst = [...allProducts].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    const valueFirst = [...allProducts].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));

    renderProductGrid(featuredProductsEl, takeSectionProducts(imageFirst, 0), "No featured products", "Featured picks will appear here soon.");
    renderProductGrid(trendingProductsEl, takeSectionProducts(premiumFirst, 1), "No trending products", "Trending picks will appear here soon.");
    renderProductGrid(bestSellerProductsEl, takeSectionProducts(valueFirst, 2), "No best sellers", "Best-selling picks will appear here soon.");
}

function getFilteredProducts() {
    const query = String(productSearchEl?.value || "").trim().toLowerCase();

    return allProducts.filter((product) => {
        const category = inferCategory(product);
        const matchesCategory = activeCategory === "All" || category === activeCategory;
        const searchable = `${product.name || ""} ${category}`.toLowerCase();
        const matchesQuery = !query || searchable.includes(query);
        return matchesCategory && matchesQuery;
    });
}

function renderFilteredProducts() {
    if (!container) return;

    const query = String(productSearchEl?.value || "").trim();
    const hasFilter = Boolean(query) || activeCategory !== "All";
    const filtered = getFilteredProducts();

    if (productHomeEl) productHomeEl.style.display = hasFilter ? "none" : "block";
    if (productResultsEl) productResultsEl.style.display = hasFilter ? "block" : "none";

    if (!hasFilter) return;

    const categoryText = activeCategory === "All" ? "all categories" : activeCategory;
    if (resultsTitleEl) resultsTitleEl.innerText = query ? `Search results for "${query}"` : `${activeCategory} Products`;
    if (resultsSummaryEl) resultsSummaryEl.innerText = `${filtered.length} item${filtered.length === 1 ? "" : "s"} found in ${categoryText}.`;

    renderProductGrid(container, filtered, "No matching products", "Try another product name or category filter.");
}

function renderProducts(data) {
    allProducts = Array.isArray(data) ? data.map(normalizeProduct) : [];
    renderHomeSections();
    renderFilteredProducts();
}

function renderStoreInfo(store) {
    const storeName = localStorage.getItem("storeName") || store?.store_name || `Store ${storeId}`;

    if (storeInfoNameEl) storeInfoNameEl.innerText = storeName;
    if (storeInfoDeliveryEl) storeInfoDeliveryEl.innerText = `Delivery: ${store?.delivery_available ? "Available" : "Not available"}`;
    if (storeInfoPickupEl) storeInfoPickupEl.innerText = `Pickup: ${store?.pickup_available ? "Available" : "Not available"}`;

    if (storeInfoFeeEl && store?.delivery_available) {
        const fee = Number(store.delivery_charge || 0);
        const freeAbove = Number(store.min_order_free_delivery || 0);
        storeInfoFeeEl.innerText = `Delivery fee: Rs. ${fee} - Free above Rs. ${freeAbove}`;
    }
}

function bindSearchControls() {
    if (productSearchEl) {
        productSearchEl.addEventListener("input", renderFilteredProducts);
    }

    if (categoryFilterEl) {
        categoryFilterEl.addEventListener("click", (event) => {
            const button = event.target.closest("[data-category]");
            if (!button) return;

            activeCategory = button.dataset.category || "All";
            categoryFilterEl.querySelectorAll("[data-category]").forEach((btn) => {
                btn.classList.toggle("is-active", btn === button);
            });
            renderFilteredProducts();
        });
    }
}

fetch(`${API_BASE}/products/${storeId}`)
    .then(res => res.json())
    .then(renderProducts)
    .catch(() => {
        if (productHomeEl) productHomeEl.style.display = "none";
        if (productResultsEl) productResultsEl.style.display = "block";
        if (resultsTitleEl) resultsTitleEl.innerText = "Products";
        if (resultsSummaryEl) resultsSummaryEl.innerText = "";
        renderProductGrid(container, [], "Error loading products", "Please refresh the page and try again.");
    });

fetch(`${API_BASE}/store/${storeId}`)
    .then(res => res.json())
    .then(renderStoreInfo)
    .catch(() => renderStoreInfo(null));

bindSearchControls();

(async function redirectPrivilegedUsers() {
    const session = await window.AppAuth?.validateCurrentSession?.({ redirectOnFail: false });
    const role = session?.user?.role || "";
    if (role === "owner") {
        window.location.href = "owner-dashboard.html";
    } else if (role === "admin") {
        window.location.href = "admin-dashboard.html";
    }
})();
