import AsyncStorage from "@react-native-async-storage/async-storage";
import { CartItem, Order, Vegetable } from "../types/Vegetables";
import {
  createFirestoreOrder,
  createFirestoreVegetable,
  deleteFirestoreVegetable,
  getFirestoreOrders,
  getFirestoreVegetables,
  updateFirestoreVegetable,
} from "./firestoreService";

const STORAGE_KEYS = {
  CART: "@frsh_veg_cart_v1",
  VEGETABLES: "@frsh_veg_catalog_v1",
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

// READ vegetables
export async function getVegetables(): Promise<{ data: Vegetable[]; fromFirestore: boolean }> {
  try {
    const list = await getFirestoreVegetables();
    await saveLocalVegetables(list);
    return { data: list, fromFirestore: true };
  } catch {
    const local = await getLocalVegetables();
    return { data: local, fromFirestore: false };
  }
}

// CREATE vegetable
export async function createVegetable(
  payload: Omit<Vegetable, "id">
): Promise<{ data: Vegetable; fromFirestore: boolean }> {
  const created = await createFirestoreVegetable(payload);
  const current = await getLocalVegetables();
  await saveLocalVegetables([created, ...current]);
  return { data: created, fromFirestore: true };
}

// UPDATE vegetable
export async function updateVegetable(
  id: string,
  payload: Partial<Omit<Vegetable, "id">>
): Promise<{ data: Vegetable; fromFirestore: boolean }> {
  const updated = await updateFirestoreVegetable(id, payload);
  const current = await getLocalVegetables();
  await saveLocalVegetables(
    current.map((item) => (item.id === id ? updated : item)),
  );
  return { data: updated, fromFirestore: true };
}

// DELETE vegetable
export async function deleteVegetable(
  id: string,
): Promise<{ fromFirestore: boolean }> {
  await deleteFirestoreVegetable(id);
  const current = await getLocalVegetables();
  await saveLocalVegetables(current.filter((item) => item.id !== id));
  return { fromFirestore: true };
}

// READ orders
export async function getOrders(): Promise<Order[]> {
  return getFirestoreOrders();
}

// CREATE order
export async function placeOrder(
  orderPayload: Omit<Order, "id" | "createdAt">
): Promise<{ order: Order; fromFirestore: boolean }> {
  const order = await createFirestoreOrder(orderPayload);
  return { order, fromFirestore: true };
}