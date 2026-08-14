/**
 * AppRoutes.jsx
 * --------------
 * Centralizes route configuration in one place, so App.jsx stays
 * thin (same "thin entry point, real config lives elsewhere"
 * principle as the backend's main.py).
 *
 * Only one placeholder route exists for now (Step 11: setup only).
 * Feature routes (/upload, /ask, /summary, /quiz, /flashcards,
 * /study-plan) will be added here in later steps as their pages
 * are built.
 */

import { createBrowserRouter } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import Home from "../pages/Home";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [{ index: true, element: <Home /> }],
  },
]);

export default router;
