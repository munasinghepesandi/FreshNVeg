import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  createVegetable,
  deleteVegetable,
  getOrders,
  getVegetables,
  updateVegetable,
} from "../services/api";
import { auth } from "../services/firebase";
import { hasAdminAccess } from "../services/firestoreService";
import { Order, Vegetable } from "../types/Vegetables";

type VegetableForm = {
  name: string;
  category: string;
  price: string;
  unit: string;
  stock: string;
  image: string;
  description: string;
};

const EMPTY_FORM: VegetableForm = {
  name: "",
  category: "",
  price: "",
  unit: "1kg",
  stock: "10",
  image: "",
  description: "",
};

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80";

export default function ManageScreen() {
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [vegetables, setVegetables] = useState<Vegetable[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [form, setForm] = useState<VegetableForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const authCheckSequence = useRef(0);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const sequence = ++authCheckSequence.current;
      if (!user) {
        setAdminUser(null);
        setVegetables([]);
        setOrders([]);
        setLoading(false);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      setLoading(true);
      void hasAdminAccess(user.uid)
        .then((isAdmin) => {
          if (!mounted || sequence !== authCheckSequence.current) return;
          if (!isAdmin) {
            setAdminUser(null);
            setErrorMessage(
              "This account is not listed as an administrator in Firestore.",
            );
            void signOut(auth).catch((error: unknown) => {
              setErrorMessage(
                error instanceof Error
                  ? error.message
                  : "Could not sign out this account.",
              );
            });
            return;
          }
          setAdminUser(user);
          setErrorMessage(null);
        })
        .catch((error: unknown) => {
          if (!mounted || sequence !== authCheckSequence.current) return;
          setAdminUser(null);
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Could not verify administrator access.",
          );
          void signOut(auth).catch((signOutError: unknown) => {
            setErrorMessage(
              signOutError instanceof Error
                ? signOutError.message
                : "Could not sign out this account.",
            );
          });
        })
        .finally(() => {
          if (mounted && sequence === authCheckSequence.current) {
            setAuthLoading(false);
          }
        });
    });

    return () => {
      mounted = false;
      authCheckSequence.current += 1;
      unsubscribe();
    };
  }, []);

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      setErrorMessage("Enter your admin email and password.");
      return;
    }

    setSigningIn(true);
    setErrorMessage(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not sign in.",
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not sign out.",
      );
    }
  };

  const loadData = useCallback(async () => {
    try {
      const [vegetableResult, orderResult] = await Promise.all([
        getVegetables(),
        getOrders(),
      ]);
      setVegetables(vegetableResult.data);
      setOrders(orderResult);
      setFirestoreConnected(vegetableResult.fromFirestore);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load store data.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!authLoading && adminUser) {
        void loadData();
      }
    }, [adminUser, authLoading, loadData]),
  );

  const updateField = (field: keyof VegetableForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrorMessage(null);
  };

  const startEditing = (vegetable: Vegetable) => {
    setEditingId(vegetable.id);
    setDeleteConfirmationId(null);
    setErrorMessage(null);
    setForm({
      name: vegetable.name,
      category: vegetable.category,
      price: String(vegetable.price),
      unit: vegetable.unit,
      stock: String(vegetable.stock),
      image: vegetable.image,
      description: vegetable.description,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrorMessage(null);
  };

  const handleSave = async () => {
    const name = form.name.trim();
    const category = form.category.trim();
    const unit = form.unit.trim();
    const price = Number(form.price);
    const stock = Number(form.stock);

    if (
      !name ||
      !category ||
      !unit ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setErrorMessage(
        "Enter a name, category, unit, a positive price, and whole-number stock.",
      );
      return;
    }

    setErrorMessage(null);
    const payload = {
      name,
      category,
      price,
      unit,
      stock,
      image: form.image.trim() || DEFAULT_IMAGE,
      description:
        form.description.trim() || "Fresh quality vegetables from Fresh&Veg.",
    };

    setSaving(true);
    try {
      const result = editingId
        ? await updateVegetable(editingId, payload)
        : await createVegetable(payload);
      cancelEditing();
      await loadData();
      setFirestoreConnected(result.fromFirestore);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not save product.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      const result = await deleteVegetable(id);
      setVegetables((current) => current.filter((item) => item.id !== id));
      setDeleteConfirmationId(null);
      setFirestoreConnected(result.fromFirestore);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not delete product.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || (adminUser && loading)) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-bg">
        <ActivityIndicator size="large" color="#16A34A" />
        <Text className="mt-2 text-sm text-ink-muted">
          {authLoading ? "Checking admin access..." : "Loading store data..."}
        </Text>
      </SafeAreaView>
    );
  }

  if (!adminUser) {
    return (
      <SafeAreaView className="flex-1 bg-surface-bg">
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: 20,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-md self-center rounded-3xl border border-surface-border bg-surface-white p-5">
            <View className="mb-4 h-12 w-12 items-center justify-center rounded-2xl bg-mint-100">
              <Ionicons name="lock-closed" size={22} color="#15803D" />
            </View>
            <Text className="text-2xl font-extrabold text-primary-deep">
              Admin sign in
            </Text>
            <Text className="mb-5 mt-1 text-sm text-ink-muted">
              Sign in with an administrator account to manage products and view
              orders.
            </Text>

            {errorMessage && (
              <Text className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-fresh-danger">
                {errorMessage}
              </Text>
            )}

            <Text className="mb-1 text-xs font-semibold text-ink-muted">
              Email
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="admin@example.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              className="mb-3 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
            />
            <Text className="mb-1 text-xs font-semibold text-ink-muted">
              Password
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry
              autoComplete="current-password"
              onSubmitEditing={() => void handleSignIn()}
              className="mb-4 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
            />
            <TouchableOpacity
              onPress={() => void handleSignIn()}
              disabled={signingIn}
              className="flex-row items-center justify-center rounded-xl bg-primary px-4 py-3"
            >
              <Text className="text-sm font-bold text-white">
                {signingIn ? "Signing in..." : "Sign in"}
              </Text>
            </TouchableOpacity>
            <Text className="mt-3 text-center text-xs text-ink-muted">
              Admin accounts are created in Firebase Console.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface-bg">
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 36, paddingBottom: 36 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
            tintColor="#16A34A"
          />
        }
      >
        <View className="w-full max-w-2xl self-center">
          <View className="mb-5 flex-row items-center justify-between">
            <View>
              <Text className="text-2xl font-extrabold text-primary-deep">
                Store management
              </Text>
              <Text className="mt-1 text-sm text-ink-muted">
                Manage fresh produce and customer orders.
              </Text>
            </View>
            <View className="items-end">
              <View
                className={`rounded-full px-3 py-1 ${
                  firestoreConnected ? "bg-mint-100" : "bg-amber-100"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    firestoreConnected
                      ? "text-fresh-success"
                      : "text-amber-700"
                  }`}
                >
                  {firestoreConnected ? "Firestore connected" : "Local cache"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => void handleSignOut()}
                className="mt-2 rounded-lg px-2 py-1"
              >
                <Text className="text-xs font-bold text-primary-deep">
                  Sign out
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {errorMessage && (
            <Text className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-fresh-danger">
              {errorMessage}
            </Text>
          )}

          <View className="mb-5 rounded-2xl border border-surface-border bg-surface-white p-4">
            <Text className="mb-3 text-lg font-extrabold text-ink">
              {editingId ? "Edit vegetable" : "Add a vegetable"}
            </Text>

            <Text className="mb-1 text-xs font-semibold text-ink-muted">
              Product name
            </Text>
            <TextInput
              value={form.name}
              onChangeText={(value) => updateField("name", value)}
              placeholder="e.g. Fresh Carrot"
              className="mb-3 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
            />

            <View className="flex-row">
              <View className="mr-2 flex-1">
                <Text className="mb-1 text-xs font-semibold text-ink-muted">
                  Category
                </Text>
                <TextInput
                  value={form.category}
                  onChangeText={(value) => updateField("category", value)}
                  placeholder="Root Veg"
                  className="mb-3 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
                />
              </View>
              <View className="ml-2 flex-1">
                <Text className="mb-1 text-xs font-semibold text-ink-muted">
                  Unit
                </Text>
                <TextInput
                  value={form.unit}
                  onChangeText={(value) => updateField("unit", value)}
                  placeholder="1kg"
                  className="mb-3 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
                />
              </View>
            </View>

            <View className="flex-row">
              <View className="mr-2 flex-1">
                <Text className="mb-1 text-xs font-semibold text-ink-muted">
                  Price (Rs.)
                </Text>
                <TextInput
                  value={form.price}
                  onChangeText={(value) => updateField("price", value)}
                  placeholder="420"
                  keyboardType="decimal-pad"
                  className="mb-3 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
                />
              </View>
              <View className="ml-2 flex-1">
                <Text className="mb-1 text-xs font-semibold text-ink-muted">
                  Stock
                </Text>
                <TextInput
                  value={form.stock}
                  onChangeText={(value) => updateField("stock", value)}
                  placeholder="10"
                  keyboardType="number-pad"
                  className="mb-3 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
                />
              </View>
            </View>

            <Text className="mb-1 text-xs font-semibold text-ink-muted">
              Image URL (optional)
            </Text>
            <TextInput
              value={form.image}
              onChangeText={(value) => updateField("image", value)}
              placeholder="https://..."
              autoCapitalize="none"
              keyboardType="url"
              className="mb-3 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
            />

            <Text className="mb-1 text-xs font-semibold text-ink-muted">
              Description
            </Text>
            <TextInput
              value={form.description}
              onChangeText={(value) => updateField("description", value)}
              placeholder="Describe this fresh produce"
              multiline
              numberOfLines={3}
              className="mb-4 min-h-20 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-3 text-sm text-ink"
            />

            <View className="flex-row">
              <TouchableOpacity
                onPress={() => void handleSave()}
                disabled={saving}
                className="flex-1 flex-row items-center justify-center rounded-xl bg-primary px-4 py-3"
              >
                <Ionicons
                  name={editingId ? "save-outline" : "add-circle-outline"}
                  size={18}
                  color="#FFFFFF"
                />
                <Text className="ml-2 text-sm font-bold text-surface-white">
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Add product"}
                </Text>
              </TouchableOpacity>
              {editingId && (
                <TouchableOpacity
                  onPress={cancelEditing}
                  disabled={saving}
                  className="ml-2 items-center justify-center rounded-xl border border-surface-border px-4 py-3"
                >
                  <Text className="text-sm font-bold text-ink-muted">
                    Cancel
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <Text className="mt-2 text-xs text-ink-muted">
              Enter a name, category, unit, a positive price, and whole-number
              stock.
            </Text>
          </View>

          <View className="mb-5">
            <Text className="mb-3 text-lg font-extrabold text-ink">
              Produce ({vegetables.length})
            </Text>
            {vegetables.length === 0 ? (
              <View className="rounded-2xl border border-surface-border bg-surface-white p-5">
                <Text className="text-sm text-ink-muted">
                  No vegetables are available yet.
                </Text>
              </View>
            ) : (
              vegetables.map((vegetable) => (
                <View
                  key={vegetable.id}
                  className="mb-3 flex-row items-center rounded-2xl border border-surface-border bg-surface-white p-3"
                >
                  <View className="mr-3 h-16 w-16 overflow-hidden rounded-xl bg-mint-50">
                    <Image
                      source={{ uri: vegetable.image }}
                      className="h-full w-full"
                      resizeMode="cover"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-ink">
                      {vegetable.name}
                    </Text>
                    <Text className="mt-0.5 text-xs text-ink-muted">
                      {vegetable.category} · Rs. {vegetable.price} /{" "}
                      {vegetable.unit}
                    </Text>
                    <Text className="mt-0.5 text-xs text-ink-muted">
                      Stock: {vegetable.stock}
                    </Text>
                    {deleteConfirmationId === vegetable.id ? (
                      <View className="mt-2 flex-row items-center">
                        <Text className="mr-2 text-xs text-fresh-danger">
                          Delete this item?
                        </Text>
                        <TouchableOpacity
                          onPress={() => void handleDelete(vegetable.id)}
                          disabled={saving}
                          className="rounded-lg bg-red-600 px-2.5 py-1.5"
                        >
                          <Text className="text-xs font-bold text-white">
                            Confirm
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => setDeleteConfirmationId(null)}
                          className="ml-1 rounded-lg px-2.5 py-1.5"
                        >
                          <Text className="text-xs font-bold text-ink-muted">
                            Cancel
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View className="mt-2 flex-row">
                        <TouchableOpacity
                          onPress={() => startEditing(vegetable)}
                          className="flex-row items-center rounded-lg bg-mint-50 px-2.5 py-1.5"
                        >
                          <Ionicons
                            name="pencil-outline"
                            size={13}
                            color="#15803D"
                          />
                          <Text className="ml-1 text-xs font-bold text-primary-deep">
                            Edit
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() =>
                            setDeleteConfirmationId(vegetable.id)
                          }
                          className="ml-2 flex-row items-center rounded-lg bg-red-50 px-2.5 py-1.5"
                        >
                          <Ionicons
                            name="trash-outline"
                            size={13}
                            color="#DC2626"
                          />
                          <Text className="ml-1 text-xs font-bold text-fresh-danger">
                            Delete
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>

          <View>
            <Text className="mb-3 text-lg font-extrabold text-ink">
              Recent orders ({orders.length})
            </Text>
            {orders.length === 0 ? (
              <View className="rounded-2xl border border-surface-border bg-surface-white p-5">
                <Text className="text-sm text-ink-muted">
                  Customer orders will appear here after checkout.
                </Text>
              </View>
            ) : (
              orders.map((order) => (
                <View
                  key={order.id}
                  className="mb-3 rounded-2xl border border-surface-border bg-surface-white p-4"
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-3">
                      <Text className="text-sm font-extrabold text-ink">
                        {order.customerName}
                      </Text>
                      <Text className="mt-0.5 text-xs text-ink-muted">
                        {order.id} · {order.phone}
                      </Text>
                    </View>
                    <Text className="text-sm font-extrabold text-primary-deep">
                      Rs. {order.total}
                    </Text>
                  </View>
                  <Text className="mt-2 text-xs text-ink-muted">
                    {order.address}
                  </Text>
                  <Text className="mt-2 text-xs font-semibold text-ink">
                    {order.items
                      .map((item) => `${item.quantity} × ${item.name}`)
                      .join(", ")}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}