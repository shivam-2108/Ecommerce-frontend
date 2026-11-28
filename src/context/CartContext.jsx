import { useCallback, useEffect, useMemo, useState } from "react";
import API, {
  calculateDeliveryCharge,
  FREE_DELIVERY_THRESHOLD,
  getErrorMessage,
  getProductPricing,
} from "../services/api";
import { CartContext } from "./contexts";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

export function CartProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (authLoading) return [];
    if (!isAuthenticated) {
      setItems([]);
      return [];
    }
    try {
      setLoading(true);
      const { data } = await API.get("/cart");
      const rawItems = data?.items || [];
      const validItems = rawItems.filter((item) => item && item.product);
      setItems(validItems);
      return validItems;
    } catch (error) {
      if (error?.response?.status === 401) {
        setItems([]);
        return [];
      }
      console.error("Failed to fetch cart:", getErrorMessage(error));
      return [];
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId, quantity = 1) => {
    if (!isAuthenticated) {
      toast.info("Please sign in to add items to your cart.");
      return { requiresAuth: true };
    }
    try {
      const { data } = await API.post("/cart", {
        productId,
        quantity: Number(quantity),
      });
      await fetchCart();
      toast.success(data.message || "Added to cart");
      return { success: true };
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not add item to cart"));
      return { success: false };
    }
  };

  const updateQuantity = async (productId, quantity) => {
    if (quantity < 1) return;
    try {
      await API.put("/cart", {
        productId,
        quantity: Number(quantity),
      });
      await fetchCart();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update quantity"));
    }
  };

  const removeFromCart = async (productId) => {
    try {
      const { data } = await API.delete(`/cart/${productId}`);
      await fetchCart();
      toast.success(data.message || "Item removed from cart");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not remove item"));
    }
  };

  const clearLocalCart = useCallback(() => {
    setItems([]);
  }, []);

  const cartCount = useMemo(
    () => items.reduce((sum, item) => sum + (item.quantity || 0), 0),
    [items]
  );

  const mrpTotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const { originalPrice } = getProductPricing(item.product);
        return sum + originalPrice * (item.quantity || 0);
      }, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const { sellingPrice } = getProductPricing(item.product);
        return sum + sellingPrice * (item.quantity || 0);
      }, 0),
    [items]
  );

  const productDiscountSavings = useMemo(
    () => Math.max(0, mrpTotal - subtotal),
    [mrpTotal, subtotal]
  );

  const deliveryCharge = useMemo(
    () => calculateDeliveryCharge(subtotal),
    [subtotal]
  );

  const freeDeliveryRemaining = useMemo(
    () => (subtotal > 0 ? Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal) : 0),
    [subtotal]
  );

  const estimatedTotal = useMemo(
    () => subtotal + deliveryCharge,
    [subtotal, deliveryCharge]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount,
        mrpTotal,
        subtotal,
        productDiscountSavings,
        deliveryCharge,
        freeDeliveryRemaining,
        estimatedTotal,
        loading,
        fetchCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
