import React from 'react';

export default function CircularRankBadge({ rank }) {
    if (rank === 1) {
        return (
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-400 text-[#0c0e12] text-xs font-extrabold shadow-sm">
                1
            </span>
        );
    }
    if (rank === 2) {
        return (
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-300 text-[#0c0e12] text-xs font-extrabold">
                2
            </span>
        );
    }
    if (rank === 3) {
        return (
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700 text-white text-xs font-extrabold">
                3
            </span>
        );
    }
    return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/[0.05] text-neutral-400 text-xs font-bold">
            {rank}
        </span>
    );
}