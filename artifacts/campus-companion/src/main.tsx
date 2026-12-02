import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import "./styles.css";

const router = getRouter();
const root = document.getElementById("root");

if (!root) throw new Error("Le conteneur de l'application est introuvable.");

createRoot(root).render(<RouterProvider router={router} />);
