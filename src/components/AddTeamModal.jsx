import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function AddTeamModal({ onClose, onSubmit }) {
    const [teamName, setTeamName] = useState('');
    const [projectName, setProjectName] = useState('');
    const [members, setMembers] = useState('');
    const [setAsEvaluating, setSetAsEvaluating] = useState(true);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!teamName.trim()) return;
        onSubmit({ teamName, projectName, members, setAsEvaluating });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-[#131720] border border-white/10 overflow-hidden shadow-2xl">
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
                    <h3 className="text-sm font-bold text-white">Register New Team</h3>
                    <button onClick={onClose} className="text-neutral-500 hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                            Team Name *
                        </label>
                        <input
                            type="text"
                            value={teamName}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="e.g., Cyber Pioneers"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-500"
                            required
                            autoFocus
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                            Project Title / Track
                        </label>
                        <input
                            type="text"
                            value={projectName}
                            onChange={(e) => setProjectName(e.target.value)}
                            placeholder="e.g., AI Health Diagnostics"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-500"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                            Team Members
                        </label>
                        <input
                            type="text"
                            value={members}
                            onChange={(e) => setMembers(e.target.value)}
                            placeholder="e.g., Ali, Sara, Ahmed"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-500"
                        />
                    </div>

                    <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={setAsEvaluating}
                            onChange={(e) => setSetAsEvaluating(e.target.checked)}
                            className="rounded accent-cyan-500"
                        />
                        <span className="text-xs text-neutral-300">
                            Set as live <span className="text-amber-300 font-medium">"Currently Evaluating"</span> team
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
                            Add Team
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}