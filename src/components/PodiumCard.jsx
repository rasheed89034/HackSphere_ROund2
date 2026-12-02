import React from 'react';
import { formatScore } from '../config/criteria';

export default function PodiumCard({ team, place, orderClass, canEdit, onScoreClick }) {
    const styles = {
        1: {
            border: 'border-amber-400/40',
            bg: 'bg-gradient-to-b from-amber-500/[0.12] via-[#131720]/95 to-[#11151d]/95',
            badgeBg: 'bg-amber-400 text-[#0c0e12]',
            scoreColor: 'text-amber-300',
            label: '1ST PLACE • LEADER',
            elevation: 'md:pb-7'
        },
        2: {
            border: 'border-slate-400/30',
            bg: 'bg-gradient-to-b from-slate-400/[0.08] via-[#131720]/95 to-[#11151d]/95',
            badgeBg: 'bg-slate-300 text-[#0c0e12]',
            scoreColor: 'text-slate-200',
            label: '2ND PLACE',
            elevation: ''
        },
        3: {
            border: 'border-orange-500/30',
            bg: 'bg-gradient-to-b from-orange-500/[0.08] via-[#131720]/95 to-[#11151d]/95',
            badgeBg: 'bg-amber-700 text-white',
            scoreColor: 'text-orange-300',
            label: '3RD PLACE',
            elevation: ''
        }
    }[place];

    return (
        <div
            className={`${orderClass} ${styles.elevation} rounded-2xl ${styles.bg} border ${styles.border} p-5 backdrop-blur-xl shadow-xl relative transition-transform hover:-translate-y-0.5`}
        >
            <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-neutral-400">
                    {styles.label}
                </span>
                <span
                    className={`w-6 h-6 rounded-full ${styles.badgeBg} text-xs font-extrabold flex items-center justify-center shadow`}
                >
                    {place}
                </span>
            </div>

            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="text-lg font-extrabold text-white truncate">{team.teamName}</h3>
                    {team.projectName && (
                        <p className="text-xs text-cyan-400/90 font-medium truncate mt-0.5">
                            {team.projectName}
                        </p>
                    )}
                    {team.members && (
                        <p className="text-[11px] text-neutral-500 truncate mt-1">{team.members}</p>
                    )}
                </div>

                <div className="text-right shrink-0 tabular-nums">
                    <div className={`text-2xl font-black ${styles.scoreColor}`}>
                        {formatScore(team.totalScore)}
                    </div>
                    <div className="text-[10px] font-semibold text-neutral-500 uppercase">/ 100 PTS</div>
                </div>
            </div>

            {canEdit && (
                <div className="mt-4 pt-3 border-t border-white/[0.06] flex justify-end">
                    <button
                        onClick={onScoreClick}
                        className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                        Edit Marks →
                    </button>
                </div>
            )}
        </div>
    );
}