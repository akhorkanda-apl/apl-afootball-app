import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { Match, MatchEvent, Team } from '../../types/tournament';
import { getMatchStatusLabel, toBengaliNumber } from '../../utils/bengali';
import { soundEffects } from '../../utils/audio';

interface MatchCardManagerProps {
  match: Match;
  team1?: Team;
  team2?: Team;
  isModal?: boolean;
  onClose?: () => void;
}

const CARD_REASON_PRESETS = [
  'ট্যাকল ফাউল',
  'অসদাচরণ',
  'হ্যান্ডবল',
  'সময় নষ্ট করা',
  'রেফারির সাথে তর্ক',
  'দ্বিতীয় হলুদ কার্ড (লাল)',
  'সরাসরি লাল কার্ড (গুরুতর ফাউল)',
];

export const MatchCardManager: React.FC<MatchCardManagerProps> = ({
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
    useBengaliNumerals,
  } = useTournament();

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));

  const defaultLiveMinute =
    match.status === 'live' ? Math.max(1, Math.floor((match.elapsedSeconds || 0) / 60)) : 1;

  // Add / Edit Form States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [cardType, setCardType] = useState<'yellow_card' | 'red_card'>('yellow_card');
  const [cardTeamId, setCardTeamId] = useState<string>(match.team1Id);
  const [cardPlayerId, setCardPlayerId] = useState<string>('');
  const [cardPlayerName, setCardPlayerName] = useState<string>('');
  const [cardMinute, setCardMinute] = useState<string>(String(defaultLiveMinute));
  const [cardDetail, setCardDetail] = useState<string>('ট্যাকল ফাউল');
  const [formError, setFormError] = useState<string | null>(null);

  // Two-step inline delete confirmation (no window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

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

  // Chronologically sorted card events
  const cardEvents = useMemo(
    () =>
      match.events
        .filter((ev) => ev.type === 'yellow_card' || ev.type === 'red_card')
        .sort((a, b) => a.minute - b.minute),
    [match.events]
  );

  const yellowCount = useMemo(
    () => cardEvents.filter((c) => c.type === 'yellow_card').length,
    [cardEvents]
  );
  const redCount = useMemo(
    () => cardEvents.filter((c) => c.type === 'red_card').length,
    [cardEvents]
  );

  const rosterPlayers = useMemo(() => {
    if (cardTeamId === match.team1Id) return team1?.players || [];
    if (cardTeamId === match.team2Id) return team2?.players || [];
    return [];
  }, [cardTeamId, match.team1Id, match.team2Id, team1?.players, team2?.players]);

  const openAddCardForm = (type: 'yellow_card' | 'red_card') => {
    setEditingEventId(null);
    setCardType(type);
    setCardTeamId(match.team1Id);
    setCardPlayerId('');
    setCardPlayerName('');
    setCardMinute(
      String(
        match.status === 'live'
          ? Math.max(1, Math.floor((match.elapsedSeconds || 0) / 60))
          : 1
      )
    );
    setCardDetail(type === 'red_card' ? 'সরাসরি লাল কার্ড (গুরুতর ফাউল)' : 'ট্যাকল ফাউল');
    setFormError(null);
    setConfirmDeleteId(null);
    setIsFormOpen(true);
  };

  const openEditCardForm = (ev: MatchEvent) => {
    if (ev.type !== 'yellow_card' && ev.type !== 'red_card') return;
    setEditingEventId(ev.id);
    setCardType(ev.type);
    setCardTeamId(ev.teamId);
    const targetTeam = ev.teamId === match.team1Id ? team1 : team2;
    const matchedPlayer = (targetTeam?.players || []).find(
      (p) => p.id === ev.playerId || p.name === ev.playerName
    );
    setCardPlayerId(matchedPlayer?.id || ev.playerId || '');
    setCardPlayerName(ev.playerName);
    setCardMinute(String(ev.minute));
    setCardDetail(ev.detail || 'ট্যাকল ফাউল');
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
    setCardPlayerName(selectedName);
    const found = rosterPlayers.find((p) => p.name === selectedName);
    setCardPlayerId(found ? found.id : '');
    setFormError(null);
  };

  const handleSubmitCard = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = cardPlayerName.trim();
    if (!cleanName) {
      setFormError('খেলোয়াড়ের নাম লিখুন বা তালিকা থেকে নির্বাচন করুন।');
      return;
    }

    const parsedMinute = parseInt(cardMinute, 10);
    const validMinute = Number.isFinite(parsedMinute)
      ? Math.max(1, Math.min(150, parsedMinute))
      : 1;

    const matchedRoster = rosterPlayers.find((p) => p.name === cleanName);
    const resolvedPlayerId = matchedRoster?.id || cardPlayerId || undefined;
    const labelText = cardType === 'yellow_card' ? 'হলুদ কার্ড' : 'লাল কার্ড';

    if (editingEventId) {
      updateMatchEvent(match.id, editingEventId, {
        type: cardType,
        teamId: cardTeamId,
        playerId: resolvedPlayerId,
        playerName: cleanName,
        minute: validMinute,
        detail: cardDetail.trim() || 'ট্যাকল ফাউল',
      });
      showToast(`${labelText} এডিট সম্পন্ন — ম্যাচ টাইমলাইন আপডেট হয়েছে!`);
    } else {
      addMatchEvent(match.id, {
        type: cardType,
        teamId: cardTeamId,
        playerId: resolvedPlayerId,
        playerName: cleanName,
        minute: validMinute,
        detail: cardDetail.trim() || 'ট্যাকল ফাউল',
      });
      if (match.status === 'live') {
        soundEffects.playWhistle(false);
      }
      showToast(`${labelText} যুক্ত হয়েছে — ম্যাচ টাইমলাইন আপডেট হয়েছে!`);
    }

    closeForm();
  };

  const handleConfirmDelete = (eventId: string) => {
    removeMatchEvent(match.id, eventId);
    setConfirmDeleteId(null);
    if (editingEventId === eventId) {
      closeForm();
    }
    showToast('কার্ড মুছে ফেলা হয়েছে — টাইমলাইন আপডেট হয়েছে!');
  };

  const statusBadgeColor =
    match.status === 'live'
      ? 'bg-red-950 text-red-300 border-red-500/50'
      : match.status === 'completed'
      ? 'bg-emerald-950 text-emerald-300 border-emerald-600/50'
      : 'bg-slate-800 text-slate-300 border-slate-600/50';

  return (
    <div
      className={`rounded-2xl bg-[#061c16] border border-amber-700/50 p-4 space-y-3.5 shadow-lg ${
        isModal ? 'bg-[#051813]' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-emerald-900/50">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 shrink-0">
              <span className="w-2.5 h-3.5 rounded-xs bg-yellow-400 inline-block" />
              <span className="w-2.5 h-3.5 rounded-xs bg-red-600 inline-block" />
            </span>
            <h4 className="text-xs sm:text-sm font-bold text-white">
              হলুদ ও লাল কার্ড ম্যানেজমেন্ট (যুক্ত, এডিট ও ডিলিট)
            </h4>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeColor}`}
            >
              {getMatchStatusLabel(match.status)}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            লাইভ চলাকালীন অথবা ম্যাচ শেষ হওয়ার পর যেকোনো সময় কোন খেলোয়াড় হলুদ/লাল কার্ড পেয়েছে তা যুক্ত বা সংশোধন করুন।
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

      {/* Summary Bar */}
      <div className="p-2.5 rounded-xl bg-[#04140f] border border-emerald-900/60 flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-300 font-semibold truncate">
          {team1?.shortName || 'দল ১'} বনাম {team2?.shortName || 'দল ২'}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-amber-950/60 border border-amber-500/30 text-amber-200 font-bold text-[11px]">
            <span className="w-2 h-3 rounded-xs bg-yellow-400 inline-block" />
            হলুদ: {num(yellowCount)}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-red-950/60 border border-red-500/30 text-red-200 font-bold text-[11px]">
            <span className="w-2 h-3 rounded-xs bg-red-600 inline-block" />
            লাল: {num(redCount)}
          </span>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div className="p-2.5 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      {/* Quick Add Yellow / Red Card Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => openAddCardForm('yellow_card')}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-950/80 hover:bg-amber-900/80 text-amber-200 border border-amber-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span className="w-2.5 h-3.5 rounded-xs bg-yellow-400 inline-block shrink-0" />
          <span>হলুদ কার্ড যোগ</span>
        </button>
        <button
          type="button"
          onClick={() => openAddCardForm('red_card')}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-red-950/80 hover:bg-red-900/80 text-red-200 border border-red-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span className="w-2.5 h-3.5 rounded-xs bg-red-600 inline-block shrink-0" />
          <span>লাল কার্ড যোগ</span>
        </button>
      </div>

      {/* Add / Edit Card Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmitCard}
          className="p-3.5 rounded-xl bg-[#04140f] border border-amber-500/60 space-y-3 animate-in fade-in"
        >
          <div className="flex items-center justify-between pb-2 border-b border-emerald-900/60">
            <h5 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <span
                className={`w-2.5 h-3.5 rounded-xs inline-block ${
                  cardType === 'yellow_card' ? 'bg-yellow-400' : 'bg-red-600'
                }`}
              />
              <span>
                {editingEventId
                  ? 'কার্ড তথ্য এডিট করুন'
                  : cardType === 'yellow_card'
                  ? 'হলুদ কার্ড নথিভুক্ত করুন'
                  : 'লাল কার্ড নথিভুক্ত করুন'}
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

          {/* Card Type Switcher & Team */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                কার্ডের ধরন:
              </label>
              <select
                value={cardType}
                onChange={(e) =>
                  setCardType(e.target.value as 'yellow_card' | 'red_card')
                }
                className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="yellow_card">🟨 হলুদ কার্ড</option>
                <option value="red_card">🟥 লাল কার্ড</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                দল নির্বাচন:
              </label>
              <select
                value={cardTeamId}
                onChange={(e) => {
                  setCardTeamId(e.target.value);
                  setCardPlayerId('');
                  setCardPlayerName('');
                }}
                className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value={match.team1Id}>{team1?.name || 'দল ১'}</option>
                <option value={match.team2Id}>{team2?.name || 'দল ২'}</option>
              </select>
            </div>
          </div>

          {/* Player Dropdown + Custom Name */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              কার্ডপ্রাপ্ত খেলোয়াড়:
            </label>
            <div className="space-y-1.5">
              <select
                value={
                  rosterPlayers.some((p) => p.name === cardPlayerName)
                    ? cardPlayerName
                    : ''
                }
                onChange={(e) => handlePlayerSelect(e.target.value)}
                className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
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
                value={cardPlayerName}
                onChange={(e) => {
                  const val = e.target.value;
                  setCardPlayerName(val);
                  const found = rosterPlayers.find((p) => p.name === val.trim());
                  setCardPlayerId(found ? found.id : '');
                  setFormError(null);
                }}
                className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                কত মিনিটে কার্ড:
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={150}
                  value={cardMinute}
                  onChange={(e) => setCardMinute(e.target.value)}
                  className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 pr-8 text-xs text-white font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-amber-400 font-bold pointer-events-none">
                  মি.
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                কারণ / মন্তব্য:
              </label>
              <input
                type="text"
                list="card-reason-presets"
                value={cardDetail}
                onChange={(e) => setCardDetail(e.target.value)}
                placeholder="যেমন: ট্যাকল ফাউল"
                className="w-full min-h-[42px] bg-[#07241c] border border-emerald-800 rounded-xl px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <datalist id="card-reason-presets">
                {CARD_REASON_PRESETS.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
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
              className="flex-1 min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow transition"
            >
              {editingEventId ? 'পরিবর্তন সেভ করুন' : 'কার্ড সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}

      {/* Chronological Card Events List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold px-0.5">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>নথিভুক্ত কার্ডসমূহ ({num(cardEvents.length)}টি)</span>
          </span>
          <span className="text-amber-400">সময় অনুযায়ী সাজানো</span>
        </div>

        {cardEvents.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#04140f] border border-emerald-900/40 text-center text-xs text-slate-400">
            এই ম্যাচে এখনও কোনো হলুদ বা লাল কার্ড নথিভুক্ত করা হয়নি।
          </div>
        ) : (
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
            {cardEvents.map((ev) => {
              const evTeam = ev.teamId === match.team1Id ? team1 : team2;
              const isConfirmingDelete = confirmDeleteId === ev.id;
              const isBeingEdited = editingEventId === ev.id;

              return (
                <div
                  key={ev.id}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition ${
                    isBeingEdited
                      ? 'bg-amber-950/40 border-amber-500/60'
                      : 'bg-[#07241c] border-emerald-900/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center font-display font-bold text-amber-400 text-xs shrink-0">
                      {num(ev.minute)}'
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {ev.type === 'yellow_card' ? (
                          <span
                            className="w-2.5 h-3.5 rounded-xs bg-yellow-400 inline-block shrink-0"
                            title="হলুদ কার্ড"
                          />
                        ) : (
                          <span
                            className="w-2.5 h-3.5 rounded-xs bg-red-600 inline-block shrink-0"
                            title="লাল কার্ড"
                          />
                        )}
                        <span className="text-xs font-bold text-white truncate">
                          {ev.playerName}
                        </span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/90 text-[10px] font-semibold text-slate-300 border border-slate-700/70">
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
                          onClick={() => openEditCardForm(ev)}
                          className="min-h-[34px] min-w-[34px] px-2 flex items-center justify-center gap-1 text-amber-300 hover:text-amber-200 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-700/40 rounded-lg text-[11px] font-semibold transition"
                          title="কার্ড এডিট করুন"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">এডিট</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ev.id)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center text-red-400 hover:text-red-300 bg-red-950/40 hover:bg-red-900/50 border border-red-800/40 rounded-lg transition"
                          title="কার্ড ডিলিট করুন"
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
