/**
 * AppLayout.jsx
 * --------------
 * Wraps every routed page with the shared Header and Footer.
 * <Outlet /> is where React Router renders whichever page component
 * matches the current route (see src/routes/AppRoutes.jsx).
 *
 * Keeping this separate from App.jsx mirrors the backend's
 * "main.py stays thin" principle — App.jsx just sets up providers/
 * routing, while AppLayout.jsx owns the actual page structure.
 */

import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";

export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
