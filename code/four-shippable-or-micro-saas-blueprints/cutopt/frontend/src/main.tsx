import { createRoot } from "react-dom/client";
import { server } from "./api.ts";
import { App } from "./App.tsx";
import "./app.css";

createRoot(document.getElementById("root")!).render(<App api={server} />);
