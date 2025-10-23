"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function RedirectOverlay({ name }: { name?: string }) {
  const router = useRouter();
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    setIsAnimating(true);
    const timer = setTimeout(() => {
      router.replace("/testPage");
    }, 1200);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="relative min-h-screen bg-white dark:bg-gray-900">
      <div className="fixed inset-0 z-50 overflow-hidden">
        <div
          className={`flex size-full transform flex-col items-center justify-center bg-indigo-600 text-white transition-transform duration-700 ease-out ${
            isAnimating ? "translate-y-0" : "-translate-y-full"
          }`}
        >
          <p className="text-2xl font-semibold">Welcome back{name ? `, ${name}` : ""}!</p>
          <p className="mt-4 text-lg">Preparing your workspace...</p>
          <div
            className="mt-8 h-12 w-12 animate-spin rounded-full border-4 border-indigo-200 border-t-white"
            aria-hidden
          />
        </div>
      </div>
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-lg text-gray-600 dark:text-gray-300">
          Redirecting you to the home experience...
        </p>
      </div>
    </div>
  );
}
