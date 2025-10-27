"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

interface SignOutRedirectButtonProps {
    name?: string;
}

export function SignOutRedirectButton({ name }: SignOutRedirectButtonProps) {
    const router = useRouter();
    const [isOverlayVisible, setIsOverlayVisible] = useState(false);
    const [isAnimating, setIsAnimating] = useState(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

useEffect(() => {
    if (!isOverlayVisible) {
        return;
    }

    const frame = requestAnimationFrame(() => {
        setIsAnimating(true);
    });

    return () => {
        cancelAnimationFrame(frame);
    };
}, [isOverlayVisible]);

useEffect(() => {
    return () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
    };
}, []);

const handleSignOut = useCallback(async () => {
    if (isOverlayVisible) {
        return;
    }

    setIsOverlayVisible(true);

    try {
        await signOut({ redirect: false });
    } finally {
        timeoutRef.current = setTimeout(() => {
        router.replace("/");
    }, 1200);
    }
}, [isOverlayVisible, router]);

return (
    <div className="relative flex flex-col items-center justify-center gap-6">
        <button
        type="button"
        onClick={handleSignOut}
        disabled={isOverlayVisible}
        className="inline-flex items-center justify-center rounded-xl bg-[#0153A0] px-8 py-4 text-base font-semibold text-white shadow-lg transition-all hover:bg-[#02498C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0153A0] disabled:cursor-not-allowed disabled:opacity-75 dark:shadow-none"
        >
        
        Sign out
        </button>

        {isOverlayVisible && (
            <div className="fixed inset-0 z-50 overflow-hidden">
                <div
                className={`flex size-full transform flex-col items-center justify-center text-white transition-transform duration-700 ease-out ${isAnimating ? "translate-y-0" : "-translate-y-full"}`}
                style={{ backgroundColor: "#0153A0" }}
                >
                    <p className="text-2xl font-semibold">See you next time{name ? `, ${name}` : ""}!</p>
                    <p className="mt-4 text-lg">Signing you out and returning to the main page...</p>
                <div
                className="mt-8 h-12 w-12 animate-spin rounded-full border-4"
                style={{ borderColor: "#7fb3e0", borderTopColor: "#ffffff" }}
                aria-hidden
                />
                </div>
            </div>
        )}

        {isOverlayVisible && (
            <span className="text-base text-gray-600 dark:text-gray-300">
            Redirecting you to the landing experience...
            </span>
        )}
    </div>
);
}