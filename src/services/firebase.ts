// Import the functions you need from the SDKs you need
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyB9WnyD_-Spz1juI3_eX8gQZXw8T7DyKkc",
  authDomain: "fresh-and-veg.firebaseapp.com",
  projectId: "fresh-and-veg",
  storageBucket: "fresh-and-veg.firebasestorage.app",
  messagingSenderId: "3473005710",
  appId: "1:3473005710:web:aab21bf6a63cb6fcbe3ddf",
  measurementId: "G-YGMG8TLV0C"
};

// Initialize Firebase
const existingApp = getApps().length > 0;
const app = existingApp ? getApp() : initializeApp(firebaseConfig);

export const auth = existingApp
  ? getAuth(app)
  : initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
export const db = getFirestore(app);