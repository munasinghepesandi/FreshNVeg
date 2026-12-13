import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import VegetableCard from "../components/VegetableCard";
import {
  getCartFromStorage,
  getVegetables,
  saveCartToStorage,
} from "../services/api";
import { CartItem, Vegetable } from "../types/Vegetables";

const CATEGORIES = [
  "All",
  "Leafy Greens",
  "Root Veg",
  "Cooking Essentials",
  "Pods & Beans",
];

export default function HomeScreen() {
  const router = useRouter();
  const [vegetables, setVegetables] = useState<Vegetable[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [setBackendConnected] = useState(false);

  const loadData = async () => {
    try {
      const [vegRes, storedCart] = await Promise.all([
        getVegetables(),
        getCartFromStorage(),
      ]);
      setVegetables(vegRes.data);

      setCart(storedCart);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, []),
  );

  const handleAddToCart = async (veg: Vegetable) => {
    const existingIndex = cart.findIndex((c) => c.vegetable.id === veg.id);
    let updated: CartItem[];

    if (existingIndex >= 0) {
      const currentQty = cart[existingIndex].quantity;
      if (currentQty >= veg.stock) {
        Alert.alert(
          "Stock Limit",
          `Only ${veg.stock} ${veg.unit} available in stock.`,
        );
        return;
      }
      updated = cart.map((c, idx) =>
        idx === existingIndex ? { ...c, quantity: c.quantity + 1 } : c,
      );
    } else {
      updated = [...cart, { vegetable: veg, quantity: 1 }];
    }

    setCart(updated);
    await saveCartToStorage(updated);
    Alert.alert("Added to Cart", `${veg.name} added to your shopping cart.`);
  };

  const filteredVegetables = useMemo(() => {
    return vegetables.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const matchesQuery =
        item.name.toLowerCase().includes(search.trim().toLowerCase()) ||
        item.category.toLowerCase().includes(search.trim().toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [vegetables, selectedCategory, search]);

  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  return (
    <SafeAreaView className="flex-1 bg-green-700">
      {/* Top Bar */}
      <View className="px-4 pt-9 pb-4 border-b">
        <View className="flex-row items-center justify-between">
          <View>
            <View className="flex-row items-center">
              <View className="p-2 mr-2">
                <Ionicons name="leaf" size={20} color="white" />
              </View>
              <View>
                <Text className="text-white text-2xl font-extrabold leading-6">
                  Fresh&Veg
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => router.push("/cart")}
            className="bg-gray-800 px-3.5 py-2.5 rounded-2xl flex-row items-center shadow-sm"
          >
            <Ionicons name="cart" size={18} color="#FFFFFF" />
            <Text className="text-surface-white font-extrabold text-sm ml-1.5">
              {totalCartCount}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View className="flex-row items-center bg-gray-300 border border-surface-border rounded-2xl px-3.5 mt-3.5">
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search carrots, gotukola, tomatoes..."
            placeholderTextColor="#94A3B8"
            className="flex-1 py-2.5 px-2.5 text-ink text-sm"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-3"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                onPress={() => setSelectedCategory(category)}
                className={`mr-2 px-3.5 py-1.5 rounded-full border ${
                  active
                    ? "bg-primary border-primary"
                    : "bg-mint-50 border-mint-200"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    active ? "text-surface-white" : "text-primary-deep"
                  }`}
                >
                  {category}
                </Text>
                
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      
              
            

      <View className="flex-1 bg-white">
        {/* Vegetable List */}
        
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#16A34A" />
            <Text className="mt-2 text-sm text-ink">
              Loading fresh produce...
            </Text>
            
          </View>
          
        ) : (
          <FlatList
            data={filteredVegetables}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 0,
              paddingBottom: 28,
              justifyContent: "flex-start",
            }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  loadData();
                }}
                tintColor="#16A34A"
              />
            }
            ListHeaderComponent={
              <View
                className="mb-3 overflow-hidden bg-white"
                style={{ marginHorizontal: -16 }}
              >
                <Image
                  source={require("../../assets/images/cver.png")}
                  resizeMode="contain"
                  style={{ width: "95%", alignSelf: "center", marginTop: -160, marginBottom: -150 }}
                />
              </View>
            }
            renderItem={({ item }) => (
              <VegetableCard
                item={item}
                onPress={() =>
                  router.push({
                    pathname: "/vegetables/[id]",
                    params: { id: item.id },
                  })
                }
                onAddToCart={() => handleAddToCart(item)}
              />
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
