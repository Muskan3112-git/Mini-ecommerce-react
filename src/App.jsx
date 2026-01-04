import { useEffect, useMemo, useReducer, useState } from "react";

// ---------------- Cart Reducer ----------------
function cartReducer(state, action) {
  switch (action.type) {
    case "ADD": {
      const existing = state[action.product.id];
      const qty = existing ? existing.qty + 1 : 1;
      if (qty > action.product.stock) return state;
      return {
        ...state,
        [action.product.id]: { product: action.product, qty },
      };
    }

    case "REMOVE": {
      const copy = { ...state };
      delete copy[action.id];
      return copy;
    }

    case "UPDATE": {
      if (action.qty < 1 || action.qty > action.product.stock) return state;
      return {
        ...state,
        [action.product.id]: {
          product: action.product,
          qty: action.qty,
        },
      };
    }

    default:
      return state;
  }
}

// ---------------- Product Card ----------------
function ProductCard({ product, onAdd }) {
  return (
    <div className="card">
      <h4>{product.name}</h4>
      <p>₹ {product.price}</p>
      <p>{product.category}</p>
      <p className={product.stock ? "in" : "out"}>
        {product.stock ? "In Stock" : "Out of Stock"}
      </p>
      <button disabled={!product.stock} onClick={() => onAdd(product)}>
        Add to Cart
      </button>
    </div>
  );
}

// ---------------- Cart ----------------
function Cart({ cart, dispatch }) {
  const items = Object.values(cart);

  if (items.length === 0) {
    return <p>🛒 Cart is empty</p>;
  }

  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = items.reduce(
    (sum, i) => sum + i.qty * i.product.price,
    0
  );

  return (
    <div>
      <h3>Cart</h3>
      {items.map(({ product, qty }) => (
        <div key={product.id} className="cart-row">
          <span>{product.name}</span>
          <input
            type="number"
            min="1"
            max={product.stock}
            value={qty}
            onChange={(e) =>
              dispatch({
                type: "UPDATE",
                product,
                qty: Number(e.target.value),
              })
            }
          />
          <button onClick={() => dispatch({ type: "REMOVE", id: product.id })}>
            ❌
          </button>
        </div>
      ))}
      <hr />
      <p>Total Items: {totalItems}</p>
      <p>Total Price: ₹ {totalPrice}</p>
    </div>
  );
}

// ---------------- App ----------------
export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cart, dispatch] = useReducer(cartReducer, {}, () => {
    const saved = localStorage.getItem("cart");
    return saved ? JSON.parse(saved) : {};
  });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("");

  // -------- Fetch API --------
  useEffect(() => {
    async function fetchProducts() {
      try {
        const res = await fetch("https://fakestoreapi.com/products");
        const data = await res.json();

        const mapped = data.slice(0, 16).map((item) => ({
          id: item.id,
          name: item.title,
          price: Math.round(item.price),
          category: item.category,
          stock: Math.floor(Math.random() * 5), // mocked stock
        }));

        setProducts(mapped);
      } catch (error) {
        console.error("Error fetching products", error);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // -------- Persist Cart --------
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  // -------- Filters --------
  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (search) {
      list = list.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (category !== "all") {
      list = list.filter((p) => p.category === category);
    }

    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);

    return list;
  }, [products, search, category, sort]);

  return (
    <div className="app">
      <h2>Mini E-Commerce</h2>

      {/* Filters */}
      <div className="filters">
        <input
          placeholder="Search products"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All</option>
          <option value="electronics">Electronics</option>
          <option value="clothing">Clothing</option>
          <option value="books">Books</option>
          <option value="home">Home</option>
        </select>

        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">Sort</option>
          <option value="low">Low → High</option>
          <option value="high">High → Low</option>
        </select>

        <button
          onClick={() => {
            setSearch("");
            setCategory("all");
            setSort("");
          }}
        >
          Clear Filters
        </button>
      </div>

      {/* Products */}
      {loading && <p>Loading products...</p>}

      {!loading && filteredProducts.length === 0 ? (
        <p>No products found</p>
      ) : (
        <div className="grid">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={(p) => dispatch({ type: "ADD", product: p })}
            />
          ))}
        </div>
      )}

      {/* Cart */}
      <Cart cart={cart} dispatch={dispatch} />
    </div>
  );
}