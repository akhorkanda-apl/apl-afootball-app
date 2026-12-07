import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  RefreshCw,
  Clock,
  AlertCircle,
  Trophy,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { Match, MatchEvent, Team } from '../../types/tournament';
import { getMatchStatusLabel, toBengaliNumber } from '../../utils/bengali';
import { soundEffects } from '../../utils/audio';

interface MatchGoalManagerProps {
  match: Match;
  team1?: Team;
  team2?: Team;
  isModal?: boolean;
  onClose?: () => void;
}

const GOAL_DETAIL_OPTIONS = [
  'সাধারণ গোল',
  'পেনাল্টি গোল',
  'হেডার গোল',
  'ফ্রিকিক গোল',
  'কর্নার থেকে গোল',
  'আত্মঘাতী গোল',
];

export const MatchGoalManager: React.FC<MatchGoalManagerProps> = ({
  match,
  team1,
  team2,
  isModal = false,
  onClose,
}) => {
  const {
    addMatchEvent,
    updateMatchEvent,
    removeMatchEvent,
    syncMatchScoreFromGoals,
    useBengaliNumerals,
  } = useTournament();

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));

  const defaultLiveMinute =
    match.status === 'live' ? Math.max(1, Math.floor((match.elapsedSeconds || 0) / 60)) : 1;

  // Add / Edit Form States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [goalTeamId, setGoalTeamId] = useState<string>(match.team1Id);
  const [goalPlayerId, setGoalPlayerId] = useState<string>('');
  const [goalPlayerName, setGoalPlayerName] = useState<string>('');
  const [goalMinute, setGoalMinute] = useState<string>(String(defaultLiveMinute));
  const [goalDetail, setGoalDetail] = useState<string>('সাধারণ গোল');
  const [formError, setFormError] = useState<string | null>(null);

  // Two-step inline delete confirmation (no window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Reset form state when switching to another match
  useEffect(() => {
    setIsFormOpen(false);
    setEditingEventId(null);
    setConfirmDeleteId(null);
    setFormError(null);
    setFeedbackBanner(null);
  }, [match.id]);

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Chronologically sorted goal events
  const goalEvents = useMemo(
    () =>
      match.events
        .filter((ev) => ev.type === 'goal')
        .sort((a, b) => a.minute - b.minute),
    [match.events]
  );

  const team1GoalCount = useMemo(
    () => goalEvents.filter((g) => g.teamId === match.team1Id).length,
    [goalEvents, match.team1Id]
  );
  const team2GoalCount = useMemo(
    () => goalEvents.filter((g) => g.teamId === match.team2Id).length,
    [goalEvents, match.team2Id]
  );

  const hasScoreMismatch =
    team1GoalCount !== match.team1Score || team2GoalCount !== match.team2Score;

  const rosterPlayers = useMemo(() => {
    if (goalTeamId === match.team1Id) return team1?.players || [];
    if (goalTeamId === match.team2Id) return team2?.players || [];
    return [];
  }, [goalTeamId, match.team1Id, match.team2Id, team1?.players, team2?.players]);

  const openAddGoalForm = (preferredTeamId: string) => {
    setEditingEventId(null);
    setGoalTeamId(preferredTeamId);
    setGoalPlayerId('');
    setGoalPlayerName('');
    setGoalMinute(
      String(
        match.status === 'live'
          ? Math.max(1, Math.floor((match.elapsedSeconds || 0) / 60))
          : 1
      )
    );
    setGoalDetail('সাধারণ গোল');
    setFormError(null);
    setConfirmDeleteId(null);
    setIsFormOpen(true);
  };

  const openEditGoalForm = (ev: MatchEvent) => {
    setEditingEventId(ev.id);
    setGoalTeamId(ev.teamId);
    const targetTeam = ev.teamId === match.team1Id ? team1 : team2;
    const matchedPlayer = (targetTeam?.players || []).find(
      (p) => p.id === ev.playerId || p.name === ev.playerName
    );
    setGoalPlayerId(matchedPlayer?.id || ev.playerId || '');
    setGoalPlayerName(ev.playerName);
    setGoalMinute(String(ev.minute));
    setGoalDetail(ev.detail || 'সাধারণ গোল');
    setFormError(null);
    setConfirmDeleteId(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingEventId(null);
    setFormError(null);
  };

  const handlePlayerSelect = (selectedName: string) => {
    setGoalPlayerName(selectedName);
    const found = rosterPlayers.find((p) => p.name === selectedName);
    setGoalPlayerId(found ? found.id : '');
  };

  const handleSubmitGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = goalPlayerName.trim();
    if (!cleanName) {
      setFormError('গোলদাতা খেলোয়াড়ের নাম লিখুন বা তালিকা থেকে নির্বাচন করুন।');
      return;
    }

    const parsedMinute = parseInt(goalMinute, 10);
    const validMinute = Number.isFinite(parsedMinute)
      ? Math.max(1, Math.min(150, parsedMinute))
      : 1;

    const matchedRoster = rosterPlayers.find((p) => p.name === cleanName);
    const resolvedPlayerId = matchedRoster?.id || goalPlayerId || undefined;

    if (editingEventId) {
      updateMatchEvent(match.id, editingEventId, {
        type: 'goal',
        teamId: goalTeamId,
        playerId: resolvedPlayerId,
        playerName: cleanName,
        minute: validMinute,
        detail: goalDetail.trim() || 'সাধারণ গোল',
      });
      showToast('গোল এডিট সম্পন্ন — স্কোর ও টাইমলাইন আপডেট হয়েছে!');
    } else {
      addMatchEvent(match.id, {
        type: 'goal',
        teamId: goalTeamId,
        playerId: resolvedPlayerId,
        playerName: cleanName,
        minute: validMinute,
        detail: goalDetail.trim() || 'সাধারণ গোল',
      });
      if (match.status === 'live') {
        soundEffects.playGoalChime();
      }
      showToast('নতুন গোল যুক্ত হয়েছে — স্কোর ও টাইমলাইন আপডেট হয়েছে!');
    }

    closeForm();
  };

  const handleConfirmDelete = (eventId: string) => {
    removeMatchEvent(match.id, eventId);
    setConfirmDeleteId(null);
    if (editingEventId === eventId) {
      closeForm();
    }
    showToast('গোল মুছে ফেলা হয়েছে — স্কোর ও টাইমলাইন আপডেট হয়েছে!');
  };

  const handleSyncScore = () => {
    syncMatchScoreFromGoals(match.id);
    showToast('গোল তালিকা অনুযায়ী ম্যাচের স্কোর সফলভাবে সিঙ্ক হয়েছে!');
  };

  const statusBadgeColor =
    match.status === 'live'
      ? 'bg-red-950 text-red-300 border-red-500/50'
      : match.status === 'completed'
      ? 'bg-emerald-950 text-emerald-300 border-emerald-600/50'
      : 'bg-slate-800 text-slate-300 border-slate-600/50';

  return (
    <div
      className={`rounded-2xl bg-[#061c16] border border-emerald-700/60 p-4 space-y-3.5 shadow-lg ${
        isModal ? 'bg-[#051813]' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-emerald-900/50">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base leading-none">⚽</span>
            <h4 className="text-xs sm:text-sm font-bold text-white">
              গোল ম্যানেজমেন্ট সিস্টেম (যুক্ত, এডিট ও ডিলিট)
            </h4>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeColor}`}
            >
              {getMatchStatusLabel(match.status)}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            লাইভ, লাইভ পরবর্তী ও সমাপ্ত ম্যাচে গোল যুক্ত/এডিট/ডিলিট করলে স্কোর, টাইমলাইন, টপ স্কোরার ও পয়েন্ট টেবিল অটো আপডেট হবে।
          </p>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white shrink-0"
            title="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Live / Final Score Strip */}
      <div className="p-3 rounded-xl bg-[#04140f] border border-emerald-900/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: team1?.color || '#10b981' }}
          />
          <span className="text-xs font-bold text-white truncate">
            {team1?.name || 'দল ১'}
          </span>
        </div>

        <div className="px-3 py-1 rounded-lg bg-slate-900 border border-emerald-800/60 font-display font-black text-lg text-amber-400 shrink-0 tabular-nums">
          {num(match.team1Score)} - {num(match.team2Score)}
        </div>

        <div className="flex items-center justify-end gap-2 flex-1 min-w-0 text-right">
          <span className="text-xs font-bold text-white truncate">
            {team2?.name || 'দল ২'}
          </span>
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: team2?.color || '#3b82f6' }}
          />
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div className="p-2.5 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      {/* Score vs Goal-List Mismatch Reconciliation Banner */}
      {hasScoreMismatch && (
        <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-200">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              ম্যাচ স্কোর ({num(match.team1Score)}-{num(match.team2Score)}) এবং নথিভুক্ত গোলের সংখ্যা ({num(team1GoalCount)}-{num(team2GoalCount)}) ভিন্ন।
            </span>
          </div>
          <button
            type="button"
            onClick={handleSyncScore}
            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 transition shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>গোল অনুযায়ী স্কোর সিঙ্ক করুন</span>
          </button>
        </div>
      )}

      {/* Quick Add Goal Buttons for Both Teams */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => openAddGoalForm(match.team1Id)}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{team1?.shortName || 'দল ১'} গোল যোগ</span>
        </button>
        <button
          type="button"
          onClick={() => openAddGoalForm(match.team2Id)}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{team2?.shortName || 'দল ২'} গোল যোগ</span>
        </button>
      </div>

      {/* Add / Edit Goal Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmitGoal}
          className="p-3.5 rounded-xl bg-[#04140f] border border-emerald-500/60 space-y-3 animate-in fade-in"
        >
          <div className="flex items-center justify-between pb-2 border-b border-emerald-900/60">
            <h5 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <span>⚽</span>
              <span>
                {editingEventId ? 'গোল তথ্য এডিট করুন' : 'নতুন গোল নথিভুক্ত করুন'}
              </span>
            </h5>
            <button
              type="button"
              onClick={closeForm}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-2 rounded-lg bg-red-950/70 border border-red-500/40 text-red-200 text-[11px] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              গোলকারী দল:
            </label>
            <select
              value={goalTeamId}
              onChange={(e) => {
                setGoalTeamId(e.target.value);
                setGoalPlayerId('');
                setGoalPlayerName('');
              }}
              className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value={match.team1Id}>{team1?.name || 'দল ১'}</option>
              <option value={match.team2Id}>{team2?.name || 'দল ২'}</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              গোলদাতা খেলোয়াড়:
            </label>
            <div className="space-y-1.5">
              <select
                value={
                  rosterPlayers.some((p) => p.name === goalPlayerName)
                    ? goalPlayerName
                    : ''
                }
                onChange={(e) => handlePlayerSelect(e.target.value)}
                className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- স্কোয়াড থেকে খেলোয়াড় বাছাই করুন --</option>
                {rosterPlayers.map((p) => (
                  <option key={p.id} value={p.name}>
                    #{p.jerseyNumber} - {p.name} ({p.position})
                  </option>
                ))}
              </select>

              <input
                type="text"
                placeholder="অথবা খেলোয়াড়ের নাম লিখুন..."
                value={goalPlayerName}
                onChange={(e) => {
                  const val = e.target.value;
                  setGoalPlayerName(val);
                  const found = rosterPlayers.find((p) => p.name === val.trim());
                  setGoalPlayerId(found ? found.id : '');
                  setFormError(null);
                }}
                className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                কত মিনিটে গোল:
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={150}
                  value={goalMinute}
                  onChange={(e) => setGoalMinute(e.target.value)}
                  className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 pr-8 text-xs text-white font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-amber-400 font-bold pointer-events-none">
                  মি.
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                গোলের ধরন:
              </label>
              <select
                value={goalDetail}
                onChange={(e) => setGoalDetail(e.target.value)}
                className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {GOAL_DETAIL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                {!GOAL_DETAIL_OPTIONS.includes(goalDetail) && goalDetail && (
                  <option value={goalDetail}>{goalDetail}</option>
                )}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={closeForm}
              className="flex-1 min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
            >
              {editingEventId ? 'আপডেট ও স্কোর সিঙ্ক' : 'গোল সেভ করুন'}
            </button>
          </div>
        </form>
      )}

      {/* Chronological Goal List (Edit & Delete Controls) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold px-0.5">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>ম্যাচের গোল টাইমলাইন ({num(goalEvents.length)}টি গোল)</span>
          </span>
          <span className="flex items-center gap-1 text-emerald-400">
            <Trophy className="w-3 h-3" />
            <span>সময় অনুযায়ী সাজানো</span>
          </span>
        </div>

        {goalEvents.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#04140f] border border-emerald-900/40 text-center text-xs text-slate-400">
            এই ম্যাচে এখনও কোনো গোল নথিভুক্ত করা হয়নি। উপরের বাটন থেকে গোল যোগ করুন।
          </div>
        ) : (
          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
            {goalEvents.map((ev) => {
              const evTeam = ev.teamId === match.team1Id ? team1 : team2;
              const isConfirmingDelete = confirmDeleteId === ev.id;
              const isBeingEdited = editingEventId === ev.id;

              return (
                <div
                  key={ev.id}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition ${
                    isBeingEdited
                      ? 'bg-amber-950/30 border-amber-500/60'
                      : 'bg-[#07241c] border-emerald-900/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center font-display font-bold text-amber-400 text-xs shrink-0">
                      {num(ev.minute)}'
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs">⚽</span>
                        <span className="text-xs font-bold text-white truncate">
                          {ev.playerName}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/90 text-[10px] font-semibold text-slate-300 border border-slate-700/70"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: evTeam?.color || '#10b981' }}
                          />
                          <span>{evTeam?.shortName || 'দল'}</span>
                        </span>
                      </div>
                      {ev.detail && (
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {ev.detail}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Edit & Delete Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1 bg-red-950/90 border border-red-500/50 rounded-lg px-1.5 py-1">
                        <span className="text-[10px] text-red-200 font-bold px-1">
                          মুছবেন?
                        </span>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(ev.id)}
                          className="px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold"
                        >
                          হ্যাঁ
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-[10px] font-semibold"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditGoalForm(ev)}
                          className="min-h-[34px] min-w-[34px] px-2 flex items-center justify-center gap-1 text-amber-300 hover:text-amber-200 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-700/40 rounded-lg text-[11px] font-semibold transition"
                          title="গোল এডিট করুন"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">এডিট</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ev.id)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center text-red-400 hover:text-red-300 bg-red-950/40 hover:bg-red-900/50 border border-red-800/40 rounded-lg transition"
                          title="গোল ডিলিট করুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
