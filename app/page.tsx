"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Toast, { ToastType } from "@/components/Toast";

interface ToastState {
  message: string;
  type: ToastType;
  key: number; // forces re-mount so the same message can be shown again
}

export default function LandingPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (message: string, type: ToastType = "error") => {
    setToast({ message, type, key: Date.now() });
  };

  useEffect(() => {
    // Check if user is already logged in
    const storedUsername = localStorage.getItem("rizal_username");
    if (storedUsername) {
      router.push("/game");
    } else {
      // Delay mounting animation until we know they aren't redirecting
      requestAnimationFrame(() => setMounted(true));
    }
  }, [router]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = username.trim();
    
    if (!cleanUsername) {
      setError("Please enter a username.");
      return;
    }

    if (!/^[a-zA-Z0-9_]{1,20}$/.test(cleanUsername)) {
      setError("Username must be 1-20 letters, numbers, or underscores.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // First, try to fetch to see if it exists
      const { data: existingUser, error: fetchError } = await supabase
        .from("players")
        .select("id, username")
        .eq("username", cleanUsername)
        .single();

      if (existingUser) {
        // Username already taken — show a toast and stop.
        showToast(
          `"${cleanUsername}" is already taken. Please choose a different username.`
        );
        setLoading(false);
        return;
      }

      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 is "no rows returned"
        throw fetchError;
      }

      // If not exists, insert
      const { data: newUser, error: insertError } = await supabase
        .from("players")
        .insert([{ username: cleanUsername }])
        .select()
        .single();

      if (insertError) {
        if (insertError.code === '23505') { // unique violation
          showToast(`"${cleanUsername}" is already taken. Please choose a different username.`);
        } else {
          throw insertError;
        }
      } else if (newUser) {
        localStorage.setItem("rizal_username", newUser.username);
        localStorage.setItem("rizal_player_id", newUser.id);
        router.push("/game");
      }
    } catch (err: any) {
      console.error("Supabase Error:", err);
      if (err?.code === '42P01') {
        setError("Database setup required. Please run the SQL script in your Supabase dashboard.");
      } else {
        setError(err?.message || "An error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) {
    return null; // Don't flash UI while checking localStorage
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center p-4">
      <div className="w-full max-w-md bg-[var(--color-antique-paper)] border border-[var(--color-sepia)] rounded-lg p-8 shadow-xl opacity-0 animate-fade-scale-in">
        
        <div className="text-center mb-8">
          <h1 className="text-5xl font-semibold mb-2 font-serif text-[var(--color-primary)]">
            GROUP# 4 RIZAL
          </h1>
          <p className="text-[var(--color-on-surface-variant)] text-lg">
            A Wordle Game
          </p>
        </div>

        <div className="mb-8">
          <h2 className="text-sm uppercase tracking-widest font-bold mb-4 text-[var(--color-secondary)] text-center">
            How to Play
          </h2>
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center font-bold text-white bg-[var(--color-olive-green)] rounded-sm">R</div>
              <span><strong>Correct</strong> letter in correct spot</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center font-bold text-[var(--color-ink-black)] bg-[var(--color-vintage-gold)] rounded-sm">Z</div>
              <span><strong>Present</strong> letter in wrong spot</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center font-bold text-[var(--color-light-gray)] bg-[var(--color-slate-gray)] rounded-sm">X</div>
              <span><strong>Absent</strong> letter not in word</span>
            </div>
          </div>
        </div>

        <hr className="border-[var(--color-sepia)] mb-6" />

        <form onSubmit={handleStart} className="flex flex-col gap-4">
          <div>
            <label htmlFor="username" className="block text-sm font-bold mb-2 uppercase tracking-widest text-[var(--color-secondary)] text-center">
              Enter your Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Scholar1896"
              maxLength={20}
              className="w-full bg-transparent border border-[var(--color-sepia)] focus:border-[var(--color-rizal-brown)] focus:border-2 rounded-md p-3 text-center outline-none text-lg transition-colors"
              disabled={loading}
            />
          </div>
          
          {error && <p className="text-[var(--color-error)] text-sm text-center font-medium">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[var(--color-rizal-brown)] hover:bg-[var(--color-dark-mahogany)] text-[var(--color-antique-paper)] font-bold py-3 px-4 rounded-lg transition-colors mt-2 text-lg disabled:opacity-50"
          >
            {loading ? "Loading..." : "Begin"}
          </button>
        </form>

      </div>

      {/* Toast notifications */}
      {toast && (
        <Toast
          key={toast.key}
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}
