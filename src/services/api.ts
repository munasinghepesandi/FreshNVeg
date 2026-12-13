import AsyncStorage from "@react-native-async-storage/async-storage";
import { CartItem, Order, Vegetable } from "../types/Vegetables";


export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";

const STORAGE_KEYS = {
  CART: "@frsh_veg_cart_v1",
  VEGETABLES: "@frsh_veg_catalog_v1",
  ORDERS: "@frsh_veg_orders_v1",
};

export const INITIAL_VEGETABLES: Vegetable[] = [
  {
    id: "veg-1",
    name: "Fresh Carrot",
    category: "Root Veg",
    price: 420,
    unit: "1kg",
    stock: 25,
    image: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=600&q=80",
    description: "Crisp, sweet farm-fresh carrots harvested daily for salads, soups, and stir-fries.",
  },
  {
    id: "veg-2",
    name: "Gotukola Bundle",
    category: "Leafy Greens",
    price: 120,
    unit: "bunch",
    stock: 40,
    image: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=600&q=80",
    description: "Tender green Gotukola leaves packed with nutrients, ideal for sambol and porridges.",
  },
  {
    id: "veg-3",
    name: "Vine Tomatoes",
    category: "Cooking Essentials",
    price: 360,
    unit: "500g",
    stock: 30,
    image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80",
    description: "Juicy, ripe red tomatoes picked fresh for curries, sauces, and everyday cooking.",
  },
  {
    id: "veg-4",
    name: "Green Beans",
    category: "Pods & Beans",
    price: 290,
    unit: "500g",
    stock: 20,
    image: "https://images.unsplash.com/photo-1567375698348-5d9d5ae99de0?auto=format&fit=crop&w=600&q=80",
    description: "Snappy, tender green beans that stay vibrant and crunchy after cooking.",
  },
  {
    id: "veg-5",
    name: "Red Onions",
    category: "Cooking Essentials",
    price: 480,
    unit: "1kg",
    stock: 35,
    image: "https://images.unsplash.com/photo-1618512498012-54275e41990f?auto=format&fit=crop&w=600&q=80",
    description: "Flavorful red onions essential for tempering, curries, and daily kitchen prep.",
  },
  {
    id: "veg-6",
    name: "Green Bell Pepper",
    category: "Cooking Essentials",
    price: 340,
    unit: "500g",
    stock: 18,
    image: "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=600&q=80",
    description: "Crunchy sweet green capsicum great for fried rice, noodles, and roasted dishes.",
  },
];

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 3500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(id);
  }
}

export async function getCartFromStorage(): Promise<CartItem[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.CART);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveCartToStorage(cart: CartItem[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
}

async function getLocalVegetables(): Promise<Vegetable[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.VEGETABLES);
  if (raw) {
    return JSON.parse(raw);
  }
  await AsyncStorage.setItem(STORAGE_KEYS.VEGETABLES, JSON.stringify(INITIAL_VEGETABLES));
  return INITIAL_VEGETABLES;
}

async function saveLocalVegetables(items: Vegetable[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.VEGETABLES, JSON.stringify(items));
}

async function getLocalOrders(): Promise<Order[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.ORDERS);
  return raw ? JSON.parse(raw) : [];
}

async function saveLocalOrders(orders: Order[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
}

// READ vegetables
export async function getVegetables(): Promise<{ data: Vegetable[]; fromBackend: boolean }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/vegetables`);
    const list: Vegetable[] = Array.isArray(res) ? res : res.data || [];
    await saveLocalVegetables(list);
    return { data: list, fromBackend: true };
  } catch {
    const local = await getLocalVegetables();
    return { data: local, fromBackend: false };
  }
}

// CREATE vegetable
export async function createVegetable(
  payload: Omit<Vegetable, "id">
): Promise<{ data: Vegetable; fromBackend: boolean }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/vegetables`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const created: Vegetable = res.data || res;
    const current = await getLocalVegetables();
    await saveLocalVegetables([created, ...current]);
    return { data: created, fromBackend: true };
  } catch {
    const created: Vegetable = { ...payload, id: `veg-${Date.now()}` };
    const current = await getLocalVegetables();
    const updated = [created, ...current];
    await saveLocalVegetables(updated);
    return { data: created, fromBackend: false };
  }
}

// UPDATE vegetable
export async function updateVegetable(
  id: string,
  payload: Partial<Omit<Vegetable, "id">>
): Promise<{ data: Vegetable; fromBackend: boolean }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/vegetables/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const updatedItem: Vegetable = res.data || res;
    const current = await getLocalVegetables();
    await saveLocalVegetables(
      current.map((item) => (item.id === id ? { ...item, ...updatedItem } : item))
    );
    return { data: updatedItem, fromBackend: true };
  } catch {
    const current = await getLocalVegetables();
    let resultItem: Vegetable | null = null;
    const next = current.map((item) => {
      if (item.id === id) {
        resultItem = { ...item, ...payload };
        return resultItem;
      }
      return item;
    });
    await saveLocalVegetables(next);
    if (!resultItem) throw new Error("Vegetable not found");
    return { data: resultItem, fromBackend: false };
  }
}

// DELETE vegetable
export async function deleteVegetable(id: string): Promise<{ fromBackend: boolean }> {
  try {
    await fetchWithTimeout(`${API_BASE_URL}/vegetables/${id}`, {
      method: "DELETE",
    });
    const current = await getLocalVegetables();
    await saveLocalVegetables(current.filter((item) => item.id !== id));
    return { fromBackend: true };
  } catch {
    const current = await getLocalVegetables();
    await saveLocalVegetables(current.filter((item) => item.id !== id));
    return { fromBackend: false };
  }
}

// READ orders
export async function getOrders(): Promise<Order[]> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/orders`);
    const list: Order[] = Array.isArray(res) ? res : res.data || [];
    await saveLocalOrders(list);
    return list;
  } catch {
    return getLocalOrders();
  }
}

// CREATE order
export async function placeOrder(
  orderPayload: Omit<Order, "id" | "createdAt">
): Promise<{ order: Order; fromBackend: boolean }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderPayload),
    });
    const created: Order = res.data || res;
    const existing = await getLocalOrders();
    await saveLocalOrders([created, ...existing]);
    return { order: created, fromBackend: true };
  } catch {
    const created: Order = {
      ...orderPayload,
      id: `ORD-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toLocaleString(),
    };
    const existing = await getLocalOrders();
    await saveLocalOrders([created, ...existing]);
    return { order: created, fromBackend: false };
  }
}