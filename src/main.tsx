import React from "react";
import { createRoot } from "react-dom/client";
import WishlistStudio from "./features/wishlist/WishlistStudio";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Application root element is missing.");
createRoot(root).render(<React.StrictMode><WishlistStudio /></React.StrictMode>);