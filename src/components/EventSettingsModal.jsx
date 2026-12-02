import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';

export default function EventSettingsModal({ currentTitle, onClose, onSave }) {
    const [title, setTitle] = useState(currentTitle);
    const [passcode, setPasscode] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({ newTitle: title, newPasscode: passcode });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-[#131720] border border-white/10 p-5 shadow-2xl">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-cyan-400" />
                        <span>Hackathon & Security Settings</span>
                    </h3>
                    <button onClick={onClose} className="text-neutral-500 hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                            Hackathon Title
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-500"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                            Judge Portal Passcode
                        </label>
                        <input
                            type="password"
                            autoComplete="new-password"
                            value={passcode}
                            onChange={(e) => setPasscode(e.target.value)}
                            placeholder="New passcode (leave empty to keep current)"
                            className="w-full px-3.5 py-2 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-500"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                            Minimum 8 characters. Applies to all devices immediately. Share only with judges.
                        </p>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-3.5 py-2 rounded-xl bg-white/[0.05] text-xs text-neutral-300 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white cursor-pointer"
                        >
                            Save Settings
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}