import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initAnalytics } from "./utils/analytics";

// Initialize analytics
initAnalytics();

const rootElement = document.getElementById("root")!;

if (rootElement.firstElementChild) {
  hydrateRoot(rootElement, <App />);
} else {
  createRoot(rootElement).render(<App />);
}
