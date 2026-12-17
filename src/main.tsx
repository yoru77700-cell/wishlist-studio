import React from "react";
import { createRoot } from "react-dom/client";
import WishlistStudio from "./features/wishlist/WishlistStudio";
import { webBridge } from "./features/wishlist/webBridge";
import "./styles.css";

if (!window.wishlist) { window.wishlist = webBridge; window.wishlistPlatform = "web"; }
else { window.wishlistPlatform = "electron"; }

if ("serviceWorker" in navigator && window.wishlistPlatform === "web") {
  window.addEventListener("load", () => { void navigator.serviceWorker.register("./sw.js").catch(() => undefined); });
}

const root = document.getElementById("root");
if (!root) throw new Error("Application root element is missing.");
createRoot(root).render(<React.StrictMode><WishlistStudio /></React.StrictMode>);