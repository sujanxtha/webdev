
let products = [];
let categoryChart = null;
let priceChart = null;

async function fetchProducts() {
    $("#loadingMessage").show();
    $("#errorMessage").addClass("d-none");

    $("#searchInput, #categoryFilter, #sortProducts, #resetFilters")
        .prop("disabled", true);

    try {
        const response = await axios.get(
            "https://fakestoreapi.com/products",
            {
                timeout: 15000
            }
        );

        products = response.data;

        if (!Array.isArray(products)) {
            throw new Error("Invalid product data");
        }

        populateCategories();
        filterProducts();

        $("#searchInput, #categoryFilter, #sortProducts, #resetFilters")
            .prop("disabled", false);

    } catch (error) {
        $("#errorMessage")
            .removeClass("d-none")
            .text("Failed to load products. Please refresh the page and try again.");

        console.error(error);

    } finally {
        $("#loadingMessage").hide();
    }
}

function displayProducts(productArray) {
    $("#productList").empty();

    if (productArray.length === 0) {
        $("#productList").html(`
            <div class="col-12">
                <div class="empty-state">
                    <h4>No products found</h4>
                    <p>Try a different search or reset your filters.</p>
                </div>
            </div>
        `);

        return;
    }

    productArray.forEach(function (product) {
        const column = $("<div>")
            .addClass("col-lg-3 col-md-4 col-sm-6");

        const card = $("<div>")
            .addClass("card product-card shadow-sm");

        const image = $("<img>")
            .attr("src", product.image)
            .attr("alt", product.title)
            .attr("loading", "lazy");

        const cardBody = $("<div>")
            .addClass("card-body");

        const category = $("<p>")
            .addClass("product-category")
            .text(product.category);

        const title = $("<h5>")
            .addClass("product-title")
            .text(product.title);

        const price = $("<p>")
            .addClass("product-price")
            .text("$" + Number(product.price).toFixed(2));

        const rating = $("<p>")
            .addClass("product-rating")
            .text(
                "★ " + product.rating.rate +
                " (" + product.rating.count + " reviews)"
            );

        const detailsButton = $("<button>")
            .addClass("btn btn-primary details-btn")
            .attr("data-id", product.id)
            .attr("type", "button")
            .text("View Details");

        cardBody.append(
            category,
            title,
            price,
            rating,
            detailsButton
        );

        card.append(image, cardBody);

        column.append(card);

        $("#productList").append(column);
    });
}

function updateStatistics(productArray) {
    const total = productArray.length;

    const categories = [...new Set(
        productArray.map(product => product.category)
    )];

    const totalPrice = productArray.reduce(
        (sum, product) => sum + Number(product.price), 0
    );

    const average = total > 0 ? totalPrice / total : 0;

    $("#totalProducts").text(total);
    $("#totalCategories").text(categories.length);
    $("#averagePrice").text("$" + average.toFixed(2));

    $("#resultCount").text(
        "Showing " + total + " of " + products.length + " products"
    );
}

function populateCategories() {
    const categories = [...new Set(
        products.map(product => product.category)
    )].sort();

    $("#categoryFilter").html(
        '<option value="all">All Categories</option>'
    );

    categories.forEach(function (category) {
        const categoryName =
            category.charAt(0).toUpperCase() + category.slice(1);

        $("#categoryFilter").append(
            $("<option>")
                .val(category)
                .text(categoryName)
        );
    });
}

function filterProducts() {
    const search = $("#searchInput")
        .val()
        .toLowerCase()
        .trim();

    const category = $("#categoryFilter").val();

    const sort = $("#sortProducts").val();

    let filteredProducts = products.filter(function (product) {
        const matchesSearch =
            product.title.toLowerCase().includes(search) ||
            product.description.toLowerCase().includes(search);

        const matchesCategory =
            category === "all" ||
            product.category === category;

        return matchesSearch && matchesCategory;
    });

    if (sort === "priceLow") {
        filteredProducts.sort(
            (a, b) => a.price - b.price
        );

    } else if (sort === "priceHigh") {
        filteredProducts.sort(
            (a, b) => b.price - a.price
        );

    } else if (sort === "rating") {
        filteredProducts.sort(
            (a, b) => b.rating.rate - a.rating.rate
        );
    }

    displayProducts(filteredProducts);
    updateStatistics(filteredProducts);
    updateCharts(filteredProducts);
}

function updateCharts(productArray) {
    const categories = [...new Set(
        productArray.map(product => product.category)
    )].sort();

    const productCounts = categories.map(category =>
        productArray.filter(product =>
            product.category === category
        ).length
    );

    const averagePrices = categories.map(category => {
        const items = productArray.filter(product =>
            product.category === category
        );

        const total = items.reduce(
            (sum, product) => sum + Number(product.price), 0
        );

        return Number((total / items.length).toFixed(2));
    });

    const categoryColors = {
        "men's clothing": "#2563eb",
        "women's clothing": "#8b5cf6",
        "jewelery": "#f59e0b",
        "electronics": "#14b8a6"
    };

    const colors = categories.map(category =>
        categoryColors[category] || "#64748b"
    );

    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    if (priceChart) {
        priceChart.destroy();
        priceChart = null;
    }

    if (productArray.length === 0) {
        $("#chartMessage").removeClass("d-none");
        return;
    }

    $("#chartMessage").addClass("d-none");

    categoryChart = new Chart(
        document.getElementById("categoryChart"),
        {
            type: "doughnut",

            data: {
                labels: categories,

                datasets: [{
                    data: productCounts,
                    backgroundColor: colors,
                    borderWidth: 2,
                    hoverOffset: 8
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    },

                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return context.label + ": " +
                                    context.raw + " products";
                            }
                        }
                    }
                }
            }
        }
    );

    priceChart = new Chart(
        document.getElementById("priceChart"),
        {
            type: "bar",

            data: {
                labels: categories,

                datasets: [{
                    label: "Average Price ($)",
                    data: averagePrices,
                    backgroundColor: colors,
                    borderRadius: 6
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                scales: {
                    y: {
                        beginAtZero: true,

                        ticks: {
                            callback: function (value) {
                                return "$" + value;
                            }
                        }
                    }
                },

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return "Average Price: $" +
                                    Number(context.raw).toFixed(2);
                            }
                        }
                    }
                }
            }
        }
    );
}

function showProductDetails(id) {
    const product = products.find(
        item => item.id === id
    );

    if (!product) {
        return;
    }

    $("#modalTitle").text(product.title);

    $("#modalImage")
        .attr("src", product.image)
        .attr("alt", product.title);

    $("#modalCategory").text(product.category);

    $("#modalPrice").text(
        "$" + Number(product.price).toFixed(2)
    );

    $("#modalDescription").text(product.description);

    $("#modalRating").text(
        "★ " + product.rating.rate +
        " (" + product.rating.count + " reviews)"
    );

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("productModal")
    );

    modal.show();
}

function resetFilters() {
    $("#searchInput").val("");
    $("#categoryFilter").val("all");
    $("#sortProducts").val("default");

    filterProducts();
}

$(document).ready(function () {
    fetchProducts();

    $("#searchInput").on("input", filterProducts);

    $("#categoryFilter").on("change", filterProducts);

    $("#sortProducts").on("change", filterProducts);

    $("#resetFilters").on("click", resetFilters);

    $("#productList").on("click", ".details-btn", function () {
        const id = Number($(this).data("id"));

        showProductDetails(id);
    });
});
