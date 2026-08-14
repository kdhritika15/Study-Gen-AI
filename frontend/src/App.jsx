/**
 * App.jsx
 * --------
 * Root component. Deliberately thin — its only job is to provide
 * the router to the rest of the app (mirrors main.py on the
 * backend staying thin and just registering routers).
 */

import { RouterProvider } from "react-router-dom";
import router from "./routes/AppRoutes";

export default function App() {
  return <RouterProvider router={router} />;
}
