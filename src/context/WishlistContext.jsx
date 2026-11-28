import { useCallback, useEffect, useMemo, useState } from "react";
import API, { getErrorMessage } from "../services/api";
import { WishlistContext } from "./contexts";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

export function WishlistProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (authLoading) return [];
    if (!isAuthenticated) {
      setWishlist([]);
      return [];
    }
    try {
      setLoading(true);
      const { data } = await API.get("/wishlist");
      const products = Array.isArray(data?.wishlist) ? data.wishlist : [];
      setWishlist(products.filter(Boolean));
      return products;
    } catch (error) {
      if (error?.response?.status === 401) {
        setWishlist([]);
        return [];
      }
      console.error("Failed to fetch wishlist:", getErrorMessage(error));
      return [];
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const wishlistIds = useMemo(
    () => new Set(wishlist.map((item) => item?._id || item)),
    [wishlist]
  );

  const isInWishlist = useCallback(
    (productId) => wishlistIds.has(productId),
    [wishlistIds]
  );

  const addToWishlist = async (productId) => {
    if (!isAuthenticated) {
      toast.info("Please sign in to save items to your wishlist.");
      return { requiresAuth: true };
    }
    try {
      const { data } = await API.post("/wishlist/add", { productId });
      await fetchWishlist();
      toast.success(data.message || "Saved to wishlist");
      return { success: true };
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not add to wishlist"));
      return { success: false };
    }
  };

  const removeFromWishlist = async (productId) => {
    try {
      const { data } = await API.delete(`/wishlist/remove/${productId}`);
      setWishlist((prev) => prev.filter((item) => item._id !== productId));
      toast.success(data.message || "Removed from wishlist");
      return { success: true };
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not remove from wishlist"));
      return { success: false };
    }
  };

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      toast.info("Please sign in to save items to your wishlist.");
      return { requiresAuth: true };
    }
    if (isInWishlist(productId)) {
      return removeFromWishlist(productId);
    }
    return addToWishlist(productId);
  };

  const clearWishlist = async () => {
    try {
      const { data } = await API.delete("/wishlist/clear");
      setWishlist([]);
      toast.success(data.message || "Wishlist cleared");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not clear wishlist"));
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: wishlist.length,
        loading,
        isInWishlist,
        fetchWishlist,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}
