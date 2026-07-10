"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { formatTime } from "@/lib/gameUtils";
import { ArrowLeft, ChevronLeft, ChevronRight, Trophy, Medal } from "lucide-react";

interface LeaderboardEntry {
  username: string;
  guesses: number;
  time_seconds: number;
  score: number;
}

const ITEMS_PER_PAGE = 10;

export default function LeaderboardPage() {
  const router = useRouter();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [currentUsername, setCurrentUsername] = useState("");

  useEffect(() => {
    const user = localStorage.getItem("rizal_username");
    if (user) setCurrentUsername(user);
    
    fetchLeaderboard(0);
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel('public:game_results')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'game_results' },
        () => {
          // Refresh the leaderboard when someone finishes a game
          fetchLeaderboard(page);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [page]);

  const fetchLeaderboard = async (pageIndex: number) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("game_results")
        .select("username, guesses, time_seconds, score")
        .eq("won", true)
        .order("score", { ascending: true })
        .range(pageIndex * ITEMS_PER_PAGE, (pageIndex + 1) * ITEMS_PER_PAGE);

      if (error) throw error;
      
      // If we got 11 items, there is a next page. We only show 10.
      if (data && data.length > ITEMS_PER_PAGE) {
        setHasNext(true);
        setEntries(data.slice(0, ITEMS_PER_PAGE));
      } else {
        setHasNext(false);
        setEntries(data || []);
      }
    } catch (err) {
      console.error("Error fetching leaderboard", err);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (hasNext) {
      setPage((p) => p + 1);
      fetchLeaderboard(page + 1);
    }
  };

  const handlePrev = () => {
    if (page > 0) {
      setPage((p) => p - 1);
      fetchLeaderboard(page - 1);
    }
  };

  const getRankMedal = (rank: number) => {
    if (rank === 1) return <div className="flex items-center gap-2 text-yellow-600 font-black"><Trophy size={20} /> 1</div>;
    if (rank === 2) return <div className="flex items-center gap-2 text-slate-500 font-bold"><Medal size={20} /> 2</div>;
    if (rank === 3) return <div className="flex items-center gap-2 text-amber-700 font-bold"><Medal size={20} /> 3</div>;
    return <div className="flex items-center gap-2 text-[var(--color-secondary)] pl-1 font-semibold">{rank}</div>;
  };

  return (
    <div className="flex flex-col flex-1 items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-gradient-to-b from-[var(--color-surface-container-lowest)] to-[var(--color-surface-container)] border-4 border-[var(--color-sepia)] rounded-2xl p-6 sm:p-10 shadow-2xl opacity-0 animate-fade-scale-in">
        
        <div className="text-center mb-6">
          <h1 className="text-4xl sm:text-5xl font-semibold mb-2 font-serif text-[var(--color-primary)]">
            SCHOLARLY LEADERBOARDS
          </h1>
          <p className="text-xs uppercase tracking-widest font-bold text-[var(--color-secondary)]">
            Top Scholars — ranked by guesses, then time
          </p>
        </div>

        <div className="overflow-x-auto mb-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-[var(--color-sepia)]">
                <th className="py-3 px-2 text-sm uppercase tracking-wider text-[var(--color-secondary)]">Rank</th>
                <th className="py-3 px-2 text-sm uppercase tracking-wider text-[var(--color-secondary)]">Scholar</th>
                <th className="py-3 px-2 text-sm uppercase tracking-wider text-[var(--color-secondary)] text-center">Guesses</th>
                <th className="py-3 px-2 text-sm uppercase tracking-wider text-[var(--color-secondary)] text-right">Time</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[var(--color-on-surface-variant)]">
                    Loading scholars...
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[var(--color-on-surface-variant)]">
                    No records found. Be the first!
                  </td>
                </tr>
              ) : (
                entries.map((entry, index) => {
                  const globalRank = page * ITEMS_PER_PAGE + index + 1;
                  const isCurrent = entry.username === currentUsername;
                  let rowClass = isCurrent ? "bg-[var(--color-secondary-container)] font-bold shadow-sm" : "border-b border-[var(--color-sepia)] hover:bg-[var(--color-surface-container-low)] transition-colors";
                  
                  // Highlight top 3 subtly
                  if (globalRank === 1 && !isCurrent) rowClass += " bg-yellow-50/50";
                  if (globalRank === 2 && !isCurrent) rowClass += " bg-slate-50/50";
                  if (globalRank === 3 && !isCurrent) rowClass += " bg-amber-50/50";
                  
                  return (
                    <tr 
                      key={index} 
                      className={`${rowClass} opacity-0 animate-modal-in`} 
                      style={{ animationDelay: `${index * 40}ms`, animationFillMode: 'forwards' }}
                    >
                      <td className="py-3 px-2">{getRankMedal(globalRank)}</td>
                      <td className="py-3 px-2 text-[var(--color-primary)]">{entry.username} {isCurrent && "(You)"}</td>
                      <td className="py-3 px-2 text-center">{entry.guesses}</td>
                      <td className="py-3 px-2 text-right tabular-nums">{formatTime(entry.time_seconds)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between items-center mb-8">
          <button 
            onClick={handlePrev}
            disabled={page === 0 || loading}
            className="flex items-center gap-1 px-4 py-2 text-sm font-bold text-[var(--color-rizal-brown)] disabled:opacity-30 transition-opacity"
          >
            <ChevronLeft size={16} /> Previous
          </button>
          <span className="text-sm text-[var(--color-on-surface-variant)]">Page {page + 1}</span>
          <button 
            onClick={handleNext}
            disabled={!hasNext || loading}
            className="flex items-center gap-1 px-4 py-2 text-sm font-bold text-[var(--color-rizal-brown)] disabled:opacity-30 transition-opacity"
          >
            Next <ChevronRight size={16} />
          </button>
        </div>

        <div className="text-center">
          <button 
            onClick={() => router.push('/game')}
            className="inline-flex items-center gap-2 px-6 py-3 border border-[var(--color-rizal-brown)] text-[var(--color-rizal-brown)] font-bold rounded-lg hover:bg-[var(--color-surface-variant)] transition-colors"
          >
            <ArrowLeft size={18} /> Back to Game
          </button>
        </div>

      </div>
    </div>
  );
}
