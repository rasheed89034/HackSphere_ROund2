// import React, { useState, useEffect, useMemo, useRef } from 'react';
// import {
//     Search, Lock, Unlock, Plus, Trash2, CheckCircle2, Copy, Check,
//     Sliders, Eye, ShieldCheck, X, AlertCircle, Download,
//     Settings, Trophy, Users, Radio, Eraser
// } from 'lucide-react';

// import { CRITERIA, formatScore, calculateTotal, defaultScores, sanitizeScores } from './config/criteria';
// import PodiumCard from './components/PodiumCard';
// import CircularRankBadge from './components/CircularRankBadge';
// import AddTeamModal from './components/AddTeamModal';
// import ScoreModal from './components/ScoreModal';
// import EventSettingsModal from './components/EventSettingsModal';
// import ConfirmModal from './components/ConfirmModal';

// const BACKEND_URL = import.meta.env?.VITE_BACKEND_URL || '';

// export default function App() {
//     const getInitialMode = () => {
//         try {
//             const params = new URLSearchParams(window.location.search);
//             const modeParam = params.get('mode') || params.get('view');
//             return modeParam === 'judge' ? 'judge' : 'public';
//         } catch {
//             return 'public';
//         }
//     };

//     const [teams, setTeams] = useState([]);
//     const [eventTitle, setEventTitle] = useState('HackShpere');
//     const [loading, setLoading] = useState(true);
//     const [syncStatus, setSyncStatus] = useState('connecting');
//     const activePasscodeRef = useRef(''); // lives in memory only, never stored

//     const [routeMode, setRouteMode] = useState(getInitialMode);
//     const [isJudgeAuthenticated, setIsJudgeAuthenticated] = useState(false);
//     const [pinInput, setPinInput] = useState('');
//     const [pinError, setPinError] = useState('');
//     const [showJudgeLoginModal, setShowJudgeLoginModal] = useState(false);

//     const [searchQuery, setSearchQuery] = useState('');
//     const [copiedLink, setCopiedLink] = useState(false);
//     const [editingTeam, setEditingTeam] = useState(null);
//     const [isAddModalOpen, setIsAddModalOpen] = useState(false);
//     const [isSettingsOpen, setIsSettingsOpen] = useState(false);
//     const [confirmAction, setConfirmAction] = useState(null);
//     const [toast, setToast] = useState(null);

//     const showToast = (message, type = 'success') => {
//         setToast({ message, type, id: Date.now() });
//         setTimeout(() => {
//             setToast((prev) => (prev && Date.now() - prev.id >= 3200 ? null : prev));
//         }, 3300);
//     };

//     const switchRouteMode = (targetMode) => {
//         setRouteMode(targetMode);
//         try {
//             const url = new URL(window.location.href);
//             if (targetMode === 'judge') {
//                 url.searchParams.set('mode', 'judge');
//             } else {
//                 url.searchParams.delete('mode');
//                 url.searchParams.delete('view');
//             }
//             window.history.replaceState({}, '', url.toString());
//         } catch { }
//     };

//     const syncFromRenderServer = async () => {
//         try {
//             const res = await fetch(`${BACKEND_URL}/api/state`);
//             if (!res.ok) throw new Error('Server unreachable');
//             const data = await res.json();
//             setTeams(Array.isArray(data.teams) ? data.teams : []);
//             if (data.eventTitle) setEventTitle(data.eventTitle);
//             setSyncStatus('live');
//             setLoading(false);
//         } catch {
//             try {
//                 const saved = localStorage.getItem('hackshere_state');
//                 if (saved) {
//                     const parsed = JSON.parse(saved);
//                     setTeams(parsed.teams || []);
//                     if (parsed.eventTitle) setEventTitle(parsed.eventTitle);
//                 }
//             } catch { }
//             setSyncStatus('local');
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         syncFromRenderServer();

//         let eventSource = null;
//         try {
//             eventSource = new EventSource(`${BACKEND_URL}/api/stream`);
//             eventSource.onmessage = (event) => {
//                 const data = JSON.parse(event.data);
//                 setTeams(Array.isArray(data.teams) ? data.teams : []);
//                 if (data.eventTitle) setEventTitle(data.eventTitle);
//                 setSyncStatus('live');
//                 setLoading(false);
//             };
//             // Do not close on error: the browser reconnects automatically
//             // (needed when the Render server wakes up or restarts).
//             eventSource.onerror = () => { };
//         } catch { }

//         const handleStorage = (e) => {
//             if (e.key === 'hackshere_state' && e.newValue) {
//                 const parsed = JSON.parse(e.newValue);
//                 setTeams(parsed.teams || []);
//                 if (parsed.eventTitle) setEventTitle(parsed.eventTitle);
//             }
//         };
//         window.addEventListener('storage', handleStorage);

//         return () => {
//             if (eventSource) eventSource.close();
//             window.removeEventListener('storage', handleStorage);
//         };
//     }, []);

//     const saveLocalFallback = (nextTeams, nextTitle = eventTitle) => {
//         try {
//             localStorage.setItem(
//                 'hackshere_state',
//                 JSON.stringify({ teams: nextTeams, eventTitle: nextTitle })
//             );
//         } catch { }
//     };

//     const allRankedTeams = useMemo(() => {
//         const enriched = teams.map((t) => ({ ...t, totalScore: calculateTotal(t.scores) }));
//         enriched.sort((a, b) => {
//             if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
//             return (a.teamName || '').localeCompare(b.teamName || '');
//         });
//         return enriched.map((t, idx) => ({ ...t, rank: idx + 1 }));
//     }, [teams]);

//     const podiumTeams = useMemo(() => allRankedTeams.slice(0, 3), [allRankedTeams]);

//     const filteredTeams = useMemo(() => {
//         const q = searchQuery.toLowerCase().trim();
//         if (!q) return allRankedTeams;
//         return allRankedTeams.filter(
//             (t) =>
//                 t.teamName?.toLowerCase().includes(q) ||
//                 t.projectName?.toLowerCase().includes(q) ||
//                 t.members?.toLowerCase().includes(q)
//         );
//     }, [allRankedTeams, searchQuery]);

//     const currentlyEvaluatingTeam = useMemo(
//         () => teams.find((t) => t.isEvaluating) || null,
//         [teams]
//     );

//     const handleJudgeLogin = async (e) => {
//         e.preventDefault();
//         const entered = pinInput.trim();
//         if (!entered) return;

//         // The passcode is only ever checked by the server, never in the browser.
//         if (syncStatus !== 'live') {
//             setPinError('Live server not reachable yet. Please try again in a moment.');
//             return;
//         }

//         try {
//             const res = await fetch(`${BACKEND_URL}/api/judge/verify`, {
//                 method: 'POST',
//                 headers: { 'Content-Type': 'application/json' },
//                 body: JSON.stringify({ passcode: entered })
//             });
//             if (res.status === 429) {
//                 setPinError('Too many attempts. Please wait a few minutes.');
//                 return;
//             }
//             if (!res.ok) {
//                 setPinError('Invalid judge passcode');
//                 return;
//             }
//             activePasscodeRef.current = entered;
//             setIsJudgeAuthenticated(true);
//             setPinError('');
//             setPinInput('');
//             setShowJudgeLoginModal(false);
//             switchRouteMode('judge');
//             showToast('Judge Portal unlocked. Live editing enabled');
//         } catch {
//             setPinError('Could not verify passcode with server');
//         }
//     };

//     const handleLockJudgeConsole = () => {
//         setIsJudgeAuthenticated(false);
//         switchRouteMode('public');
//         showToast('Console locked — Returned to Read-Only Participant View');
//     };

//     const handleCopyParticipantLink = () => {
//         try {
//             const url = new URL(window.location.href);
//             url.searchParams.delete('mode');
//             url.searchParams.delete('view');
//             navigator.clipboard.writeText(url.toString());
//             setCopiedLink(true);
//             showToast('Clean Participant Link copied! Safe to share publicly.');
//             setTimeout(() => setCopiedLink(false), 2500);
//         } catch {
//             showToast('Participant link ready (no judge params)', 'success');
//         }
//     };

//     const handleAddTeam = async ({ teamName, projectName, members, setAsEvaluating }) => {
//         if (!isJudgeAuthenticated) return;

//         if (syncStatus === 'live') {
//             try {
//                 const res = await fetch(`${BACKEND_URL}/api/teams`, {
//                     method: 'POST',
//                     headers: {
//                         'Content-Type': 'application/json',
//                         'x-judge-passcode': activePasscodeRef.current
//                     },
//                     body: JSON.stringify({ teamName, projectName, members, setAsEvaluating })
//                 });
//                 if (!res.ok) throw new Error('Unauthorized');
//                 showToast(`Added "${teamName}" to ${eventTitle}`);
//             } catch {
//                 showToast('Failed to add team on server', 'error');
//             }
//         } else {
//             const newTeam = {
//                 id: `team-${Date.now()}`,
//                 teamName: teamName.trim(),
//                 projectName: projectName.trim(),
//                 members: members.trim(),
//                 scores: defaultScores(),
//                 isEvaluating: Boolean(setAsEvaluating),
//                 updatedAt: Date.now()
//             };
//             setTeams((prev) => {
//                 const cleared = setAsEvaluating ? prev.map((t) => ({ ...t, isEvaluating: false })) : prev;
//                 const next = [newTeam, ...cleared];
//                 saveLocalFallback(next);
//                 return next;
//             });
//             showToast(`Added "${teamName}"`);
//         }
//         setIsAddModalOpen(false);
//     };

//     const handleSaveScores = async (teamId, updatedData) => {
//         if (!isJudgeAuthenticated) return;

//         const sanitizedScores = sanitizeScores(updatedData.scores);

//         const payload = {
//             teamName: updatedData.teamName.trim(),
//             projectName: updatedData.projectName?.trim() || '',
//             members: updatedData.members?.trim() || '',
//             scores: sanitizedScores,
//             isEvaluating: Boolean(updatedData.isEvaluating)
//         };

//         if (syncStatus === 'live') {
//             try {
//                 const res = await fetch(`${BACKEND_URL}/api/teams/${teamId}`, {
//                     method: 'PUT',
//                     headers: {
//                         'Content-Type': 'application/json',
//                         'x-judge-passcode': activePasscodeRef.current
//                     },
//                     body: JSON.stringify(payload)
//                 });
//                 if (!res.ok) throw new Error('Failed');
//                 showToast(`Published live marks for "${payload.teamName}"`);
//             } catch {
//                 showToast('Failed to publish marks', 'error');
//             }
//         } else {
//             setTeams((prev) => {
//                 const next = prev.map((t) => {
//                     if (t.id === teamId) return { ...t, ...payload, updatedAt: Date.now() };
//                     if (payload.isEvaluating) return { ...t, isEvaluating: false };
//                     return t;
//                 });
//                 saveLocalFallback(next);
//                 return next;
//             });
//             showToast(`Updated marks for "${payload.teamName}"`);
//         }
//         setEditingTeam(null);
//     };

//     const handleToggleEvaluating = async (targetTeam) => {
//         if (!isJudgeAuthenticated) return;
//         const nextState = !targetTeam.isEvaluating;

//         if (syncStatus === 'live') {
//             try {
//                 await fetch(`${BACKEND_URL}/api/teams/${targetTeam.id}/evaluating`, {
//                     method: 'PATCH',
//                     headers: {
//                         'Content-Type': 'application/json',
//                         'x-judge-passcode': activePasscodeRef.current
//                     },
//                     body: JSON.stringify({ isEvaluating: nextState })
//                 });
//                 showToast(
//                     nextState
//                         ? `Live status: Currently Evaluating ${targetTeam.teamName}`
//                         : 'Live status set to Standby'
//                 );
//             } catch { }
//         } else {
//             setTeams((prev) => {
//                 const next = prev.map((t) =>
//                     t.id === targetTeam.id ? { ...t, isEvaluating: nextState } : { ...t, isEvaluating: false }
//                 );
//                 saveLocalFallback(next);
//                 return next;
//             });
//         }
//     };

//     const handleDeleteTeam = async (team) => {
//         if (!isJudgeAuthenticated) return;
//         if (syncStatus === 'live') {
//             try {
//                 await fetch(`${BACKEND_URL}/api/teams/${team.id}`, {
//                     method: 'DELETE',
//                     headers: { 'x-judge-passcode': activePasscodeRef.current }
//                 });
//                 showToast(`Deleted "${team.teamName}"`);
//             } catch {
//                 showToast('Error deleting team', 'error');
//             }
//         } else {
//             setTeams((prev) => {
//                 const next = prev.filter((t) => t.id !== team.id);
//                 saveLocalFallback(next);
//                 return next;
//             });
//             showToast(`Deleted "${team.teamName}"`);
//         }
//         setConfirmAction(null);
//     };

//     const handleClearAllTeams = async () => {
//         if (!isJudgeAuthenticated) return;
//         if (syncStatus === 'live') {
//             try {
//                 await fetch(`${BACKEND_URL}/api/teams`, {
//                     method: 'DELETE',
//                     headers: { 'x-judge-passcode': activePasscodeRef.current }
//                 });
//                 showToast('Leaderboard cleared for fresh hackathon');
//             } catch { }
//         } else {
//             setTeams([]);
//             saveLocalFallback([]);
//             showToast('Leaderboard cleared');
//         }
//         setConfirmAction(null);
//     };

//     const handleSaveSettings = async ({ newTitle, newPasscode }) => {
//         if (!isJudgeAuthenticated) return;
//         const cleanTitle = newTitle.trim() || eventTitle;
//         const cleanPin = newPasscode.trim(); // empty = keep the current passcode

//         if (cleanPin && cleanPin.length < 8) {
//             showToast('Passcode must be at least 8 characters', 'error');
//             return;
//         }

//         if (syncStatus === 'live') {
//             try {
//                 const body = { eventTitle: cleanTitle };
//                 if (cleanPin) body.newPasscode = cleanPin;
//                 const res = await fetch(`${BACKEND_URL}/api/settings`, {
//                     method: 'PUT',
//                     headers: {
//                         'Content-Type': 'application/json',
//                         'x-judge-passcode': activePasscodeRef.current
//                     },
//                     body: JSON.stringify(body)
//                 });
//                 if (!res.ok) throw new Error('Failed');
//                 if (cleanPin) activePasscodeRef.current = cleanPin;
//                 setEventTitle(cleanTitle);
//             } catch {
//                 showToast('Failed to save settings', 'error');
//                 return;
//             }
//         } else {
//             setEventTitle(cleanTitle);
//             saveLocalFallback(teams, cleanTitle);
//         }
//         setIsSettingsOpen(false);
//         showToast(cleanPin ? 'Title and judge passcode saved' : 'Title saved');
//     };

//     const handleExportCSV = () => {
//         const headers = [
//             'Rank', 'Team', 'Project', 'Members',
//             ...CRITERIA.map((c) => `${c.label} (${c.max})`),
//             'Total /100'
//         ];
//         const q = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
//         const rows = allRankedTeams.map((t) => [
//             t.rank,
//             q(t.teamName),
//             q(t.projectName),
//             q(t.members),
//             ...CRITERIA.map((c) => formatScore(t.scores?.[c.id])),
//             formatScore(t.totalScore)
//         ]);
//         const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
//         const link = document.createElement('a');
//         link.setAttribute('href', encodeURI(csv));
//         link.setAttribute('download', `${eventTitle.replace(/\s+/g, '_')}_Results.csv`);
//         document.body.appendChild(link);
//         link.click();
//         document.body.removeChild(link);
//         showToast('Standings exported to CSV');
//     };

//     const isShowingJudgeConsole = routeMode === 'judge' && isJudgeAuthenticated;
//     const tableCols = CRITERIA.length + 3 + (isShowingJudgeConsole ? 1 : 0);

//     return (
//         <div className="min-h-screen bg-[#0c0e12] text-white relative overflow-x-hidden">
//             {toast && (
//                 <div className="fixed bottom-5 right-5 z-50">
//                     <div
//                         className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-2xl backdrop-blur-md ${toast.type === 'error'
//                             ? 'bg-[#1c1315]/95 border-rose-500/40 text-rose-200'
//                             : 'bg-[#141820]/95 border-cyan-500/30 text-neutral-100'
//                             }`}
//                     >
//                         {toast.type === 'error' ? (
//                             <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
//                         ) : (
//                             <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
//                         )}
//                         <span>{toast.message}</span>
//                     </div>
//                 </div>
//             )}

//             <div className="relative z-10 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-16">
//                 {isJudgeAuthenticated && (
//                     <div className="mb-7 px-4 py-3 rounded-xl bg-gradient-to-r from-[#131b24] via-[#151d26] to-[#131b24] border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
//                         <div className="flex items-center gap-2.5 text-xs">
//                             <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-semibold">
//                                 <ShieldCheck className="w-3.5 h-3.5" />
//                                 JUDGE PORTAL UNLOCKED
//                             </span>
//                             <span className="text-neutral-400 hidden md:inline">
//                                 {isShowingJudgeConsole
//                                     ? 'Changes sync live to all participants. Public links remain strictly read-only.'
//                                     : 'Previewing the locked Read-Only Participant View.'}
//                             </span>
//                         </div>

//                         <div className="flex flex-wrap items-center gap-2">
//                             <button
//                                 onClick={handleCopyParticipantLink}
//                                 className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1b222c] hover:bg-[#232c38] border border-white/10 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
//                             >
//                                 {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
//                                 <span>Copy Participant Share Link</span>
//                             </button>

//                             {isShowingJudgeConsole ? (
//                                 <button
//                                     onClick={() => switchRouteMode('public')}
//                                     className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1b222c] hover:bg-[#232c38] border border-white/10 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
//                                 >
//                                     <Eye className="w-3.5 h-3.5 text-neutral-400" />
//                                     <span>Participant Preview</span>
//                                 </button>
//                             ) : (
//                                 <button
//                                     onClick={() => switchRouteMode('judge')}
//                                     className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors cursor-pointer"
//                                 >
//                                     <Sliders className="w-3.5 h-3.5" />
//                                     <span>Judge Console</span>
//                                 </button>
//                             )}

//                             <button
//                                 onClick={handleLockJudgeConsole}
//                                 className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-medium text-rose-300 transition-colors cursor-pointer"
//                             >
//                                 <Lock className="w-3.5 h-3.5" />
//                                 <span>Lock</span>
//                             </button>
//                         </div>
//                     </div>
//                 )}

//                 <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-9">
//                     <div>
//                         <div className="flex items-center gap-3">
//                             <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/30 flex items-center justify-center shadow-inner">
//                                 <Trophy className="w-5 h-5 text-cyan-400" />
//                             </div>
//                             <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-neutral-100 to-neutral-400 bg-clip-text text-transparent">
//                                 {eventTitle}
//                             </h1>
//                             {isShowingJudgeConsole && (
//                                 <button
//                                     onClick={() => setIsSettingsOpen(true)}
//                                     className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-neutral-400 hover:text-white transition-colors cursor-pointer"
//                                 >
//                                     <Settings className="w-4 h-4" />
//                                 </button>
//                             )}
//                         </div>

//                         <div className="flex items-center gap-2.5 mt-3">
//                             <span className="relative flex h-3 w-3 items-center justify-center">
//                                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-50" />
//                                 <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
//                             </span>
//                             <span className="text-[11px] font-bold tracking-[0.16em] text-emerald-400 uppercase">
//                                 LIVE • SYNCING IN REALTIME
//                             </span>
//                             <span className="text-[11px] text-neutral-600 hidden sm:inline">
//                                 • {allRankedTeams.length} {allRankedTeams.length === 1 ? 'Team' : 'Teams'} Competing
//                             </span>
//                         </div>
//                     </div>

//                     <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
//                         <div className="relative w-full sm:w-64">
//                             <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
//                             <input
//                                 type="text"
//                                 value={searchQuery}
//                                 onChange={(e) => setSearchQuery(e.target.value)}
//                                 placeholder="Search team or member..."
//                                 className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-[#13171f]/90 border border-white/[0.08] text-xs sm:text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-cyan-500/50 transition-colors backdrop-blur-md"
//                             />
//                             {searchQuery && (
//                                 <button
//                                     onClick={() => setSearchQuery('')}
//                                     className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300"
//                                 >
//                                     <X className="w-3.5 h-3.5" />
//                                 </button>
//                             )}
//                         </div>

//                         {currentlyEvaluatingTeam ? (
//                             <div className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300 whitespace-nowrap shadow-sm">
//                                 <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
//                                 <span>Currently Evaluating: {currentlyEvaluatingTeam.teamName}</span>
//                             </div>
//                         ) : (
//                             <div className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-medium text-neutral-400 whitespace-nowrap">
//                                 <Radio className="w-3.5 h-3.5 text-cyan-400/70" />
//                                 <span>Status: Standby</span>
//                             </div>
//                         )}
//                     </div>
//                 </header>

//                 {isShowingJudgeConsole && (
//                     <div className="mb-7 p-4 rounded-2xl bg-[#131720]/90 border border-white/[0.08] backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
//                         <div>
//                             <h2 className="text-sm font-bold text-white flex items-center gap-2">
//                                 <Sliders className="w-4 h-4 text-cyan-400" />
//                                 <span>Judges Evaluation Control Panel</span>
//                             </h2>
//                             <p className="text-xs text-neutral-400 mt-0.5">
//                                 Add teams, upload rubric scores (max 100 pts), or highlight the live team being evaluated.
//                             </p>
//                         </div>

//                         <div className="flex flex-wrap items-center gap-2">
//                             <button
//                                 onClick={() => setIsAddModalOpen(true)}
//                                 className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
//                             >
//                                 <Plus className="w-3.5 h-3.5" />
//                                 <span>Add Team</span>
//                             </button>

//                             <button
//                                 onClick={handleExportCSV}
//                                 className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-neutral-200 text-xs font-medium transition-colors cursor-pointer"
//                             >
//                                 <Download className="w-3.5 h-3.5 text-cyan-400" />
//                                 <span>Export CSV</span>
//                             </button>

//                             {teams.length > 0 && (
//                                 <button
//                                     onClick={() => setConfirmAction({ type: 'clear' })}
//                                     className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-xs font-medium transition-colors cursor-pointer"
//                                 >
//                                     <Eraser className="w-3.5 h-3.5" />
//                                     <span>Clear All</span>
//                                 </button>
//                             )}
//                         </div>
//                     </div>
//                 )}

//                 {routeMode === 'judge' && !isJudgeAuthenticated ? (
//                     <div className="max-w-md mx-auto my-12 p-7 rounded-2xl bg-[#131720]/95 border border-white/10 shadow-2xl backdrop-blur-xl">
//                         <div className="flex items-center gap-3 mb-4">
//                             <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
//                                 <Lock className="w-5 h-5 text-cyan-400" />
//                             </div>
//                             <div>
//                                 <h2 className="text-base font-bold text-white">{eventTitle} Judge Portal</h2>
//                                 <p className="text-xs text-neutral-400">Participants can only view standings in read-only mode.</p>
//                             </div>
//                         </div>

//                         <form onSubmit={handleJudgeLogin} className="space-y-4">
//                             <div>
//                                 <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
//                                     Enter Judge Passcode
//                                 </label>
//                                 <input
//                                     type="password"
//                                     value={pinInput}
//                                     onChange={(e) => setPinInput(e.target.value)}
//                                     placeholder="Judge passcode"
//                                     className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white tracking-widest focus:outline-none focus:border-cyan-500"
//                                     autoFocus
//                                 />
//                                 {pinError && <p className="text-xs text-rose-400 mt-1.5">{pinError}</p>}
//                             </div>

//                             <div className="flex items-center gap-2.5 pt-1">
//                                 <button
//                                     type="button"
//                                     onClick={() => switchRouteMode('public')}
//                                     className="flex-1 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-neutral-300 transition-colors cursor-pointer"
//                                 >
//                                     Public Leaderboard
//                                 </button>
//                                 <button
//                                     type="submit"
//                                     className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors cursor-pointer"
//                                 >
//                                     Unlock Portal
//                                 </button>
//                             </div>
//                         </form>
//                     </div>
//                 ) : (
//                     <>
//                         {!loading && podiumTeams.length > 0 && !searchQuery && (
//                             <section className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
//                                 {[
//                                     { team: podiumTeams[1], place: 2, orderClass: 'order-2 md:order-1' },
//                                     { team: podiumTeams[0], place: 1, orderClass: 'order-1 md:order-2' },
//                                     { team: podiumTeams[2], place: 3, orderClass: 'order-3 md:order-3' }
//                                 ].map(({ team, place, orderClass }) => {
//                                     if (!team) return <div key={place} className={`hidden md:block ${orderClass}`} />;
//                                     return (
//                                         <PodiumCard
//                                             key={team.id}
//                                             team={team}
//                                             place={place}
//                                             orderClass={orderClass}
//                                             canEdit={isShowingJudgeConsole}
//                                             onScoreClick={() => setEditingTeam(team)}
//                                         />
//                                     );
//                                 })}
//                             </section>
//                         )}

//                         <div className="rounded-2xl bg-[#12161f]/90 border border-white/[0.08] overflow-hidden shadow-2xl backdrop-blur-xl">
//                             <div className="overflow-x-auto">
//                                 <table className="w-full text-left border-collapse min-w-[1080px]">
//                                     <thead>
//                                         <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
//                                             <th className="py-4 pl-6 pr-3 w-16">#</th>
//                                             <th className="py-4 px-4 w-60">Team</th>
//                                             {CRITERIA.map((c) => (
//                                                 <th key={c.id} className="py-4 px-3 font-semibold leading-snug">
//                                                     <div>{c.label}</div>
//                                                     <div className="text-neutral-500 font-normal">/{c.max}</div>
//                                                 </th>
//                                             ))}
//                                             <th className="py-4 pl-4 pr-6 text-right">Total /100</th>
//                                             {isShowingJudgeConsole && (
//                                                 <th className="py-4 pl-2 pr-6 text-right w-48">Judge Controls</th>
//                                             )}
//                                         </tr>
//                                     </thead>

//                                     <tbody className="divide-y divide-white/[0.05]">
//                                         {loading ? (
//                                             [1, 2, 3, 4, 5].map((i) => (
//                                                 <tr key={i}>
//                                                     <td colSpan={tableCols} className="px-6 py-5">
//                                                         <div className="h-5 bg-white/[0.04] rounded-lg animate-pulse w-full" />
//                                                     </td>
//                                                 </tr>
//                                             ))
//                                         ) : filteredTeams.length === 0 ? (
//                                             <tr>
//                                                 <td colSpan={tableCols} className="px-6 py-16 text-center">
//                                                     {searchQuery ? (
//                                                         <p className="text-sm text-neutral-500">No teams matching "{searchQuery}".</p>
//                                                     ) : isShowingJudgeConsole ? (
//                                                         <div className="flex flex-col items-center gap-3">
//                                                             <p className="text-sm text-neutral-400">
//                                                                 No teams added yet. Click <span className="text-cyan-400 font-semibold">"+ Add Team"</span> to register your first hackathon team.
//                                                             </p>
//                                                             <button
//                                                                 onClick={() => setIsAddModalOpen(true)}
//                                                                 className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
//                                                             >
//                                                                 <Plus className="w-3.5 h-3.5" />
//                                                                 <span>Add Team</span>
//                                                             </button>
//                                                         </div>
//                                                     ) : (
//                                                         <p className="text-sm text-neutral-400">
//                                                             No teams registered yet — rankings will appear live once judges add teams and upload scores.
//                                                         </p>
//                                                     )}
//                                                 </td>
//                                             </tr>
//                                         ) : (
//                                             filteredTeams.map((team) => (
//                                                 <tr
//                                                     key={team.id}
//                                                     className={`transition-colors ${team.isEvaluating
//                                                         ? 'bg-amber-500/[0.06] hover:bg-amber-500/[0.09]'
//                                                         : 'hover:bg-white/[0.025]'
//                                                         }`}
//                                                 >
//                                                     <td className="py-4 pl-6 pr-3">
//                                                         <CircularRankBadge rank={team.rank} />
//                                                     </td>

//                                                     <td className="py-4 px-4">
//                                                         <div className="flex items-center gap-2">
//                                                             <span className="text-[15px] font-bold text-white tracking-tight">
//                                                                 {team.teamName}
//                                                             </span>
//                                                             {team.isEvaluating && (
//                                                                 <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
//                                                                     LIVE
//                                                                 </span>
//                                                             )}
//                                                         </div>
//                                                         {team.projectName && (
//                                                             <div className="text-xs text-cyan-400/80 font-medium mt-0.5 truncate max-w-[220px]">
//                                                                 {team.projectName}
//                                                             </div>
//                                                         )}
//                                                         {team.members && (
//                                                             <div className="text-[11px] text-neutral-500 mt-0.5 flex items-center gap-1 truncate max-w-[220px]">
//                                                                 <Users className="w-3 h-3 shrink-0" />
//                                                                 <span>{team.members}</span>
//                                                             </div>
//                                                         )}
//                                                     </td>

//                                                     {CRITERIA.map((c) => (
//                                                         <td
//                                                             key={c.id}
//                                                             className="py-4 px-3 text-[15px] font-semibold text-neutral-200 tabular-nums"
//                                                         >
//                                                             {formatScore(team.scores?.[c.id])}
//                                                         </td>
//                                                     ))}

//                                                     <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap tabular-nums">
//                                                         <span className="text-[16px] font-extrabold text-white">
//                                                             {formatScore(team.totalScore)}
//                                                         </span>
//                                                         <span className="text-[11px] font-medium text-neutral-500 ml-1">
//                                                             /100
//                                                         </span>
//                                                     </td>

//                                                     {isShowingJudgeConsole && (
//                                                         <td className="py-4 pl-2 pr-6 text-right whitespace-nowrap">
//                                                             <div className="inline-flex items-center justify-end gap-1.5">
//                                                                 <button
//                                                                     onClick={() => handleToggleEvaluating(team)}
//                                                                     className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${team.isEvaluating
//                                                                         ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
//                                                                         : 'bg-white/[0.04] border-white/10 text-neutral-400 hover:text-white'
//                                                                         }`}
//                                                                 >
//                                                                     {team.isEvaluating ? 'Evaluating' : 'Set Live'}
//                                                                 </button>

//                                                                 <button
//                                                                     onClick={() => setEditingTeam(team)}
//                                                                     className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/30 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer"
//                                                                 >
//                                                                     Score
//                                                                 </button>

//                                                                 <button
//                                                                     onClick={() => setConfirmAction({ type: 'delete', team })}
//                                                                     className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/30 text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
//                                                                 >
//                                                                     <Trash2 className="w-3.5 h-3.5" />
//                                                                 </button>
//                                                             </div>
//                                                         </td>
//                                                     )}
//                                                 </tr>
//                                             ))
//                                         )}
//                                     </tbody>
//                                 </table>
//                             </div>
//                         </div>
//                     </>
//                 )}
//             </div>

//             <footer className="relative z-10 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-500">
//                 <div className="flex items-center gap-2">
//                     <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
//                     <span>
//                         {eventTitle} Live Standings • {syncStatus === 'live' ? 'Render Live Server Connected' : 'Live View'} • Read-Only Public Access
//                     </span>
//                 </div>

//                 {!isJudgeAuthenticated ? (
//                     <button
//                         onClick={() => setShowJudgeLoginModal(true)}
//                         className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-neutral-400 hover:text-cyan-300 transition-colors cursor-pointer"
//                     >
//                         <Lock className="w-3 h-3" />
//                         <span>Judge Portal</span>
//                     </button>
//                 ) : (
//                     <button
//                         onClick={() => switchRouteMode(isShowingJudgeConsole ? 'public' : 'judge')}
//                         className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
//                     >
//                         <Unlock className="w-3 h-3" />
//                         <span>{isShowingJudgeConsole ? 'Switch to Participant View' : 'Return to Judge Portal'}</span>
//                     </button>
//                 )}
//             </footer>

//             {showJudgeLoginModal && (
//                 <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
//                     <div className="w-full max-w-sm rounded-2xl bg-[#131720] border border-white/10 p-6 shadow-2xl">
//                         <div className="flex items-center justify-between mb-4">
//                             <div className="flex items-center gap-2">
//                                 <Lock className="w-4 h-4 text-cyan-400" />
//                                 <h3 className="text-sm font-bold text-white">Judge Portal Authentication</h3>
//                             </div>
//                             <button
//                                 onClick={() => {
//                                     setShowJudgeLoginModal(false);
//                                     setPinError('');
//                                 }}
//                                 className="text-neutral-500 hover:text-white"
//                             >
//                                 <X className="w-4 h-4" />
//                             </button>
//                         </div>

//                         <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
//                             Only authorized {eventTitle} judges can add teams and upload evaluation scores.
//                         </p>

//                         <form onSubmit={handleJudgeLogin} className="space-y-3">
//                             <input
//                                 type="password"
//                                 value={pinInput}
//                                 onChange={(e) => setPinInput(e.target.value)}
//                                 placeholder="Enter judge passcode"
//                                 className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white tracking-widest focus:outline-none focus:border-cyan-500"
//                                 autoFocus
//                             />
//                             {pinError && <p className="text-xs text-rose-400">{pinError}</p>}
//                             <button
//                                 type="submit"
//                                 className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-xs font-semibold text-white transition-all cursor-pointer"
//                             >
//                                 Unlock Judge Controls
//                             </button>
//                         </form>
//                     </div>
//                 </div>
//             )}

//             {isAddModalOpen && isJudgeAuthenticated && (
//                 <AddTeamModal onClose={() => setIsAddModalOpen(false)} onSubmit={handleAddTeam} />
//             )}

//             {editingTeam && isJudgeAuthenticated && (
//                 <ScoreModal team={editingTeam} onClose={() => setEditingTeam(null)} onSave={handleSaveScores} />
//             )}

//             {isSettingsOpen && isJudgeAuthenticated && (
//                 <EventSettingsModal
//                     currentTitle={eventTitle}
//                     onClose={() => setIsSettingsOpen(false)}
//                     onSave={handleSaveSettings}
//                 />
//             )}

//             {confirmAction && isJudgeAuthenticated && (
//                 <ConfirmModal
//                     title={confirmAction.type === 'delete' ? 'Delete Team' : 'Clear All Teams'}
//                     message={
//                         confirmAction.type === 'delete'
//                             ? `Permanently remove "${confirmAction.team?.teamName}" from the live leaderboard?`
//                             : 'Remove all teams from the leaderboard so you can start fresh?'
//                     }
//                     confirmText={confirmAction.type === 'delete' ? 'Delete Team' : 'Clear All'}
//                     onCancel={() => setConfirmAction(null)}
//                     onConfirm={() => {
//                         if (confirmAction.type === 'delete') handleDeleteTeam(confirmAction.team);
//                         else handleClearAllTeams();
//                     }}
//                 />
//             )}
//         </div>
//     );
// }





import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    Search, Lock, Unlock, Plus, Trash2, CheckCircle2, Copy, Check,
    Sliders, Eye, ShieldCheck, X, AlertCircle, Download,
    Settings, Trophy, Users, Radio, Eraser
} from 'lucide-react';

import { CRITERIA, formatScore, calculateTotal, defaultScores, sanitizeScores } from './config/criteria';
import PodiumCard from './components/PodiumCard';
import CircularRankBadge from './components/CircularRankBadge';
import AddTeamModal from './components/AddTeamModal';
import ScoreModal from './components/ScoreModal';
import EventSettingsModal from './components/EventSettingsModal';
import ConfirmModal from './components/ConfirmModal';

const BACKEND_URL = import.meta.env?.VITE_BACKEND_URL || '';

export default function App() {
    const getInitialMode = () => {
        try {
            const params = new URLSearchParams(window.location.search);
            const modeParam = params.get('mode') || params.get('view');
            return modeParam === 'judge' ? 'judge' : 'public';
        } catch {
            return 'public';
        }
    };

    const [teams, setTeams] = useState([]);
    const [eventTitle, setEventTitle] = useState('HackSphere');
    const [loading, setLoading] = useState(true);
    const [syncStatus, setSyncStatus] = useState('connecting');
    const activePasscodeRef = useRef(''); // lives in memory only, never stored

    const [routeMode, setRouteMode] = useState(getInitialMode);
    const [isJudgeAuthenticated, setIsJudgeAuthenticated] = useState(false);
    const [pinInput, setPinInput] = useState('');
    const [pinError, setPinError] = useState('');
    const [showJudgeLoginModal, setShowJudgeLoginModal] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [copiedLink, setCopiedLink] = useState(false);
    const [editingTeam, setEditingTeam] = useState(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [toast, setToast] = useState(null);

    const showToast = (message, type = 'success') => {
        setToast({ message, type, id: Date.now() });
        setTimeout(() => {
            setToast((prev) => (prev && Date.now() - prev.id >= 3200 ? null : prev));
        }, 3300);
    };

    const switchRouteMode = (targetMode) => {
        setRouteMode(targetMode);
        try {
            const url = new URL(window.location.href);
            if (targetMode === 'judge') {
                url.searchParams.set('mode', 'judge');
            } else {
                url.searchParams.delete('mode');
                url.searchParams.delete('view');
            }
            window.history.replaceState({}, '', url.toString());
        } catch { }
    };

    const syncFromRenderServer = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/state`);
            if (!res.ok) throw new Error('Server unreachable');
            const data = await res.json();
            setTeams(Array.isArray(data.teams) ? data.teams : []);
            if (data.eventTitle) setEventTitle(data.eventTitle);
            setSyncStatus('live');
            setLoading(false);
        } catch {
            try {
                const saved = localStorage.getItem('hacksphere_state');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    setTeams(parsed.teams || []);
                    if (parsed.eventTitle) setEventTitle(parsed.eventTitle);
                }
            } catch { }
            setSyncStatus('local');
            setLoading(false);
        }
    };

    useEffect(() => {
        syncFromRenderServer();

        let eventSource = null;
        try {
            eventSource = new EventSource(`${BACKEND_URL}/api/stream`);
            eventSource.onmessage = (event) => {
                const data = JSON.parse(event.data);
                setTeams(Array.isArray(data.teams) ? data.teams : []);
                if (data.eventTitle) setEventTitle(data.eventTitle);
                setSyncStatus('live');
                setLoading(false);
            };
            // Do not close on error: the browser reconnects automatically
            // (needed when the Render server wakes up or restarts).
            eventSource.onerror = () => { };
        } catch { }

        const handleStorage = (e) => {
            if (e.key === 'hacksphere_state' && e.newValue) {
                const parsed = JSON.parse(e.newValue);
                setTeams(parsed.teams || []);
                if (parsed.eventTitle) setEventTitle(parsed.eventTitle);
            }
        };
        window.addEventListener('storage', handleStorage);

        return () => {
            if (eventSource) eventSource.close();
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const saveLocalFallback = (nextTeams, nextTitle = eventTitle) => {
        try {
            localStorage.setItem(
                'hacksphere_state',
                JSON.stringify({ teams: nextTeams, eventTitle: nextTitle })
            );
        } catch { }
    };

    const allRankedTeams = useMemo(() => {
        const enriched = teams.map((t) => ({ ...t, totalScore: calculateTotal(t.scores) }));
        enriched.sort((a, b) => {
            if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
            return (a.teamName || '').localeCompare(b.teamName || '');
        });
        return enriched.map((t, idx) => ({ ...t, rank: idx + 1 }));
    }, [teams]);

    const podiumTeams = useMemo(() => allRankedTeams.slice(0, 3), [allRankedTeams]);

    const filteredTeams = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return allRankedTeams;
        return allRankedTeams.filter(
            (t) =>
                t.teamName?.toLowerCase().includes(q) ||
                t.projectName?.toLowerCase().includes(q) ||
                t.members?.toLowerCase().includes(q)
        );
    }, [allRankedTeams, searchQuery]);

    const currentlyEvaluatingTeam = useMemo(
        () => teams.find((t) => t.isEvaluating) || null,
        [teams]
    );

    const handleJudgeLogin = async (e) => {
        e.preventDefault();
        const entered = pinInput.trim();
        if (!entered) return;

        // The passcode is only ever checked by the server, never in the browser.
        if (syncStatus !== 'live') {
            setPinError('Live server not reachable yet. Please try again in a moment.');
            return;
        }

        try {
            const res = await fetch(`${BACKEND_URL}/api/judge/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ passcode: entered })
            });
            if (res.status === 429) {
                setPinError('Too many attempts. Please wait a few minutes.');
                return;
            }
            if (!res.ok) {
                setPinError('Invalid judge passcode');
                return;
            }
            activePasscodeRef.current = entered;
            setIsJudgeAuthenticated(true);
            setPinError('');
            setPinInput('');
            setShowJudgeLoginModal(false);
            switchRouteMode('judge');
            showToast('Judge Portal unlocked. Live editing enabled');
        } catch {
            setPinError('Could not verify passcode with server');
        }
    };

    const handleLockJudgeConsole = () => {
        setIsJudgeAuthenticated(false);
        switchRouteMode('public');
        showToast('Console locked — Returned to Read-Only Participant View');
    };

    const handleCopyParticipantLink = () => {
        try {
            const url = new URL(window.location.href);
            url.searchParams.delete('mode');
            url.searchParams.delete('view');
            navigator.clipboard.writeText(url.toString());
            setCopiedLink(true);
            showToast('Clean Participant Link copied! Safe to share publicly.');
            setTimeout(() => setCopiedLink(false), 2500);
        } catch {
            showToast('Participant link ready (no judge params)', 'success');
        }
    };

    const handleAddTeam = async ({ teamName, projectName, members, setAsEvaluating }) => {
        if (!isJudgeAuthenticated) return;

        if (syncStatus === 'live') {
            try {
                const res = await fetch(`${BACKEND_URL}/api/teams`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-judge-passcode': activePasscodeRef.current
                    },
                    body: JSON.stringify({ teamName, projectName, members, setAsEvaluating })
                });
                if (!res.ok) throw new Error('Unauthorized');
                showToast(`Added "${teamName}" to ${eventTitle}`);
            } catch {
                showToast('Failed to add team on server', 'error');
            }
        } else {
            const newTeam = {
                id: `team-${Date.now()}`,
                teamName: teamName.trim(),
                projectName: projectName.trim(),
                members: members.trim(),
                scores: defaultScores(),
                isEvaluating: Boolean(setAsEvaluating),
                updatedAt: Date.now()
            };
            setTeams((prev) => {
                const cleared = setAsEvaluating ? prev.map((t) => ({ ...t, isEvaluating: false })) : prev;
                const next = [newTeam, ...cleared];
                saveLocalFallback(next);
                return next;
            });
            showToast(`Added "${teamName}"`);
        }
        setIsAddModalOpen(false);
    };

    const handleSaveScores = async (teamId, updatedData) => {
        if (!isJudgeAuthenticated) return;

        const sanitizedScores = sanitizeScores(updatedData.scores);

        const payload = {
            teamName: updatedData.teamName.trim(),
            projectName: updatedData.projectName?.trim() || '',
            members: updatedData.members?.trim() || '',
            scores: sanitizedScores,
            isEvaluating: Boolean(updatedData.isEvaluating)
        };

        if (syncStatus === 'live') {
            try {
                const res = await fetch(`${BACKEND_URL}/api/teams/${teamId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-judge-passcode': activePasscodeRef.current
                    },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error('Failed');
                showToast(`Published live marks for "${payload.teamName}"`);
            } catch {
                showToast('Failed to publish marks', 'error');
            }
        } else {
            setTeams((prev) => {
                const next = prev.map((t) => {
                    if (t.id === teamId) return { ...t, ...payload, updatedAt: Date.now() };
                    if (payload.isEvaluating) return { ...t, isEvaluating: false };
                    return t;
                });
                saveLocalFallback(next);
                return next;
            });
            showToast(`Updated marks for "${payload.teamName}"`);
        }
        setEditingTeam(null);
    };

    const handleToggleEvaluating = async (targetTeam) => {
        if (!isJudgeAuthenticated) return;
        const nextState = !targetTeam.isEvaluating;

        if (syncStatus === 'live') {
            try {
                await fetch(`${BACKEND_URL}/api/teams/${targetTeam.id}/evaluating`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-judge-passcode': activePasscodeRef.current
                    },
                    body: JSON.stringify({ isEvaluating: nextState })
                });
                showToast(
                    nextState
                        ? `Live status: Currently Evaluating ${targetTeam.teamName}`
                        : 'Live status set to Standby'
                );
            } catch { }
        } else {
            setTeams((prev) => {
                const next = prev.map((t) =>
                    t.id === targetTeam.id ? { ...t, isEvaluating: nextState } : { ...t, isEvaluating: false }
                );
                saveLocalFallback(next);
                return next;
            });
        }
    };

    const handleDeleteTeam = async (team) => {
        if (!isJudgeAuthenticated) return;
        if (syncStatus === 'live') {
            try {
                await fetch(`${BACKEND_URL}/api/teams/${team.id}`, {
                    method: 'DELETE',
                    headers: { 'x-judge-passcode': activePasscodeRef.current }
                });
                showToast(`Deleted "${team.teamName}"`);
            } catch {
                showToast('Error deleting team', 'error');
            }
        } else {
            setTeams((prev) => {
                const next = prev.filter((t) => t.id !== team.id);
                saveLocalFallback(next);
                return next;
            });
            showToast(`Deleted "${team.teamName}"`);
        }
        setConfirmAction(null);
    };

    const handleClearAllTeams = async () => {
        if (!isJudgeAuthenticated) return;
        if (syncStatus === 'live') {
            try {
                await fetch(`${BACKEND_URL}/api/teams`, {
                    method: 'DELETE',
                    headers: { 'x-judge-passcode': activePasscodeRef.current }
                });
                showToast('Leaderboard cleared for fresh hackathon');
            } catch { }
        } else {
            setTeams([]);
            saveLocalFallback([]);
            showToast('Leaderboard cleared');
        }
        setConfirmAction(null);
    };

    const handleSaveSettings = async ({ newTitle, newPasscode }) => {
        if (!isJudgeAuthenticated) return;
        const cleanTitle = newTitle.trim() || eventTitle;
        const cleanPin = newPasscode.trim(); // empty = keep the current passcode

        if (cleanPin && cleanPin.length < 8) {
            showToast('Passcode must be at least 8 characters', 'error');
            return;
        }

        if (syncStatus === 'live') {
            try {
                const body = { eventTitle: cleanTitle };
                if (cleanPin) body.newPasscode = cleanPin;
                const res = await fetch(`${BACKEND_URL}/api/settings`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-judge-passcode': activePasscodeRef.current
                    },
                    body: JSON.stringify(body)
                });
                if (!res.ok) throw new Error('Failed');
                if (cleanPin) activePasscodeRef.current = cleanPin;
                setEventTitle(cleanTitle);
            } catch {
                showToast('Failed to save settings', 'error');
                return;
            }
        } else {
            setEventTitle(cleanTitle);
            saveLocalFallback(teams, cleanTitle);
        }
        setIsSettingsOpen(false);
        showToast(cleanPin ? 'Title and judge passcode saved' : 'Title saved');
    };

    const handleExportCSV = () => {
        const headers = [
            'Rank', 'Team', 'Project', 'Members',
            ...CRITERIA.map((c) => `${c.label} (${c.max})`),
            'Total /100'
        ];
        const q = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
        const rows = allRankedTeams.map((t) => [
            t.rank,
            q(t.teamName),
            q(t.projectName),
            q(t.members),
            ...CRITERIA.map((c) => formatScore(t.scores?.[c.id])),
            formatScore(t.totalScore)
        ]);
        const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const link = document.createElement('a');
        link.setAttribute('href', encodeURI(csv));
        link.setAttribute('download', `${eventTitle.replace(/\s+/g, '_')}_Results.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Standings exported to CSV');
    };

    const isShowingJudgeConsole = routeMode === 'judge' && isJudgeAuthenticated;
    const tableCols = CRITERIA.length + 3 + (isShowingJudgeConsole ? 1 : 0);

    return (
        <div className="min-h-screen bg-[#0c0e12] text-white relative overflow-x-hidden">
            {toast && (
                <div className="fixed bottom-5 right-5 z-50">
                    <div
                        className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-2xl backdrop-blur-md ${toast.type === 'error'
                            ? 'bg-[#1c1315]/95 border-rose-500/40 text-rose-200'
                            : 'bg-[#141820]/95 border-cyan-500/30 text-neutral-100'
                            }`}
                    >
                        {toast.type === 'error' ? (
                            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                        <span>{toast.message}</span>
                    </div>
                </div>
            )}

            <div className="relative z-10 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-16">
                {isJudgeAuthenticated && (
                    <div className="mb-7 px-4 py-3 rounded-xl bg-gradient-to-r from-[#131b24] via-[#151d26] to-[#131b24] border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
                        <div className="flex items-center gap-2.5 text-xs">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-semibold">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                JUDGE PORTAL UNLOCKED
                            </span>
                            <span className="text-neutral-400 hidden md:inline">
                                {isShowingJudgeConsole
                                    ? 'Changes sync live to all participants. Public links remain strictly read-only.'
                                    : 'Previewing the locked Read-Only Participant View.'}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                onClick={handleCopyParticipantLink}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1b222c] hover:bg-[#232c38] border border-white/10 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
                            >
                                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
                                <span>Copy Participant Share Link</span>
                            </button>

                            {isShowingJudgeConsole ? (
                                <button
                                    onClick={() => switchRouteMode('public')}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1b222c] hover:bg-[#232c38] border border-white/10 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
                                >
                                    <Eye className="w-3.5 h-3.5 text-neutral-400" />
                                    <span>Participant Preview</span>
                                </button>
                            ) : (
                                <button
                                    onClick={() => switchRouteMode('judge')}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors cursor-pointer"
                                >
                                    <Sliders className="w-3.5 h-3.5" />
                                    <span>Judge Console</span>
                                </button>
                            )}

                            <button
                                onClick={handleLockJudgeConsole}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-medium text-rose-300 transition-colors cursor-pointer"
                            >
                                <Lock className="w-3.5 h-3.5" />
                                <span>Lock</span>
                            </button>
                        </div>
                    </div>
                )}

                <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-9">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/30 flex items-center justify-center shadow-inner">
                                <Trophy className="w-5 h-5 text-cyan-400" />
                            </div>
                            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-neutral-100 to-neutral-400 bg-clip-text text-transparent">
                                {eventTitle}
                            </h1>
                            {isShowingJudgeConsole && (
                                <button
                                    onClick={() => setIsSettingsOpen(true)}
                                    className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                                >
                                    <Settings className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-2.5 mt-3">
                            <span className="relative flex h-3 w-3 items-center justify-center">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-50" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                            </span>
                            <span className="text-[11px] font-bold tracking-[0.16em] text-emerald-400 uppercase">
                                LIVE • SYNCING IN REALTIME
                            </span>
                            <span className="text-[11px] text-neutral-600 hidden sm:inline">
- {allRankedTeams.length} {allRankedTeams.length === 1 ? 'Team' : 'Teams'} Competing
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="relative w-full sm:w-64">
                            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search team or member..."
                                className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-[#13171f]/90 border border-white/[0.08] text-xs sm:text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-cyan-500/50 transition-colors backdrop-blur-md"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        {currentlyEvaluatingTeam ? (
                            <div className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300 whitespace-nowrap shadow-sm">
                                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                                <span>Currently Evaluating: {currentlyEvaluatingTeam.teamName}</span>
                            </div>
                        ) : (
                            <div className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-medium text-neutral-400 whitespace-nowrap">
                                <Radio className="w-3.5 h-3.5 text-cyan-400/70" />
                                <span>Status: Standby</span>
                            </div>
                        )}
                    </div>
                </header>

                {isShowingJudgeConsole && (
                    <div className="mb-7 p-4 rounded-2xl bg-[#131720]/90 border border-white/[0.08] backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
                        <div>
                            <h2 className="text-sm font-bold text-white flex items-center gap-2">
                                <Sliders className="w-4 h-4 text-cyan-400" />
                                <span>Judges Evaluation Control Panel</span>
                            </h2>
                            <p className="text-xs text-neutral-400 mt-0.5">
                                Add teams, upload rubric scores (max 100 pts), or highlight the live team being evaluated.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                onClick={() => setIsAddModalOpen(true)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Team</span>
                            </button>

                            <button
                                onClick={handleExportCSV}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-neutral-200 text-xs font-medium transition-colors cursor-pointer"
                            >
                                <Download className="w-3.5 h-3.5 text-cyan-400" />
                                <span>Export CSV</span>
                            </button>

                            {teams.length > 0 && (
                                <button
                                    onClick={() => setConfirmAction({ type: 'clear' })}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-xs font-medium transition-colors cursor-pointer"
                                >
                                    <Eraser className="w-3.5 h-3.5" />
                                    <span>Clear All</span>
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {routeMode === 'judge' && !isJudgeAuthenticated ? (
                    <div className="max-w-md mx-auto my-12 p-7 rounded-2xl bg-[#131720]/95 border border-white/10 shadow-2xl backdrop-blur-xl">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                                <Lock className="w-5 h-5 text-cyan-400" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-white">{eventTitle} Judge Portal</h2>
                                <p className="text-xs text-neutral-400">Participants can only view standings in read-only mode.</p>
                            </div>
                        </div>

                        <form onSubmit={handleJudgeLogin} className="space-y-4">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    Enter Judge Passcode
                                </label>
                                <input
                                    type="password"
                                    value={pinInput}
                                    onChange={(e) => setPinInput(e.target.value)}
                                    placeholder="Judge passcode"
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white tracking-widest focus:outline-none focus:border-cyan-500"
                                    autoFocus
                                />
                                {pinError && <p className="text-xs text-rose-400 mt-1.5">{pinError}</p>}
                            </div>

                            <div className="flex items-center gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => switchRouteMode('public')}
                                    className="flex-1 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-neutral-300 transition-colors cursor-pointer"
                                >
                                    Public Leaderboard
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors cursor-pointer"
                                >
                                    Unlock Portal
                                </button>
                            </div>
                        </form>
                    </div>
                ) : (
                    <>
                        {!loading && podiumTeams.length > 0 && !searchQuery && (
                            <section className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                {[
                                    { team: podiumTeams[1], place: 2, orderClass: 'order-2 md:order-1' },
                                    { team: podiumTeams[0], place: 1, orderClass: 'order-1 md:order-2' },
                                    { team: podiumTeams[2], place: 3, orderClass: 'order-3 md:order-3' }
                                ].map(({ team, place, orderClass }) => {
                                    if (!team) return <div key={place} className={`hidden md:block ${orderClass}`} />;
                                    return (
                                        <PodiumCard
                                            key={team.id}
                                            team={team}
                                            place={place}
                                            orderClass={orderClass}
                                            canEdit={isShowingJudgeConsole}
                                            onScoreClick={() => setEditingTeam(team)}
                                        />
                                    );
                                })}
                            </section>
                        )}

                        <div className="rounded-2xl bg-[#12161f]/90 border border-white/[0.08] overflow-hidden shadow-2xl backdrop-blur-xl">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse min-w-[1080px]">
                                    <thead>
                                        <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                                            <th className="py-4 pl-6 pr-3 w-16">#</th>
                                            <th className="py-4 px-4 w-60">Team</th>
                                            {CRITERIA.map((c) => (
                                                <th key={c.id} className="py-4 px-3 font-semibold leading-snug">
                                                    <div>{c.label}</div>
                                                    <div className="text-neutral-500 font-normal">/{c.max}</div>
                                                </th>
                                            ))}
                                            <th className="py-4 pl-4 pr-6 text-right">Total /100</th>
                                            {isShowingJudgeConsole && (
                                                <th className="py-4 pl-2 pr-6 text-right w-48">Judge Controls</th>
                                            )}
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-white/[0.05]">
                                        {loading ? (
                                            [1, 2, 3, 4, 5].map((i) => (
                                                <tr key={i}>
                                                    <td colSpan={tableCols} className="px-6 py-5">
                                                        <div className="h-5 bg-white/[0.04] rounded-lg animate-pulse w-full" />
                                                    </td>
                                                </tr>
                                            ))
                                        ) : filteredTeams.length === 0 ? (
                                            <tr>
                                                <td colSpan={tableCols} className="px-6 py-16 text-center">
                                                    {searchQuery ? (
                                                        <p className="text-sm text-neutral-500">No teams matching "{searchQuery}".</p>
                                                    ) : isShowingJudgeConsole ? (
                                                        <div className="flex flex-col items-center gap-3">
                                                            <p className="text-sm text-neutral-400">
                                                                No teams added yet. Click <span className="text-cyan-400 font-semibold">"+ Add Team"</span> to register your first hackathon team.
                                                            </p>
                                                            <button
                                                                onClick={() => setIsAddModalOpen(true)}
                                                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
                                                            >
                                                                <Plus className="w-3.5 h-3.5" />
                                                                <span>Add Team</span>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <p className="text-sm text-neutral-400">
                                                            No teams registered yet — rankings will appear live once judges add teams and upload scores.
                                                        </p>
                                                    )}
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredTeams.map((team) => (
                                                <tr
                                                    key={team.id}
                                                    className={`transition-colors ${team.isEvaluating
                                                        ? 'bg-amber-500/[0.06] hover:bg-amber-500/[0.09]'
                                                        : 'hover:bg-white/[0.025]'
                                                        }`}
                                                >
                                                    <td className="py-4 pl-6 pr-3">
                                                        <CircularRankBadge rank={team.rank} />
                                                    </td>

                                                    <td className="py-4 px-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[15px] font-bold text-white tracking-tight">
                                                                {team.teamName}
                                                            </span>
                                                            {team.isEvaluating && (
                                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                                                                    LIVE
                                                                </span>
                                                            )}
                                                        </div>
                                                        {team.projectName && (
                                                            <div className="text-xs text-cyan-400/80 font-medium mt-0.5 truncate max-w-[220px]">
                                                                {team.projectName}
                                                            </div>
                                                        )}
                                                        {team.members && (
                                                            <div className="text-[11px] text-neutral-500 mt-0.5 flex items-center gap-1 truncate max-w-[220px]">
                                                                <Users className="w-3 h-3 shrink-0" />
                                                                <span>{team.members}</span>
                                                            </div>
                                                        )}
                                                    </td>

                                                    {CRITERIA.map((c) => (
                                                        <td
                                                            key={c.id}
                                                            className="py-4 px-3 text-[15px] font-semibold text-neutral-200 tabular-nums"
                                                        >
                                                            {formatScore(team.scores?.[c.id])}
                                                        </td>
                                                    ))}

                                                    <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap tabular-nums">
                                                        <span className="text-[16px] font-extrabold text-white">
                                                            {formatScore(team.totalScore)}
                                                        </span>
                                                        <span className="text-[11px] font-medium text-neutral-500 ml-1">
                                                            /100
                                                        </span>
                                                    </td>

                                                    {isShowingJudgeConsole && (
                                                        <td className="py-4 pl-2 pr-6 text-right whitespace-nowrap">
                                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                                <button
                                                                    onClick={() => handleToggleEvaluating(team)}
                                                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${team.isEvaluating
                                                                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                                                        : 'bg-white/[0.04] border-white/10 text-neutral-400 hover:text-white'
                                                                        }`}
                                                                >
                                                                    {team.isEvaluating ? 'Evaluating' : 'Set Live'}
                                                                </button>

                                                                <button
                                                                    onClick={() => setEditingTeam(team)}
                                                                    className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/30 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer"
                                                                >
                                                                    Score
                                                                </button>

                                                                <button
                                                                    onClick={() => setConfirmAction({ type: 'delete', team })}
                                                                    className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/30 text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <footer className="relative z-10 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-500">
                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>
                        {eventTitle} Live Standings • {syncStatus === 'live' ? 'Render Live Server Connected' : 'Live View'} • Read-Only Public Access
                    </span>
                </div>

                {!isJudgeAuthenticated ? (
                    <button
                        onClick={() => setShowJudgeLoginModal(true)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-neutral-400 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                        <Lock className="w-3 h-3" />
                        <span>Judge Portal</span>
                    </button>
                ) : (
                    <button
                        onClick={() => switchRouteMode(isShowingJudgeConsole ? 'public' : 'judge')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                    >
                        <Unlock className="w-3 h-3" />
                        <span>{isShowingJudgeConsole ? 'Switch to Participant View' : 'Return to Judge Portal'}</span>
                    </button>
                )}
            </footer>

            {showJudgeLoginModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-2xl bg-[#131720] border border-white/10 p-6 shadow-2xl">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <Lock className="w-4 h-4 text-cyan-400" />
                                <h3 className="text-sm font-bold text-white">Judge Portal Authentication</h3>
                            </div>
                            <button
                                onClick={() => {
                                    setShowJudgeLoginModal(false);
                                    setPinError('');
                                }}
                                className="text-neutral-500 hover:text-white"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
                            Only authorized {eventTitle} judges can add teams and upload evaluation scores.
                        </p>

                        <form onSubmit={handleJudgeLogin} className="space-y-3">
                            <input
                                type="password"
                                value={pinInput}
                                onChange={(e) => setPinInput(e.target.value)}
                                placeholder="Enter judge passcode"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e12] border border-white/10 text-sm text-white tracking-widest focus:outline-none focus:border-cyan-500"
                                autoFocus
                            />
                            {pinError && <p className="text-xs text-rose-400">{pinError}</p>}
                            <button
                                type="submit"
                                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-xs font-semibold text-white transition-all cursor-pointer"
                            >
                                Unlock Judge Controls
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {isAddModalOpen && isJudgeAuthenticated && (
                <AddTeamModal onClose={() => setIsAddModalOpen(false)} onSubmit={handleAddTeam} />
            )}

            {editingTeam && isJudgeAuthenticated && (
                <ScoreModal team={editingTeam} onClose={() => setEditingTeam(null)} onSave={handleSaveScores} />
            )}

            {isSettingsOpen && isJudgeAuthenticated && (
                <EventSettingsModal
                    currentTitle={eventTitle}
                    onClose={() => setIsSettingsOpen(false)}
                    onSave={handleSaveSettings}
                />
            )}

            {confirmAction && isJudgeAuthenticated && (
                <ConfirmModal
                    title={confirmAction.type === 'delete' ? 'Delete Team' : 'Clear All Teams'}
                    message={
                        confirmAction.type === 'delete'
                            ? `Permanently remove "${confirmAction.team?.teamName}" from the live leaderboard?`
                            : 'Remove all teams from the leaderboard so you can start fresh?'
                    }
                    confirmText={confirmAction.type === 'delete' ? 'Delete Team' : 'Clear All'}
                    onCancel={() => setConfirmAction(null)}
                    onConfirm={() => {
                        if (confirmAction.type === 'delete') handleDeleteTeam(confirmAction.team);
                        else handleClearAllTeams();
                    }}
                />
            )}
        </div>
    );
}
