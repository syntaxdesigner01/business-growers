"use client";

import dynamic from "next/dynamic";

// The signed-in screens and the sign-in forms are built in the browser: they read the clock, the
// device and local storage, and there is nothing to index. The public pages are rendered on the
// server instead (see app/page.tsx).
export const AdminScreen = dynamic(() => import("@/components/views/Admin"), { ssr: false });
export const CollectorScreen = dynamic(() => import("@/components/views/Collector"), { ssr: false });
export const AdminLoginScreen = dynamic(() => import("@/components/views/AdminLogin"), { ssr: false });
export const CollectorLoginScreen = dynamic(() => import("@/components/views/CollectorLogin"), { ssr: false });
