import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  getCartFromStorage,
  getVegetables,
  saveCartToStorage,
} from "../../services/api";
import { CartItem, Vegetable } from "../../types/Vegetables";

export default function VegetableDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [vegetable, setVegetable] = useState<Vegetable | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItem = async () => {
      try {
        const res = await getVegetables();
        const found = res.data.find((v) => v.id === id) || null;
        setVegetable(found);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [id]);

  const handleAddToCart = async () => {
    if (!vegetable) return;
    if (vegetable.stock <= 0) {
      Alert.alert("Out of Stock", "This vegetable is currently out of stock.");
      return;
    }

    const cart: CartItem[] = await getCartFromStorage();
    const index = cart.findIndex((c) => c.vegetable.id === vegetable.id);
    let updated: CartItem[];

    if (index >= 0) {
      const nextQty = Math.min(vegetable.stock, cart[index].quantity + quantity);
      updated = cart.map((item, idx) =>
        idx === index ? { ...item, quantity: nextQty } : item
      );
    } else {
      updated = [...cart, { vegetable, quantity }];
    }

    await saveCartToStorage(updated);
    Alert.alert("Added to Cart", `${quantity} x ${vegetable.name} added to cart.`, [
      { text: "Continue Shopping", onPress: () => router.back() },
      { text: "Go to Cart", onPress: () => router.push("/cart") },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-surface-bg items-center justify-center">
        <ActivityIndicator size="large" color="#16A34A" />
      </SafeAreaView>
    );
  }

  if (!vegetable) {
    return (
      <SafeAreaView className="flex-1 bg-surface-bg items-center justify-center p-6">
        <Text className="text-ink font-bold text-lg">Vegetable not found</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="mt-4 bg-primary px-5 py-2.5 rounded-xl"
        >
          <Text className="text-surface-white font-bold">Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface-bg">
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }}>
        <View className="relative">
          <Image
            source={{ uri: vegetable.image }}
            className="w-full h-72 bg-mint-50"
            resizeMode="cover"
          />
          <TouchableOpacity
            onPress={() => router.back()}
            className="absolute top-4 left-4 bg-surface-white/95 p-2.5 rounded-full shadow"
          >
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>
        </View>

        <View className="bg-surface-white -mt-4 rounded-t-3xl p-5 border-t border-surface-border">
          <View className="flex-row items-center justify-between">
            <View className="bg-mint-100 px-3 py-1 rounded-full">
              <Text className="text-primary-deep text-xs font-bold">
                {vegetable.category}
              </Text>
            </View>
            <Text className="text-fresh-success text-xs font-bold">
              Available Stock: {vegetable.stock} {vegetable.unit}
            </Text>
          </View>

          <Text className="text-ink text-2xl font-extrabold mt-3">
            {vegetable.name}
          </Text>

          <View className="flex-row items-baseline mt-1">
            <Text className="text-primary-dark text-2xl font-extrabold">
              Rs. {vegetable.price}
            </Text>
            <Text className="text-ink-muted text-sm ml-1.5">/ {vegetable.unit}</Text>
          </View>

          <Text className="text-ink font-bold text-sm mt-5 mb-1.5">
            About this produce
          </Text>
          <Text className="text-ink-muted text-sm leading-6">
            {vegetable.description}
          </Text>

          {/* Quantity Selector */}
          <View className="flex-row items-center justify-between mt-6 bg-surface-subtle p-3.5 rounded-2xl border border-surface-border">
            <Text className="text-ink font-bold text-sm">Select Quantity</Text>
            <View className="flex-row items-center">
              <TouchableOpacity
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-9 h-9 rounded-xl bg-surface-white border border-surface-border items-center justify-center"
              >
                <Ionicons name="remove" size={18} color="#0F172A" />
              </TouchableOpacity>
              <Text className="mx-4 text-ink font-extrabold text-base">
                {quantity}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  setQuantity((q) => Math.min(Math.max(1, vegetable.stock), q + 1))
                }
                className="w-9 h-9 rounded-xl bg-primary items-center justify-center"
              >
                <Ionicons name="add" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Add to Cart Bar */}
      <View className="absolute bottom-0 left-0 right-0 bg-surface-white px-5 py-3.5 border-t border-surface-border flex-row items-center justify-between">
        <View>
          <Text className="text-ink-muted text-xs">Total Price</Text>
          <Text className="text-primary-dark text-xl font-extrabold">
            Rs. {vegetable.price * quantity}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleAddToCart}
          className="bg-primary active:bg-primary-dark px-6 py-3.5 rounded-2xl flex-row items-center"
        >
          <Ionicons name="cart" size={18} color="#FFFFFF" />
          <Text className="text-surface-white font-bold text-sm ml-2">
            Add to Cart
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}