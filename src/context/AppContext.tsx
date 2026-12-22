import * as Location from "expo-location";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { DEFAULT_API_BASE_URL } from "@/config/api";
import { DEFAULT_CAMPUS_CONFIG } from "@/config/campus";
import {
  clearSession,
  getAllRestaurants,
  getApiBaseUrl,
  getCampusConfig,
  getCurrentSessionUser,
  initializeDatabase,
  loginUser,
  registerUser,
  saveApiBaseUrl,
  saveCampusConfig,
} from "@/db/database";
import type {
  CampusConfig,
  CartItem,
  Coordinate,
  Food,
  Restaurant,
  RestaurantWithDistance,
  User,
} from "@/types/models";
import { enrichRestaurantsWithGIS } from "@/utils/gis";

interface AppContextValue {
  isReady: boolean;
  user: User | null;
  apiBaseUrl: string;
  serverConnected: boolean;
  campusConfig: CampusConfig;
  userLocation: Coordinate;
  locationLabel: string;
  locationSource: "gps" | "campus-default";
  isLocating: boolean;
  restaurants: RestaurantWithDistance[];
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartRestaurant: Restaurant | null;
  login: (
    email: string,
    password: string
  ) => Promise<{ user?: User; error?: string }>;
  register: (params: {
    nama: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; user?: User; error?: string }>;
  logout: () => Promise<void>;
  updateApiBaseUrl: (rawUrl: string) => Promise<string>;
  refreshGpsLocation: () => Promise<boolean>;
  updateCampusConfig: (config: CampusConfig) => Promise<void>;
  addToCart: (food: Food, restaurant: Restaurant) => { switchedRestaurant: boolean };
  updateCartQty: (foodId: number, delta: number) => void;
  removeFromCart: (foodId: number) => void;
  clearCart: () => void;
  getFoodQtyInCart: (foodId: number) => number;
  reloadRestaurants: () => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(DEFAULT_API_BASE_URL);
  const [serverConnected, setServerConnected] = useState<boolean>(true);
  const [campusConfig, setCampusConfig] = useState<CampusConfig>(
    DEFAULT_CAMPUS_CONFIG
  );
  const [userLocation, setUserLocation] = useState<Coordinate>({
    latitude: DEFAULT_CAMPUS_CONFIG.latitude,
    longitude: DEFAULT_CAMPUS_CONFIG.longitude,
  });
  const [locationLabel, setLocationLabel] = useState<string>(
    DEFAULT_CAMPUS_CONFIG.name
  );
  const [locationSource, setLocationSource] = useState<"gps" | "campus-default">(
    "campus-default"
  );
  const [isLocating, setIsLocating] = useState(false);
  const [rawRestaurants, setRawRestaurants] = useState<Restaurant[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const reloadRestaurants = useCallback(async () => {
    const result = await getAllRestaurants();
    setRawRestaurants(result.restaurants);
    setServerConnected(result.fromServer);
    return result.fromServer;
  }, []);

  const refreshGpsLocation = useCallback(async (): Promise<boolean> => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationSource("campus-default");
        setUserLocation({
          latitude: campusConfig.latitude,
          longitude: campusConfig.longitude,
        });
        setLocationLabel(campusConfig.name);
        return false;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords: Coordinate = {
        latitude: Number(pos.coords.latitude.toFixed(5)),
        longitude: Number(pos.coords.longitude.toFixed(5)),
      };
      setUserLocation(coords);
      setLocationSource("gps");

      try {
        const geocoded = await Location.reverseGeocodeAsync(coords);
        const place = geocoded[0];
        if (place) {
          const label =
            [place.street || place.name, place.district || place.subregion]
              .filter(Boolean)
              .join(", ") || campusConfig.name;
          setLocationLabel(label);
        } else {
          setLocationLabel(campusConfig.name);
        }
      } catch {
        setLocationLabel(campusConfig.name);
      }

      return true;
    } catch {
      setLocationSource("campus-default");
      setUserLocation({
        latitude: campusConfig.latitude,
        longitude: campusConfig.longitude,
      });
      setLocationLabel(campusConfig.name);
      return false;
    } finally {
      setIsLocating(false);
    }
  }, [campusConfig]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await initializeDatabase();
        const [savedApiUrl, sessionUser, savedCampus, restoResult] =
          await Promise.all([
            getApiBaseUrl(),
            getCurrentSessionUser(),
            getCampusConfig(),
            getAllRestaurants(),
          ]);

        if (!active) return;
        setApiBaseUrl(savedApiUrl);
        setUser(sessionUser);
        setCampusConfig(savedCampus);
        setUserLocation({
          latitude: savedCampus.latitude,
          longitude: savedCampus.longitude,
        });
        setLocationLabel(savedCampus.name);
        setRawRestaurants(restoResult.restaurants);
        setServerConnected(restoResult.fromServer);
      } finally {
        if (active) setIsReady(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const restaurants = useMemo(
    () => enrichRestaurantsWithGIS(rawRestaurants, userLocation),
    [rawRestaurants, userLocation]
  );

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginUser(email, password);
    if (res.user) {
      setUser(res.user);
      const restoResult = await getAllRestaurants();
      setRawRestaurants(restoResult.restaurants);
      setServerConnected(restoResult.fromServer);
    }
    return res;
  }, []);

  const register = useCallback(
    async (params: { nama: string; email: string; password: string }) => {
      const res = await registerUser(params);
      if (res.user) {
        setUser(res.user);
        const restoResult = await getAllRestaurants();
        setRawRestaurants(restoResult.restaurants);
        setServerConnected(restoResult.fromServer);
        return { ok: true, user: res.user };
      }
      return { ok: false, error: res.error ?? "Registrasi gagal." };
    },
    []
  );

  const logout = useCallback(async () => {
    await clearSession();
    setCart([]);
    setUser(null);
  }, []);

  const updateApiBaseUrl = useCallback(async (rawUrl: string) => {
    const normalized = await saveApiBaseUrl(rawUrl);
    setApiBaseUrl(normalized);
    const restoResult = await getAllRestaurants();
    setRawRestaurants(restoResult.restaurants);
    setServerConnected(restoResult.fromServer);
    return normalized;
  }, []);

  const updateCampusConfig = useCallback(async (config: CampusConfig) => {
    await saveCampusConfig(config);
    setCampusConfig(config);
    setUserLocation({
      latitude: config.latitude,
      longitude: config.longitude,
    });
    setLocationLabel(config.name);
    setLocationSource("campus-default");
  }, []);

  const addToCart = useCallback((food: Food, restaurant: Restaurant) => {
    let switchedRestaurant = false;
    setCart((prev) => {
      if (
        prev.length > 0 &&
        prev[0].restaurant.restaurant_id !== restaurant.restaurant_id
      ) {
        switchedRestaurant = true;
        return [{ food, restaurant, quantity: 1 }];
      }
      const existing = prev.find((i) => i.food.food_id === food.food_id);
      if (existing) {
        return prev.map((i) =>
          i.food.food_id === food.food_id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { food, restaurant, quantity: 1 }];
    });
    return { switchedRestaurant };
  }, []);

  const updateCartQty = useCallback((foodId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.food.food_id === foodId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((foodId: number) => {
    setCart((prev) => prev.filter((item) => item.food.food_id !== foodId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const getFoodQtyInCart = useCallback(
    (foodId: number) => {
      return cart.find((item) => item.food.food_id === foodId)?.quantity ?? 0;
    },
    [cart]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.food.harga * item.quantity, 0),
    [cart]
  );

  const cartRestaurant = cart[0]?.restaurant ?? null;

  const value: AppContextValue = {
    isReady,
    user,
    apiBaseUrl,
    serverConnected,
    campusConfig,
    userLocation,
    locationLabel,
    locationSource,
    isLocating,
    restaurants,
    cart,
    cartCount,
    cartSubtotal,
    cartRestaurant,
    login,
    register,
    logout,
    updateApiBaseUrl,
    refreshGpsLocation,
    updateCampusConfig,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    getFoodQtyInCart,
    reloadRestaurants,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
