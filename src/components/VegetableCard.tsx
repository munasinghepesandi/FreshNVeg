import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { Vegetable } from "../types/Vegetables";

type VegetableCardProps = {
  item: Vegetable;
  onPress: () => void;
  onAddToCart: () => void;
};

export default function VegetableCard({
  item,
  onPress,
  onAddToCart,
}: VegetableCardProps) {
  return (
    <View className="mb-3 overflow-hidden rounded-2xl border border-surface-border bg-surface-white">
      <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
        <Image
          source={{ uri: item.image }}
          className="h-40 w-full bg-mint-50"
          resizeMode="cover"
        />
        <View className="p-3.5">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-2">
              <Text className="text-sm font-extrabold text-ink">
                {item.name}
              </Text>
              <Text className="mt-0.5 text-xs text-ink-muted">
                {item.category}
              </Text>
            </View>
            <Text className="text-right text-xs font-semibold text-primary-dark">
              {item.stock} {item.unit}
            </Text>
          </View>
          <Text className="mt-2 text-xs leading-5 text-ink-muted" numberOfLines={2}>
            {item.description}
          </Text>
        </View>
      </TouchableOpacity>

      <View className="flex-row items-center justify-between px-3.5 pb-3.5">
        <Text className="text-base font-extrabold text-primary-deep">
          Rs. {item.price}
          <Text className="text-xs font-medium text-ink-muted">
            {" "}
            / {item.unit}
          </Text>
        </Text>
        <TouchableOpacity
          onPress={onAddToCart}
          className="flex-row items-center rounded-xl bg-primary px-3 py-2"
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text className="ml-1 text-xs font-bold text-surface-white">
            Add
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}