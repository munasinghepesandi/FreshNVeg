import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { Order, Vegetable } from "../types/Vegetables";

const VEGETABLES_COLLECTION = "vegetables";
const ORDERS_COLLECTION = "orders";
const ADMINS_COLLECTION = "admins";

export async function hasAdminAccess(uid: string): Promise<boolean> {
  const snapshot = await getDoc(doc(db, ADMINS_COLLECTION, uid));
  return snapshot.exists() && snapshot.data().role === "admin";
}

export async function getFirestoreVegetables(): Promise<Vegetable[]> {
  const snapshot = await getDocs(collection(db, VEGETABLES_COLLECTION));
  return snapshot.docs.map((item) => ({
    ...item.data(),
    id: item.id,
  })) as Vegetable[];
}

export async function createFirestoreVegetable(
  vegetable: Omit<Vegetable, "id">,
): Promise<Vegetable> {
  const reference = await addDoc(
    collection(db, VEGETABLES_COLLECTION),
    vegetable,
  );
  return { ...vegetable, id: reference.id };
}

export async function updateFirestoreVegetable(
  id: string,
  changes: Partial<Omit<Vegetable, "id">>,
): Promise<Vegetable> {
  const reference = doc(db, VEGETABLES_COLLECTION, id);
  await updateDoc(reference, changes);
  const snapshot = await getDoc(reference);
  if (!snapshot.exists()) {
    throw new Error("Vegetable not found");
  }
  return { ...snapshot.data(), id: snapshot.id } as Vegetable;
}

export async function deleteFirestoreVegetable(id: string): Promise<void> {
  const reference = doc(db, VEGETABLES_COLLECTION, id);
  const snapshot = await getDoc(reference);
  if (!snapshot.exists()) {
    throw new Error("Vegetable not found");
  }
  await deleteDoc(reference);
}

export async function getFirestoreOrders(): Promise<Order[]> {
  const ordersQuery = query(
    collection(db, ORDERS_COLLECTION),
    orderBy("createdAt", "desc"),
  );
  const snapshot = await getDocs(ordersQuery);
  return snapshot.docs.map((item) => ({
    ...item.data(),
    id: item.id,
  })) as Order[];
}

export async function createFirestoreOrder(
  order: Omit<Order, "id" | "createdAt">,
): Promise<Order> {
  const createdAt = new Date().toISOString();
  const reference = await addDoc(collection(db, ORDERS_COLLECTION), {
    ...order,
    createdAt,
  });
  return { ...order, id: reference.id, createdAt };
}