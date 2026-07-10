"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getRandomWord, isValidWord } from "@/lib/words";
import { evaluateGuess, formatTime, TileState } from "@/lib/gameUtils";
import { WORD_HINTS } from "@/lib/wordHints";
import { Trophy, HelpCircle, BarChart3, Share2, Lightbulb } from "lucide-react";
import Toast from "@/components/Toast";

type GameState = "START" | "PLAYING" | "WON" | "LOST";

interface ToastItem {
  id: number;
  message: string;
  type: "error" | "warning" | "success";
}

export default function GamePage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [username, setUsername] = useState("");
  const [playerId, setPlayerId] = useState("");

  const [gameState, setGameState] = useState<GameState>("START");
  const [targetWord, setTargetWord] = useState("");
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState("");

  const [timerActive, setTimerActive] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  const [showHelp, setShowHelp] = useState(false);

  const [invalidShake, setInvalidShake] = useState(false);

  // Hint state
  const [hintUsed, setHintUsed] = useState(false);
  const [showHintConfirm, setShowHintConfirm] = useState(false);
  const [hintSentence, setHintSentence] = useState<string | null>(null);
  const [hintPenaltyFlash, setHintPenaltyFlash] = useState(false);

  // Toast state
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback(
    (message: string, type: ToastItem["type"] = "error") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
    },
    []
  );

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const user = localStorage.getItem("rizal_username");
    const pid = localStorage.getItem("rizal_player_id");
    if (!user || !pid) {
      router.push("/");
    } else {
      setUsername(user);
      setPlayerId(pid);
      setMounted(true);
    }
  }, [router]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerActive) {
      interval = setInterval(() => {
        setSecondsElapsed((s) => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive]);

  const startGame = () => {
    setTargetWord(getRandomWord());
    setGuesses([]);
    setCurrentGuess("");
    setSecondsElapsed(0);
    setGameState("PLAYING");
    setTimerActive(true);
    setHintUsed(false);
    setHintSentence(null);
    setShowHintConfirm(false);
    setToasts([]);
  };

  const handleKeyPress = useCallback(
    (key: string) => {
      if (gameState !== "PLAYING") return;

      if (key === "ENTER") {
        if (currentGuess.length !== 5) return;

        if (!isValidWord(currentGuess)) {
          setInvalidShake(true);
          setTimeout(() => setInvalidShake(false), 400);
          addToast("That word isn't on the words list!", "error");
          return;
        }

        const newGuesses = [...guesses, currentGuess];
        setGuesses(newGuesses);
        setCurrentGuess("");

        if (currentGuess === targetWord) {
          endGame(newGuesses, true);
        } else if (newGuesses.length === 6) {
          endGame(newGuesses, false);
        }
      } else if (key === "BACKSPACE" || key === "DELETE") {
        setCurrentGuess((prev) => prev.slice(0, -1));
      } else if (/^[A-Z]$/.test(key) && currentGuess.length < 5) {
        setCurrentGuess((prev) => prev + key);
      }
    },
    [currentGuess, gameState, guesses, targetWord, addToast]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      let key = e.key.toUpperCase();
      if (key === "ENTER" || key === "BACKSPACE") {
        handleKeyPress(key);
      } else if (/^[A-Z]$/.test(key)) {
        handleKeyPress(key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKeyPress]);

  const endGame = async (finalGuesses: string[], won: boolean) => {
    setGameState(won ? "WON" : "LOST");
    setTimerActive(false);

    try {
      await supabase.from("game_results").insert([
        {
          player_id: playerId,
          username,
          word: targetWord,
          guesses: finalGuesses.length,
          time_seconds: secondsElapsed,
          won
        }
      ]);
    } catch (err) {
      console.error("Failed to save result", err);
    }
  };

  // Hint handlers
  const requestHint = () => {
    if (hintUsed || gameState !== "PLAYING") return;
    setShowHintConfirm(true);
  };

  const confirmHint = () => {
    setShowHintConfirm(false);
    setHintUsed(true);
    const sentence = WORD_HINTS[targetWord] ?? `The word has ${targetWord.length} letters and is related to José Rizal.`;
    setHintSentence(sentence);
    // Add 20 second penalty
    setSecondsElapsed((s) => s + 20);
    setHintPenaltyFlash(true);
    setTimeout(() => setHintPenaltyFlash(false), 1000);
    addToast("+20 seconds added as hint penalty!", "warning");
  };

  const cancelHint = () => {
    setShowHintConfirm(false);
  };

  if (!mounted) return null;

  // Compute keyboard letter states
  const letterStates: Record<string, TileState> = {};
  guesses.forEach((guess) => {
    const result = evaluateGuess(guess, targetWord);
    guess.split("").forEach((char, i) => {
      const state = result[i];
      if (state === "correct") letterStates[char] = "correct";
      else if (state === "present" && letterStates[char] !== "correct") letterStates[char] = "present";
      else if (state === "absent" && !letterStates[char]) letterStates[char] = "absent";
    });
  });

  return (
    <>
      {/* Toast container */}
      <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 w-full max-w-sm px-4">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onDismiss={() => removeToast(toast.id)}
          />
        ))}
      </div>

      <div className="flex flex-col h-full w-full max-w-lg mx-auto px-4 relative z-10 py-6">
        {/* Header */}
        <header className="flex justify-between items-center mb-8 bg-[var(--color-antique-paper)] p-3 rounded-lg border border-[var(--color-sepia)] shadow-sm">
          <div className="font-serif font-bold text-lg text-[var(--color-primary)]">GROUP# 4 RIZAL</div>
          <div
            className={`font-sans font-bold text-xl w-16 text-center tabular-nums transition-colors duration-300 ${
              hintPenaltyFlash ? "text-orange-500 scale-125" : "text-[var(--color-ink-black)]"
            }`}
          >
            {formatTime(secondsElapsed)}
          </div>
          <div className="flex gap-4">
            {/* Hint Button */}
            <button
              onClick={requestHint}
              disabled={hintUsed || gameState !== "PLAYING"}
              title={hintUsed ? "Hint already used" : "Use Hint (+20s penalty)"}
              className={`relative transition-colors ${
                hintUsed || gameState !== "PLAYING"
                  ? "opacity-40 cursor-not-allowed"
                  : "hover:text-[var(--color-primary)] text-amber-500"
              }`}
            >
              <Lightbulb size={20} />
              {hintUsed && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
              )}
            </button>
            <button onClick={() => setShowHelp(true)} title="Help">
              <HelpCircle size={20} className="text-[var(--color-secondary)] hover:text-[var(--color-primary)] transition-colors" />
            </button>
          </div>
        </header>

        {/* Hint sentence banner */}
        {hintSentence && gameState === "PLAYING" && (
          <div className="mb-4 bg-amber-900/30 border border-amber-600/50 rounded-lg px-4 py-3 text-sm text-amber-200 flex gap-2 items-start animate-modal-in">
            <Lightbulb size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <p><span className="font-semibold text-amber-400">Hint: </span>{hintSentence}</p>
          </div>
        )}

        {/* Board */}
        <div className="flex-1 flex flex-col items-center justify-center mb-8">
          <div className="bg-gradient-to-b from-[var(--color-primary-container)] to-[var(--color-primary)] p-5 sm:p-7 rounded-xl shadow-[0_12px_40px_-10px_rgba(0,0,0,0.6)] border-[6px] border-[var(--color-secondary)] flex flex-col gap-1 sm:gap-2 w-full max-w-[340px] sm:max-w-md mx-auto ring-1 ring-inset ring-black/50">
          {Array.from({ length: 6 }).map((_, rowIndex) => {
            const isCurrentRow = rowIndex === guesses.length;
            const guess = guesses[rowIndex] || (isCurrentRow ? currentGuess.padEnd(5, " ") : "     ");
            const result = guesses[rowIndex] ? evaluateGuess(guesses[rowIndex], targetWord) : Array(5).fill("empty");

            return (
              <div
                key={rowIndex}
                className={`flex justify-center gap-1 sm:gap-2 ${isCurrentRow && invalidShake ? "animate-tile-shake" : ""}`}
              >
                {guess.split("").map((char, colIndex) => {
                  const state = result[colIndex];
                  const isActive = isCurrentRow && char !== " ";

                  let bgClass = "bg-[var(--color-antique-paper)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.2)]";
                  let borderClass = isActive ? "ring-2 ring-[var(--color-rizal-brown)] ring-offset-2 ring-offset-[var(--color-primary)] bg-[var(--color-surface-container-lowest)]" : "border border-transparent";
                  let textClass = "text-[var(--color-ink-black)]";

                  if (state === "correct") {
                    bgClass = "bg-[var(--color-olive-green)] shadow-md";
                    borderClass = "border border-transparent";
                    textClass = "text-white";
                  } else if (state === "present") {
                    bgClass = "bg-[var(--color-vintage-gold)] shadow-md";
                    borderClass = "border border-transparent";
                  } else if (state === "absent") {
                    bgClass = "bg-[var(--color-slate-gray)] shadow-inner";
                    borderClass = "border border-transparent";
                    textClass = "text-[var(--color-light-gray)]";
                  }

                  return (
                    <div
                      key={colIndex}
                      className={`w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center text-2xl sm:text-3xl font-bold rounded ${bgClass} ${borderClass} ${textClass} transition-colors uppercase`}
                    >
                      {char.trim()}
                    </div>
                  );
                })}
              </div>
            );
          })}
          </div>
        </div>

        {/* Keyboard */}
        <div className="flex flex-col gap-1 sm:gap-2 w-full mx-auto select-none mb-4 md:hidden">
          {["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((row, i) => (
            <div key={i} className="flex justify-center gap-1 sm:gap-2">
              {i === 2 && (
                <button
                  onClick={() => handleKeyPress("ENTER")}
                  className="flex-1 max-w-[60px] bg-[var(--color-surface-variant)] text-[var(--color-ink-black)] font-bold text-[10px] sm:text-xs rounded active:scale-95 transition-transform"
                >
                  ENTER
                </button>
              )}
              {row.split("").map((key) => {
                const state = letterStates[key];
                let bgClass = "bg-[var(--color-antique-paper)] border border-[var(--color-sepia)] text-[var(--color-ink-black)]";
                if (state === "correct") bgClass = "bg-[var(--color-olive-green)] text-white border-transparent";
                else if (state === "present") bgClass = "bg-[var(--color-vintage-gold)] text-[var(--color-ink-black)] border-transparent";
                else if (state === "absent") bgClass = "bg-[var(--color-slate-gray)] text-[var(--color-light-gray)] border-transparent";

                return (
                  <button
                    key={key}
                    onClick={() => handleKeyPress(key)}
                    className={`h-10 sm:h-12 flex-1 max-w-[40px] font-bold text-xs sm:text-base rounded active:scale-95 transition-transform ${bgClass}`}
                  >
                    {key}
                  </button>
                );
              })}
              {i === 2 && (
                <button
                  onClick={() => handleKeyPress("BACKSPACE")}
                  className="flex-1 max-w-[60px] bg-[var(--color-surface-variant)] text-[var(--color-ink-black)] font-bold text-[10px] sm:text-xs rounded active:scale-95 transition-transform flex items-center justify-center"
                >
                  DEL
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Start Modal */}
      {gameState === "START" && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-modal-in">
          <div className="bg-[var(--color-antique-paper)] border border-[var(--color-sepia)] p-8 rounded-lg shadow-2xl max-w-sm w-full mx-4 text-center">
            <h2 className="text-3xl font-serif text-[var(--color-primary)] mb-2">Ready to Play?</h2>
            <p className="text-[var(--color-on-surface-variant)] mb-8 text-lg">Welcome, <span className="font-bold text-[var(--color-ink-black)]">{username}</span></p>
            <div className="flex flex-col gap-3">
              <button onClick={startGame} className="w-full bg-[var(--color-rizal-brown)] hover:bg-[var(--color-dark-mahogany)] text-white font-bold py-3 rounded-lg transition-colors">
                Start Game
              </button>
              <button onClick={() => router.push('/leaderboard')} className="w-full border border-[var(--color-rizal-brown)] text-[var(--color-rizal-brown)] font-bold py-3 rounded-lg hover:bg-[var(--color-surface-variant)] transition-colors">
                View Leaderboards
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results Modal */}
      {(gameState === "WON" || gameState === "LOST") && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center z-50 animate-modal-in">
          <div className="bg-[var(--color-antique-paper)] border border-[var(--color-sepia)] p-8 rounded-lg shadow-2xl max-w-sm w-full mx-4 text-center">
            <h2 className="text-4xl font-serif text-[var(--color-primary)] mb-2">
              {gameState === "WON" ? "WELL DONE!" : "GAME OVER"}
            </h2>
            <p className="text-xl font-bold mb-1 tracking-widest uppercase text-[var(--color-ink-black)]">{targetWord}</p>

            <hr className="border-[var(--color-sepia)] my-6" />

            <div className="flex justify-center gap-8 mb-8">
              <div className="flex flex-col items-center">
                <div className="text-3xl font-bold">{guesses.length}</div>
                <div className="text-xs uppercase tracking-wider text-[var(--color-secondary)]">Tries</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="text-3xl font-bold">{formatTime(secondsElapsed)}</div>
                <div className="text-xs uppercase tracking-wider text-[var(--color-secondary)]">Time</div>
              </div>
              {hintUsed && (
                <div className="flex flex-col items-center">
                  <div className="text-3xl font-bold text-amber-500">+20s</div>
                  <div className="text-xs uppercase tracking-wider text-[var(--color-secondary)]">Hint</div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <button onClick={startGame} className="w-full bg-[var(--color-rizal-brown)] hover:bg-[var(--color-dark-mahogany)] text-white font-bold py-3 rounded-lg transition-colors">
                Play Again
              </button>
              <button onClick={() => router.push('/leaderboard')} className="w-full border border-[var(--color-rizal-brown)] text-[var(--color-rizal-brown)] font-bold py-3 rounded-lg hover:bg-[var(--color-surface-variant)] transition-colors">
                Leaderboards
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-modal-in">
          <div className="bg-[var(--color-antique-paper)] border border-[var(--color-sepia)] p-8 rounded-lg shadow-2xl max-w-sm w-full mx-4 relative">
            <h2 className="text-xl uppercase tracking-widest font-bold mb-6 text-[var(--color-primary)] text-center">
              How to Play
            </h2>
            <div className="flex flex-col gap-4 text-sm mb-8">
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
              <div className="flex items-center gap-3 border-t border-[var(--color-sepia)] pt-4 mt-2">
                <div className="w-8 h-8 flex items-center justify-center text-amber-400 bg-amber-900/30 rounded-sm">
                  <Lightbulb size={16} />
                </div>
                <span><strong>Hint</strong> reveals a clue sentence — but adds <strong>+20 seconds</strong> to your time!</span>
              </div>
            </div>
            <button onClick={() => setShowHelp(false)} className="w-full bg-[var(--color-rizal-brown)] hover:bg-[var(--color-dark-mahogany)] text-white font-bold py-3 rounded-lg transition-colors">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Hint Confirmation Modal */}
      {showHintConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-modal-in">
          <div className="bg-[var(--color-antique-paper)] border border-amber-600/60 p-8 rounded-xl shadow-2xl max-w-sm w-full mx-4 text-center">
            {/* Icon */}
            <div className="w-16 h-16 rounded-full bg-amber-900/30 border-2 border-amber-500/60 flex items-center justify-center mx-auto mb-5">
              <Lightbulb size={28} className="text-amber-400" />
            </div>

            <h2 className="text-2xl font-serif text-[var(--color-primary)] mb-2">Use a Hint?</h2>
            <p className="text-[var(--color-on-surface-variant)] text-sm mb-5">
              You'll receive a contextual sentence clue about the word.
            </p>

            {/* Warning box */}
            <div className="bg-orange-900/25 border border-orange-500/40 rounded-lg px-4 py-3 mb-6 text-left">
              <p className="text-orange-300 text-sm font-semibold mb-1">⚠ Time Penalty</p>
              <p className="text-orange-200/80 text-xs leading-relaxed">
                Using a hint will add <strong className="text-orange-300">+20 seconds</strong> to your current time.
                This hint can only be used <strong className="text-orange-300">once per game</strong>.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={cancelHint}
                className="flex-1 border border-[var(--color-sepia)] text-[var(--color-on-surface-variant)] font-bold py-3 rounded-lg hover:bg-[var(--color-surface-variant)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmHint}
                className="flex-1 bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 rounded-lg transition-colors"
              >
                Use Hint
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
