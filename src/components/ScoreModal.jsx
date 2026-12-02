import React, { useState } from 'react';
import { X } from 'lucide-react';
import { CRITERIA, calculateTotal, formatScore } from '../config/criteria';

export default function ScoreModal({ team, onClose, onSave }) {
    const [teamName, setTeamName] = useState(team.teamName || '');
    const [projectName, setProjectName] = useState(team.projectName || '');
    const [members, setMembers] = useState(team.members || '');
    const [isEvaluating, setIsEvaluating] = useState(Boolean(team.isEvaluating));
    const [scores, setScores] = useState(() =>
        Object.fromEntries(CRITERIA.map((c) => [c.id, team.scores?.[c.id] ?? 0]))
    );

    const totalScore = calculateTotal(scores);

    const handleScoreInput = (criterionId, max, rawVal) => {
        if (rawVal === '') {
            setScores((prev) => ({ ...prev, [criterionId]: 0 }));
            return;
        }
        const parsed = parseFloat(rawVal);
        if (Number.isNaN(parsed)) return;
        const clamped = Math.max(0, Math.min(max, parsed));
        setScores((prev) => ({ ...prev, [criterionId]: clamped }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!teamName.trim()) return;
        onSave(team.id, { teamName, projectName, members, scores, isEvaluating });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <div className="w-full max-w-lg rounded-2xl bg-[#131720] border border-white/10 overflow-hidden shadow-2xl my-auto">
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
                    <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                            Judge Rubric Evaluation
                        </span>
                        <h3 className="text-base font-bold text-white">{team.teamName}</h3>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="px-3 py-1 rounded-xl bg-[#0c0e12] border border-cyan-500/30 tabular-nums">
                            <span className="text-lg font-extrabold text-white">{formatScore(totalScore)}</span>
                            <span className="text-xs text-neutral-400"> /100</span>
                        </div>
                        <button onClick={onClose} className="text-neutral-500 hover:text-white">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                            <label className="block text-[10px] font-semibold uppercase text-neutral-400 mb-1">Team Name</label>
                            <input
                                type="text"
                                value={teamName}
                                onChange={(e) => setTeamName(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0c0e12] border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-semibold uppercase text-neutral-400 mb-1">Project</label>
                            <input
                                type="text"
                                value={projectName}
                                onChange={(e) => setProjectName(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0c0e12] border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-semibold uppercase text-neutral-400 mb-1">Members</label>
                            <input
                                type="text"
                                value={members}
                                onChange={(e) => setMembers(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0c0e12] border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
                            />
                        </div>
                    </div>

                    <div className="space-y-2.5 pt-1">
                        {CRITERIA.map((c) => {
                            const val = scores[c.id] ?? 0;
                            return (
                                <div
                                    key={c.id}
                                    className="p-3 rounded-xl bg-[#0c0e12]/90 border border-white/[0.06]"
                                >
                                    <div className="flex items-center justify-between gap-3 mb-2">
                                        <span className="text-xs font-semibold text-neutral-200">{c.label}</span>
                                        <div className="flex items-center gap-1.5 tabular-nums">
                                            <input
                                                type="number"
                                                step="0.5"
                                                min={0}
                                                max={c.max}
                                                value={val}
                                                onChange={(e) => handleScoreInput(c.id, c.max, e.target.value)}
                                                className="w-16 px-2 py-1 rounded-lg bg-[#161b26] border border-white/15 text-right text-sm font-bold text-white focus:outline-none focus:border-cyan-500"
                                            />
                                            <span className="text-xs text-neutral-500">/{c.max}</span>
                                        </div>
                                    </div>
                                    <input
                                        type="range"
                                        step="0.5"
                                        min={0}
                                        max={c.max}
                                        value={val}
                                        onChange={(e) => handleScoreInput(c.id, c.max, e.target.value)}
                                        className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                                    />
                                </div>
                            );
                        })}
                    </div>

                    <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={isEvaluating}
                            onChange={(e) => setIsEvaluating(e.target.checked)}
                            className="rounded accent-amber-400"
                        />
                        <span className="text-xs text-neutral-300">
                            Broadcast <span className="text-amber-300 font-medium">"Currently Evaluating: {teamName || 'Team'}"</span> live
                        </span>
                    </label>

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/[0.07]">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-neutral-300 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-xs font-semibold text-white cursor-pointer"
                        >
                            Publish Marks Live
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}