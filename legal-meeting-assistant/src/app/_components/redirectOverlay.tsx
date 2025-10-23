"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";


type AnimationPhase = "enter" | "hold" | "exit";
const HOLD_DURATION = 1200;
const TRANSITION_DURATION = 70;

export default function RedirectOverlay({ name }: { name?: string }) {
    const router = useRouter();
    const [phase, setPhase] = useState<AnimationPhase>("enter");

    useEffect(() => {
        const enterId = requestAnimationFrame(() => setPhase("hold"));
        const exitTimer = setTimeout(() => setPhase("exit"), HOLD_DURATION);
        const redirectTimer = setTimeout(() => {
            router.replace("/homePage");
        }, HOLD_DURATION + TRANSITION_DURATION);
        return () => {
            cancelAnimationFrame(enterId);
            clearTimeout(exitTimer);
            clearTimeout(redirectTimer);
        };
    }, [router]);
    const translateClass = phase === "hold" ? "translate-y-0" : "-translate-y-full";
    return (
    <div className="relative min-h-screen" style={{ backgroundColor: "#0153A0" }}>
        <div className="fixed inset-0 z-50 overflow-hidden">
            <div
            className={`flex size-full transform flex-col items-center justify-center text-white transition-transform duration-700 ease-out ${translateClass}`}
            style={{ backgroundColor: "#0153A0" }}
        >
            <p className="text-2xl font-semibold">Welcome {name ? `, ${name}` : ""}!</p>
            <p className="mt-4 text-lg">Preparing your LMA workspace...</p>
            <div
            className="mt-8 h-12 w-12 animate-spin rounded-full border-4"
            style={{ borderColor: "#7fb3e0", borderTopColor: "#ffffff" }}
            aria-hidden
            />
            </div>
        </div>
        {/* <div className="flex min-h-screen items-center justify-center">
            <p className="text-lg text-gray-600 dark:text-gray-300">
                Redirecting you to the home experience...
                </p>
        </div> */}
    </div>
    );
}
