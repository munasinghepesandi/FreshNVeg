import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  getCartFromStorage,
  placeOrder,
  saveCartToStorage,
} from "../services/api";
import { CartItem } from "../types/Vegetables";

const DELIVERY_FEE = 250;

export default function CartScreen() {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadCart = async () => {
    const items = await getCartFromStorage();
    setCart(items);
  };

  useFocusEffect(
    useCallback(() => {
      loadCart();
    }, [])
  );

  const updateCart = async (next: CartItem[]) => {
    setCart(next);
    await saveCartToStorage(next);
  };

  const changeQty = async (id: string, delta: number) => {
    const next = cart
      .map((item) => {
        if (item.vegetable.id !== id) return item;
        const newQty = item.quantity + delta;
        if (newQty > item.vegetable.stock) {
          Alert.alert(
            "Stock Limit",
            `Only ${item.vegetable.stock} ${item.vegetable.unit} available.`
          );
          return item;
        }
        return { ...item, quantity: newQty };
      })
      .filter((item) => item.quantity > 0);

    await updateCart(next);
  };

  const removeItem = async (id: string) => {
    await updateCart(cart.filter((item) => item.vegetable.id !== id));
  };

  const totalItemsCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + item.vegetable.price * item.quantity,
        0
      ),
    [cart]
  );

  const deliveryFee = cart.length > 0 ? DELIVERY_FEE : 0;
  const total = subtotal + deliveryFee;

  const handleCheckout = async () => {
    if (cart.length === 0) {
      Alert.alert("Empty Cart", "Please add fresh vegetables before checkout.");
      return;
    }
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      Alert.alert(
        "Missing Details",
        "Please enter your name, phone number, and delivery address."
      );
      return;
    }

    setSubmitting(true);
    try {
      const { order, fromFirestore } = await placeOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        items: cart.map((c) => ({
          vegetableId: c.vegetable.id,
          name: c.vegetable.name,
          price: c.vegetable.price,
          unit: c.vegetable.unit,
          quantity: c.quantity,
        })),
        subtotal,
        deliveryFee,
        total,
      });

      await updateCart([]);
      setCustomerName("");
      setPhone("");
      setAddress("");

      Alert.alert(
        "Order Confirmed!",
        `Order ${order.id} for Rs. ${order.total} has been placed${
          fromFirestore ? " and synced with Firestore." : ""
        }`
      );
    } catch (error) {
      Alert.alert(
        "Order Error",
        error instanceof Error
          ? error.message
          : "Could not place order. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-bg">
      {/* Header */}
      <View className="bg-surface-white px-4 pt-9 pb-4 border-b border-surface-border flex-row items-center justify-between">
        <View className="flex-row items-center">
          <View className="bg-mint-100 p-2 rounded-xl mr-2.5">
            <Ionicons name="cart" size={20} color="#15803D" />
          </View>
          <View>
            <Text className="text-primary-deep text-xl font-extrabold">
              My Basket
            </Text>
            <Text className="text-ink-muted text-xs">
              {totalItemsCount} {totalItemsCount === 1 ? "item" : "items"} •
              Saved with AsyncStorage
            </Text>
          </View>
        </View>

        {cart.length > 0 && (
          <View className="bg-mint-50 border border-mint-200 px-3 py-1 rounded-full">
            <Text className="text-primary-deep text-xs font-bold">
              Rs. {subtotal}
            </Text>
          </View>
        )}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
        >
          {cart.length === 0 ? (
            <View className="bg-surface-white border border-surface-border rounded-3xl p-8 items-center mt-6">
              <View className="bg-mint-50 border border-mint-200 p-4 rounded-full mb-3">
                <Ionicons name="basket-outline" size={40} color="#16A34A" />
              </View>
              <Text className="text-ink font-extrabold text-lg">
                Your basket is empty
              </Text>
              <Text className="text-ink-muted text-xs text-center mt-1.5 leading-5">
                Browse fresh vegetables from Fresh&Veg and add items to place
                your order.
              </Text>
              <TouchableOpacity
                onPress={() => router.push("/")}
                className="bg-primary active:bg-primary-dark px-5 py-3 rounded-2xl mt-5 flex-row items-center"
              >
                <Ionicons name="leaf" size={16} color="#FFFFFF" />
                <Text className="text-surface-white font-bold text-sm ml-2">
                  Explore Vegetables
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Cart Items */}
              <Text className="text-ink font-extrabold text-sm uppercase tracking-wider mb-2.5">
                Selected Produce
              </Text>

              {cart.map((item) => (
                <View
                  key={item.vegetable.id}
                  className="bg-surface-white border border-surface-border rounded-2xl p-3 mb-3 flex-row items-center"
                >
                  <Image
                    source={{ uri: item.vegetable.image }}
                    className="w-20 h-20 rounded-xl bg-mint-50"
                    resizeMode="cover"
                  />

                  <View className="flex-1 ml-3">
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 pr-2">
                        <Text
                          className="text-ink font-bold text-sm"
                          numberOfLines={1}
                        >
                          {item.vegetable.name}
                        </Text>
                        <Text className="text-ink-muted text-xs mt-0.5">
                          Rs. {item.vegetable.price} / {item.vegetable.unit}
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => removeItem(item.vegetable.id)}
                        className="bg-red-50 p-1.5 rounded-lg"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={16}
                          color="#DC2626"
                        />
                      </TouchableOpacity>
                    </View>

                    <View className="flex-row items-center justify-between mt-2.5">
                      <Text className="text-primary-dark font-extrabold text-sm">
                        Rs. {item.vegetable.price * item.quantity}
                      </Text>

                      <View className="flex-row items-center bg-surface-subtle border border-surface-border rounded-xl px-1.5 py-1">
                        <TouchableOpacity
                          onPress={() => changeQty(item.vegetable.id, -1)}
                          className="w-6 h-6 rounded-lg bg-surface-white border border-surface-border items-center justify-center"
                        >
                          <Ionicons name="remove" size={14} color="#0F172A" />
                        </TouchableOpacity>

                        <Text className="mx-3 font-extrabold text-ink text-xs">
                          {item.quantity}
                        </Text>

                        <TouchableOpacity
                          onPress={() => changeQty(item.vegetable.id, 1)}
                          className="w-6 h-6 rounded-lg bg-primary items-center justify-center"
                        >
                          <Ionicons name="add" size={14} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              ))}

              {/* Delivery Form */}
              <View className="bg-surface-white border border-surface-border rounded-2xl p-4 mt-2">
                <View className="flex-row items-center mb-3">
                  <Ionicons name="location-outline" size={18} color="#15803D" />
                  <Text className="text-ink font-extrabold text-sm ml-1.5">
                    Delivery Information
                  </Text>
                </View>

                <Text className="text-ink-muted text-xs font-semibold mb-1">
                  Full Name
                </Text>
                <TextInput
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder="Enter your name"
                  placeholderTextColor="#94A3B8"
                  className="bg-surface-subtle border border-surface-border rounded-xl px-3.5 py-2.5 text-ink text-sm mb-3"
                />

                <Text className="text-ink-muted text-xs font-semibold mb-1">
                  Mobile Number
                </Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="07X XXX XXXX"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  className="bg-surface-subtle border border-surface-border rounded-xl px-3.5 py-2.5 text-ink text-sm mb-3"
                />

                <Text className="text-ink-muted text-xs font-semibold mb-1">
                  Delivery Address
                </Text>
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  placeholder="House no, street, town"
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={2}
                  className="bg-surface-subtle border border-surface-border rounded-xl px-3.5 py-2.5 text-ink text-sm"
                />
              </View>

              {/* Bill Summary */}
              <View className="bg-mint-50 border border-mint-200 rounded-2xl p-4 mt-3.5">
                <Text className="text-primary-deep font-extrabold text-sm mb-2.5">
                  Order Summary
                </Text>

                <View className="flex-row justify-between mb-1.5">
                  <Text className="text-ink-muted text-xs font-medium">
                    Items Subtotal
                  </Text>
                  <Text className="text-ink font-bold text-xs">
                    Rs. {subtotal}
                  </Text>
                </View>

                <View className="flex-row justify-between mb-2.5">
                  <Text className="text-ink-muted text-xs font-medium">
                    Fresh Delivery Fee
                  </Text>
                  <Text className="text-ink font-bold text-xs">
                    Rs. {deliveryFee}
                  </Text>
                </View>

                <View className="border-t border-mint-200 pt-2.5 flex-row justify-between items-center">
                  <Text className="text-primary-deep font-extrabold text-base">
                    Total Payable
                  </Text>
                  <Text className="text-primary-dark font-extrabold text-lg">
                    Rs. {total}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={handleCheckout}
                  disabled={submitting}
                  className="bg-primary active:bg-primary-dark py-3.5 rounded-2xl mt-4 flex-row items-center justify-center shadow-sm"
                >
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text className="text-surface-white font-extrabold text-sm ml-2">
                    {submitting ? "Placing Order..." : "Place Order Now"}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}