import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { DialogProvider } from "./components/ui/index.js";
import "./styles/tokens.css";
import "./styles.css";
import "./motion.css";
import "./readable.css";
import "./styles/components.css";

createRoot(document.getElementById("root")).render(<React.StrictMode><BrowserRouter><DialogProvider><App /></DialogProvider></BrowserRouter></React.StrictMode>);
