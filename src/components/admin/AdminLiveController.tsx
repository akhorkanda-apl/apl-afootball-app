import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Award,
  Clock,
  CheckCircle,
  X,
  Target,
  Radio,
  Volume2,
  Send,
  Tv,
  ExternalLink,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import {
  formatTimer,
  getMatchHalfLabel,
  getMatchStatusLabel,
  toBengaliNumber,
} from '../../utils/bengali';
import { MatchCommentary, MatchHalf, MatchStatus } from '../../types/tournament';
import { soundEffects } from '../../utils/audio';
import { parseLiveStreamUrl } from '../../utils/streaming';
import { MatchGoalManager } from './MatchGoalManager';
import { MatchCardManager } from './MatchCardManager';
import { AdminCricketController } from './AdminCricketController';
import { ballsToOversString } from '../../utils/cricket';

interface AdminLiveControllerProps {
  initialMatchId?: string;
}

export const AdminLiveController: React.FC<AdminLiveControllerProps> = ({ initialMatchId }) => {
  const {
    activeTournament,
    matches,
    teams,
    activeLiveMatch,
    startTimer,
    pauseTimer,
    resetTimer,
    setMatchHalf,
    setMatchStatus,
    addMatchEvent,
    removeMatchEvent,
    setManOfTheMatch,
    updateScoresDirectly,
    updatePenaltyShootout,
    addMatchCommentary,
    removeMatchCommentary,
    updateMatchLiveStream,
    useBengaliNumerals,
  } = useTournament();

  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    initialMatchId || activeLiveMatch?.id || matches[0]?.id || ''
  );

  useEffect(() => {
    if (initialMatchId) {
      setSelectedMatchId(initialMatchId);
    }
  }, [initialMatchId]);

  // Live Commentary Input State
  const [commentaryText, setCommentaryText] = useState('');
  const [commentaryType, setCommentaryType] = useState<MatchCommentary['type']>('general');

  // Modal states
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);
  const [showMOTMModal, setShowMOTMModal] = useState(false);

  // Goal Form State
  const [goalTeamId, setGoalTeamId] = useState<string>('');
  const [goalPlayerName, setGoalPlayerName] = useState<string>('');
  const [goalMinute, setGoalMinute] = useState<number>(1);
  const [goalDetail, setGoalDetail] = useState<string>('সাধারণ গোল');

  // Card Form State
  const [cardType, setCardType] = useState<'yellow_card' | 'red_card'>('yellow_card');
  const [cardTeamId, setCardTeamId] = useState<string>('');
  const [cardPlayerName, setCardPlayerName] = useState<string>('');
  const [cardMinute, setCardMinute] = useState<number>(1);
  const [cardDetail, setCardDetail] = useState<string>('ট্যাকল ফাউল');

  // MOTM Form State
  const [motmTeamId, setMotmTeamId] = useState<string>('');
  const [motmPlayerId, setMotmPlayerId] = useState<string>('');
  const [motmPlayerName, setMotmPlayerName] = useState<string>('');

  const currentMatch = matches.find((m) => m.id === selectedMatchId) || matches[0];
  const team1 = teams.find((t) => t.id === currentMatch?.team1Id);
  const team2 = teams.find((t) => t.id === currentMatch?.team2Id);

  // Live Stream Controller State
  const [streamUrlInput, setStreamUrlInput] = useState<string>(
    currentMatch?.liveStreamUrl || ''
  );
  const [isStreamLiveLocal, setIsStreamLiveLocal] = useState<boolean>(
    Boolean(currentMatch?.isStreamingLive)
  );
  const [isSyncingStream, setIsSyncingStream] = useState(false);
  const [streamSyncStatus, setStreamSyncStatus] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  useEffect(() => {
    setStreamUrlInput(currentMatch?.liveStreamUrl || '');
    setIsStreamLiveLocal(Boolean(currentMatch?.isStreamingLive));
  }, [currentMatch?.id, currentMatch?.liveStreamUrl, currentMatch?.isStreamingLive]);

  useEffect(() => {
    setStreamSyncStatus(null);
  }, [currentMatch?.id]);

  const parsedStream = parseLiveStreamUrl(streamUrlInput);

  const handleSyncStreamToSupabase = async (nextLive: boolean, nextUrl: string) => {
    if (!currentMatch) return;
    setIsSyncingStream(true);
    setStreamSyncStatus(null);

    const ok = await updateMatchLiveStream(currentMatch.id, nextLive, nextUrl);
    setIsSyncingStream(false);

    if (ok) {
      setStreamSyncStatus({
        text: nextLive
          ? 'লাইভ স্ট্রিমিং চালু ও Supabase-এ সিঙ্ক হয়েছে! দর্শকরা এখন দেখতে পাচ্ছেন।'
          : 'লাইভ স্ট্রিমিং বন্ধ করা হয়েছে এবং সকল দর্শকের স্ক্রিনে আপডেট হয়েছে।',
        isError: false,
      });
    } else {
      setStreamSyncStatus({
        text: 'লোকালি সেভ হয়েছে, তবে Supabase-এ সিঙ্ক করা যায়নি। ইন্টারনেট ও অ্যাডমিন সেশন যাচাই করুন।',
        isError: true,
      });
    }
  };

  const handleToggleStreamLive = async () => {
    const nextLive = !isStreamLiveLocal;
    if (nextLive && !parsedStream.isValid) {
      setStreamSyncStatus({
        text: 'চালু করার আগে একটি সঠিক Facebook Live বা YouTube Live লিংক দিন।',
        isError: true,
      });
      return;
    }
    setIsStreamLiveLocal(nextLive);
    await handleSyncStreamToSupabase(nextLive, streamUrlInput);
  };

  const handleSaveStreamUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (streamUrlInput.trim() && !parsedStream.isValid) {
      setStreamSyncStatus({
        text: 'সঠিক Facebook Live বা YouTube লিংক দিন (যেমন: https://www.facebook.com/... বা https://youtu.be/...).',
        isError: true,
      });
      return;
    }
    await handleSyncStreamToSupabase(isStreamLiveLocal, streamUrlInput);
  };

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));
  const currentMinute = Math.max(1, Math.floor((currentMatch?.elapsedSeconds || 0) / 60));

  // Open Goal Modal with prefilled minute
  const handleOpenGoalModal = (teamId: string) => {
    setGoalTeamId(teamId);
    setGoalMinute(currentMinute);
    setGoalPlayerName('');
    setGoalDetail('সাধারণ গোল');
    setShowGoalModal(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMatch || !goalTeamId || !goalPlayerName.trim()) return;

    const cleanName = goalPlayerName.trim();
    const teamPlayers =
      goalTeamId === currentMatch.team1Id ? selectedTeam1Players : selectedTeam2Players;
    const matchedPlayer = teamPlayers.find((p) => p.name === cleanName);

    addMatchEvent(currentMatch.id, {
      type: 'goal',
      teamId: goalTeamId,
      playerId: matchedPlayer?.id,
      playerName: cleanName,
      minute: Number.isFinite(goalMinute) ? Math.max(1, Math.min(150, goalMinute)) : currentMinute,
      detail: goalDetail,
    });
    soundEffects.playGoalChime();
    setShowGoalModal(false);
  };

  // Open Card Modal
  const handleOpenCardModal = (type: 'yellow_card' | 'red_card') => {
    setCardType(type);
    setCardTeamId(currentMatch?.team1Id || '');
    setCardMinute(currentMinute);
    setCardPlayerName('');
    setCardDetail('ট্যাকল ফাউল');
    setShowCardModal(true);
  };

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMatch || !cardTeamId || !cardPlayerName.trim()) return;

    const cleanName = cardPlayerName.trim();
    const teamPlayers =
      cardTeamId === currentMatch.team1Id ? selectedTeam1Players : selectedTeam2Players;
    const matchedPlayer = teamPlayers.find((p) => p.name === cleanName);

    addMatchEvent(currentMatch.id, {
      type: cardType,
      teamId: cardTeamId,
      playerId: matchedPlayer?.id,
      playerName: cleanName,
      minute: Number.isFinite(cardMinute) ? Math.max(1, Math.min(150, cardMinute)) : currentMinute,
      detail: cardDetail.trim() || 'ট্যাকল ফাউল',
    });
    soundEffects.playWhistle(false);
    setShowCardModal(false);
  };

  // Save MOTM
  const handleSaveMOTM = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMatch || !motmPlayerName.trim()) return;
    setManOfTheMatch(currentMatch.id, motmPlayerId, motmPlayerName.trim(), motmTeamId);
    setShowMOTMModal(false);
  };

  // Post Commentary
  const handlePostCommentary = (customText?: string, customType?: MatchCommentary['type']) => {
    const textToPost = (customText || commentaryText).trim();
    if (!currentMatch || !textToPost) return;

    addMatchCommentary(
      currentMatch.id,
      textToPost,
      customType || commentaryType,
      currentMinute
    );
    if (!customText) {
      setCommentaryText('');
    }
  };

  if (!currentMatch) {
    return (
      <div className="p-6 text-center text-slate-400">
        নিয়ন্ত্রণ করার জন্য কোনো ম্যাচ তৈরি করা হয়নি। ফিক্সচার ম্যানেজার থেকে ম্যাচ যোগ করুন।
      </div>
    );
  }

  const selectedTeam1Players = team1?.players || [];
  const selectedTeam2Players = team2?.players || [];

  return (
    <div className="space-y-4">
      {/* Match Selector Dropdown */}
      <div className="bg-[#051a14] p-3 rounded-2xl border border-emerald-900/60">
        <label className="block text-xs font-semibold text-emerald-400 mb-1.5">
          নিয়ন্ত্রণের জন্য ম্যাচ নির্বাচন করুন:
        </label>
        <select
          value={selectedMatchId}
          onChange={(e) => setSelectedMatchId(e.target.value)}
          className="w-full min-h-[44px] bg-[#07241c] border border-emerald-700/60 rounded-xl px-3 py-2 text-xs sm:text-sm text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          {matches.map((m) => {
            const t1 = teams.find((t) => t.id === m.team1Id);
            const t2 = teams.find((t) => t.id === m.team2Id);
            const isCr = (m.sportType || activeTournament.sportType) === 'cricket' || Boolean(m.cricketData);
            const scoreLabel = isCr && m.cricketData?.innings1
              ? `${m.cricketData.innings1.totalRuns}/${m.cricketData.innings1.wickets} (${ballsToOversString(m.cricketData.innings1.legalBalls)}) vs ${m.cricketData.innings2 ? `${m.cricketData.innings2.totalRuns}/${m.cricketData.innings2.wickets}` : '০/০'}`
              : `${m.team1Score} - ${m.team2Score}`;
            return (
              <option key={m.id} value={m.id}>
                {isCr ? '🏏' : '⚽'} [{getMatchStatusLabel(m.status)}] {t1?.name || 'দল ১'} ({scoreLabel}) {t2?.name || 'দল ২'} - {m.round}
              </option>
            );
          })}
        </select>
      </div>

      {(currentMatch.sportType || activeTournament.sportType) === 'cricket' || currentMatch.cricketData ? (
        <AdminCricketController match={currentMatch} />
      ) : (
      <>
      {/* Main Live Controller Panel (Football) */}
      <div className="rounded-2xl bg-gradient-to-b from-[#092a20] via-[#061e18] to-[#04140f] border border-emerald-800/60 p-4 shadow-xl">
        {/* Match Half Status Pills */}
        <div className="flex items-center justify-between gap-1 overflow-x-auto pb-3 border-b border-emerald-900/50">
          {(['1st_half', 'half_time', '2nd_half', 'extra_time', 'finished'] as MatchHalf[]).map((half) => {
            const isActive = currentMatch.currentHalf === half;
            return (
              <button
                key={half}
                onClick={() => {
                  setMatchHalf(currentMatch.id, half);
                  soundEffects.playWhistle(true);
                }}
                className={`min-h-[40px] px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition border ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-extrabold'
                    : 'bg-[#082019] text-slate-300 border-emerald-900/60 hover:bg-[#0a2820]'
                }`}
              >
                {getMatchHalfLabel(half)}
              </button>
            );
          })}
        </div>

        {/* Live Timer Control Station */}
        <div className="py-3 text-center">
          <div className="text-[11px] text-emerald-400 font-semibold mb-1 flex items-center justify-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>ম্যাচের বর্তমান চলমান ঘড়ি</span>
          </div>

          <div className="font-display font-black text-4xl text-amber-400 tracking-wider my-1 drop-shadow">
            {formatTimer(currentMatch.elapsedSeconds)}
          </div>

          <div className="flex items-center justify-center gap-2 mt-2 flex-wrap">
            {currentMatch.isTimerRunning ? (
              <button
                onClick={() => {
                  pauseTimer(currentMatch.id);
                  soundEffects.playWhistle(true);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition shadow"
              >
                <Pause className="w-4 h-4" />
                <span>টাইমার থামান (Pause)</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  startTimer(currentMatch.id);
                  soundEffects.playWhistle(false);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition shadow active:scale-95"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>টাইমার চালু করুন (Start)</span>
              </button>
            )}

            <button
              onClick={() => resetTimer(currentMatch.id, 0)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs flex items-center gap-1 transition"
              title="ঘড়ি ০ তে রিসেট করুন"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>রিসেট</span>
            </button>

            {/* Quick Referee Whistle Trigger */}
            <button
              onClick={() => soundEffects.playWhistle(true)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-950 hover:bg-emerald-900 text-amber-400 border border-emerald-700/50 font-semibold text-xs flex items-center gap-1.5 transition"
              title="বাঁশির আওয়াজ বাজান"
            >
              <Volume2 className="w-4 h-4" />
              <span>বাঁশি</span>
            </button>
          </div>
        </div>

        {/* Score Board & Quick +/- Controller */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-emerald-900/50">
          {/* Team 1 Score Box */}
          <div className="p-3 rounded-xl bg-[#061c16] border border-emerald-800/40 text-center">
            <span
              className="w-3 h-3 rounded-full inline-block mb-1"
              style={{ backgroundColor: team1?.color || '#10b981' }}
            />
            <h4 className="text-xs font-bold text-white truncate mb-1">
              {team1?.name || 'দল ১'}
            </h4>
            <div className="font-display font-black text-3xl text-amber-400 my-1">
              {num(currentMatch.team1Score)}
            </div>

            <div className="flex items-center justify-center gap-1.5 mt-2">
              <button
                onClick={() =>
                  updateScoresDirectly(
                    currentMatch.id,
                    currentMatch.team1Score + 1,
                    currentMatch.team2Score
                  )
                }
                className="min-h-[40px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                +১ স্কোর
              </button>
              <button
                onClick={() =>
                  updateScoresDirectly(
                    currentMatch.id,
                    Math.max(0, currentMatch.team1Score - 1),
                    currentMatch.team2Score
                  )
                }
                className="min-h-[40px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                -১
              </button>
            </div>

            <button
              onClick={() => handleOpenGoalModal(currentMatch.team1Id)}
              className="mt-2 w-full min-h-[40px] rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/40 text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>গোল যোগ করুন</span>
            </button>
          </div>

          {/* Team 2 Score Box */}
          <div className="p-3 rounded-xl bg-[#061c16] border border-emerald-800/40 text-center">
            <span
              className="w-3 h-3 rounded-full inline-block mb-1"
              style={{ backgroundColor: team2?.color || '#3b82f6' }}
            />
            <h4 className="text-xs font-bold text-white truncate mb-1">
              {team2?.name || 'দল ২'}
            </h4>
            <div className="font-display font-black text-3xl text-amber-400 my-1">
              {num(currentMatch.team2Score)}
            </div>

            <div className="flex items-center justify-center gap-1.5 mt-2">
              <button
                onClick={() =>
                  updateScoresDirectly(
                    currentMatch.id,
                    currentMatch.team1Score,
                    currentMatch.team2Score + 1
                  )
                }
                className="min-h-[40px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                +১ স্কোর
              </button>
              <button
                onClick={() =>
                  updateScoresDirectly(
                    currentMatch.id,
                    currentMatch.team1Score,
                    Math.max(0, currentMatch.team2Score - 1)
                  )
                }
                className="min-h-[40px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                -১
              </button>
            </div>

            <button
              onClick={() => handleOpenGoalModal(currentMatch.team2Id)}
              className="mt-2 w-full min-h-[40px] rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/40 text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>গোল যোগ করুন</span>
            </button>
          </div>
        </div>

        {/* Penalty Shootout (টাইব্রেকার / পেনাল্টি) Section */}
        <div className="mt-3 p-3 rounded-xl bg-[#051711] border border-amber-500/40 space-y-2">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-amber-300">
              <input
                type="checkbox"
                checked={!!currentMatch.hasPenaltyShootout}
                onChange={(e) =>
                  updatePenaltyShootout(
                    currentMatch.id,
                    e.target.checked,
                    currentMatch.team1PenaltyScore || 0,
                    currentMatch.team2PenaltyScore || 0
                  )
                }
                className="w-4 h-4 rounded text-amber-500 focus:ring-0 cursor-pointer"
              />
              <span className="flex items-center gap-1">
                <Target className="w-3.5 h-3.5 text-amber-400" />
                <span>পেনাল্টি শুটআউট (টাইব্রেকার) সক্রিয় করুন</span>
              </span>
            </label>
            {currentMatch.hasPenaltyShootout && (
              <span className="text-[10px] text-amber-400 font-bold bg-amber-950 px-2 py-0.5 rounded-full border border-amber-600/40">
                টাইব্রেকার চলমান
              </span>
            )}
          </div>

          {currentMatch.hasPenaltyShootout && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-emerald-950">
              {/* Team 1 Penalty input */}
              <div className="text-center p-2 rounded-lg bg-slate-900/80 border border-slate-700">
                <span className="text-[11px] font-semibold text-slate-300 truncate block">
                  {team1?.name} পেনাল্টি:
                </span>
                <div className="flex items-center justify-center gap-2 my-1">
                  <button
                    onClick={() =>
                      updatePenaltyShootout(
                        currentMatch.id,
                        true,
                        Math.max(0, (currentMatch.team1PenaltyScore || 0) - 1),
                        currentMatch.team2PenaltyScore || 0
                      )
                    }
                    className="w-8 h-8 rounded bg-slate-800 text-slate-300 font-bold"
                  >
                    -
                  </button>
                  <span className="font-display font-black text-2xl text-amber-400 w-10">
                    {num(currentMatch.team1PenaltyScore || 0)}
                  </span>
                  <button
                    onClick={() =>
                      updatePenaltyShootout(
                        currentMatch.id,
                        true,
                        (currentMatch.team1PenaltyScore || 0) + 1,
                        currentMatch.team2PenaltyScore || 0
                      )
                    }
                    className="w-8 h-8 rounded bg-emerald-700 text-white font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Team 2 Penalty input */}
              <div className="text-center p-2 rounded-lg bg-slate-900/80 border border-slate-700">
                <span className="text-[11px] font-semibold text-slate-300 truncate block">
                  {team2?.name} পেনাল্টি:
                </span>
                <div className="flex items-center justify-center gap-2 my-1">
                  <button
                    onClick={() =>
                      updatePenaltyShootout(
                        currentMatch.id,
                        true,
                        currentMatch.team1PenaltyScore || 0,
                        Math.max(0, (currentMatch.team2PenaltyScore || 0) - 1)
                      )
                    }
                    className="w-8 h-8 rounded bg-slate-800 text-slate-300 font-bold"
                  >
                    -
                  </button>
                  <span className="font-display font-black text-2xl text-amber-400 w-10">
                    {num(currentMatch.team2PenaltyScore || 0)}
                  </span>
                  <button
                    onClick={() =>
                      updatePenaltyShootout(
                        currentMatch.id,
                        true,
                        currentMatch.team1PenaltyScore || 0,
                        (currentMatch.team2PenaltyScore || 0) + 1
                      )
                    }
                    className="w-8 h-8 rounded bg-emerald-700 text-white font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Card Triggers & MOTM Bar */}
        <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-emerald-900/40">
          <button
            onClick={() => handleOpenCardModal('yellow_card')}
            className="min-h-[44px] rounded-xl bg-amber-950/70 border border-amber-500/40 hover:bg-amber-900/70 text-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <span className="w-3 h-4 rounded-xs bg-yellow-400 inline-block" />
            <span>হলুদ কার্ড</span>
          </button>

          <button
            onClick={() => handleOpenCardModal('red_card')}
            className="min-h-[44px] rounded-xl bg-red-950/70 border border-red-500/40 hover:bg-red-900/70 text-red-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <span className="w-3 h-4 rounded-xs bg-red-600 inline-block" />
            <span>লাল কার্ড</span>
          </button>

          <button
            onClick={() => {
              setMotmTeamId(currentMatch.team1Id);
              setMotmPlayerId(selectedTeam1Players[0]?.id || '');
              setMotmPlayerName(selectedTeam1Players[0]?.name || '');
              setShowMOTMModal(true);
            }}
            className="min-h-[44px] rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1 shadow transition active:scale-95"
          >
            <Award className="w-4 h-4" />
            <span>সেরা খেলোয়াড়</span>
          </button>
        </div>

        {/* Finalize Match Button */}
        <div className="mt-3 pt-3 border-t border-emerald-900/50 flex items-center justify-between">
          <span className="text-xs text-slate-400">ম্যাচের অবস্থা:</span>
          {currentMatch.status === 'completed' ? (
            <button
              onClick={() => setMatchStatus(currentMatch.id, 'live')}
              className="px-3 py-1.5 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-700/50 text-xs font-semibold hover:bg-emerald-900"
            >
              পুনরায় লাইভ করুন
            </button>
          ) : (
            <button
              onClick={() => {
                setMatchHalf(currentMatch.id, 'finished');
                setMatchStatus(currentMatch.id, 'completed');
              }}
              className="px-3.5 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-bold transition shadow flex items-center gap-1"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>ম্যাচ সমাপ্ত ঘোষণা করুন (ফলাফল সংরক্ষণ)</span>
            </button>
          )}
        </div>
      </div>

      {/* Dedicated Goal Management System (Add, Edit & Delete Goals for Live / Post-Live / Completed Matches) */}
      <MatchGoalManager
        match={currentMatch}
        team1={team1}
        team2={team2}
      />

      {/* Dedicated Live Stream Controller Section */}
      <div className="rounded-2xl bg-[#061c16] border border-emerald-700/60 p-4 space-y-3 shadow-lg">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-900/50">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-700/50 flex items-center justify-center text-emerald-400 shrink-0">
              <Tv className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                লাইভ স্ট্রিম কন্ট্রোলার (Live Stream Controller)
              </h4>
              <p className="text-[11px] text-slate-400 truncate">
                Facebook Live বা YouTube লিংক দিয়ে সরাসরি সম্প্রচার নিয়ন্ত্রণ করুন
              </p>
            </div>
          </div>

          {/* Instant ON/OFF Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isStreamLiveLocal}
            onClick={handleToggleStreamLive}
            disabled={isSyncingStream}
            className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center gap-2 transition shrink-0 cursor-pointer ${
              isStreamLiveLocal
                ? 'bg-red-600/20 border-red-500/60 text-red-300'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-emerald-700'
            }`}
          >
            <span
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                isStreamLiveLocal ? 'bg-red-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  isStreamLiveLocal ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </span>
            <span>{isStreamLiveLocal ? 'লাইভ চালু' : 'বন্ধ আছে'}</span>
          </button>
        </div>

        <form onSubmit={handleSaveStreamUrl} className="space-y-2.5">
          <div>
            <label
              htmlFor="live-stream-url-input"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Facebook Live / YouTube Live লিংক (liveStreamUrl):
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="live-stream-url-input"
                type="url"
                placeholder="https://www.facebook.com/.../videos/... অথবা https://youtube.com/live/..."
                value={streamUrlInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setStreamUrlInput(val);
                  setStreamSyncStatus(null);
                }}
                onBlur={() => {
                  const trimmed = streamUrlInput.trim();
                  const saved = (currentMatch?.liveStreamUrl || '').trim();
                  if (trimmed !== saved && (trimmed === '' || parsedStream.isValid)) {
                    void handleSyncStreamToSupabase(isStreamLiveLocal, trimmed);
                  }
                }}
                className="flex-1 min-h-[44px] bg-[#04130e] border border-emerald-800/80 rounded-xl px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={isSyncingStream}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 shadow"
              >
                {isSyncingStream ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>সিঙ্ক হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Radio className="w-4 h-4" />
                    <span>লিঙ্ক সেভ ও সিঙ্ক করুন</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Detected Platform & Quick Test Link */}
          {streamUrlInput.trim() && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-[#04140f] px-3 py-2 rounded-xl border border-emerald-900/50">
              {parsedStream.isValid ? (
                <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    শনাক্তকৃত প্ল্যাটফর্ম:{' '}
                    <strong className="text-white">
                      {parsedStream.platform === 'facebook' ? 'Facebook Live' : 'YouTube Live'}
                    </strong>
                  </span>
                </span>
              ) : (
                <span className="text-amber-300 font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span>সঠিক Facebook বা YouTube ভিডিও লিংক দিন</span>
                </span>
              )}

              {parsedStream.isValid && (
                <a
                  href={parsedStream.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 font-semibold inline-flex items-center gap-1"
                >
                  <span>লিংক পরীক্ষা করুন</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          {streamSyncStatus && (
            <div
              className={`p-2.5 rounded-xl text-xs font-medium flex items-start gap-2 ${
                streamSyncStatus.isError
                  ? 'bg-red-950/80 border border-red-500/40 text-red-200'
                  : 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-200'
              }`}
            >
              {streamSyncStatus.isError ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              ) : (
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              )}
              <span>{streamSyncStatus.text}</span>
            </div>
          )}
        </form>
      </div>

      {/* Dedicated Yellow & Red Card Management System (Add, Edit & Delete for Live / Completed Matches) */}
      <MatchCardManager
        match={currentMatch}
        team1={team1}
        team2={team2}
      />

      {/* Live Ball-by-Ball Commentary Controller Station */}
      <div className="rounded-2xl bg-[#061c16] border border-emerald-900/50 p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-emerald-900/40">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-amber-400 animate-pulse" />
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              লাইভ বল-বাই-বল ধারাভাষ্য স্টেশন (মিনিট: {num(currentMinute)}')
            </h4>
          </div>
          <span className="text-[11px] text-emerald-400 font-semibold">
            {num(currentMatch.commentary?.length || 0)}টি আপডেট
          </span>
        </div>

        {/* Quick Tap Presets */}
        <div>
          <span className="text-[11px] text-slate-400 font-semibold mb-1.5 block">
            এক-ট্যাপে দ্রুত ধারাভাষ্য আপডেট দিন:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '⚽ অসাধারণ গোল!', text: 'গোল! চমৎকার প্লেসিংয়ে বল জালে জড়ালেন!', type: 'goal' as const },
              { label: '🧤 দুর্দান্ত সেভ!', text: 'গোলরক্ষকের অবিশ্বাস্য ক্ষিপ্রতায় নিশ্চিত গোল রক্ষা পেল!', type: 'save' as const },
              { label: '🟨 হলুদ কার্ড!', text: 'রেফারির বাঁশি এবং ফাউলের কারণে হলুদ কার্ড প্রদর্শন!', type: 'card' as const },
              { label: '🛑 ট্যাকল ফাউল', text: 'বিপজ্জনক ট্যাকল, রেফারি খেলা থামিয়ে ফ্রি-কিক দিলেন।', type: 'foul' as const },
              { label: '⏱️ হাফ-টাইম বাঁশি', text: 'প্রথমার্ধের সমাপ্তির বাঁশি বাজল, দলগুলো এখন বিরতিতে।', type: 'whistle' as const },
              { label: '⏱️ ২য় অর্ধ শুরু', text: 'দ্বিতীয়ার্ধের আক্রমণাত্মক ফুটবল খেলা পুনরায় শুরু হল!', type: 'whistle' as const },
              { label: '🔥 টানটান উত্তেজনা', text: 'মাঠে তুমুল উত্তেজনা, দুই দলই আক্রমণ পাল্টা-আক্রমণ চালাচ্ছে!', type: 'highlight' as const },
            ].map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePostCommentary(p.text, p.type)}
                className="px-2.5 py-1 rounded-lg bg-[#07251d] hover:bg-[#0c392c] text-emerald-200 border border-emerald-800/40 text-[11px] font-medium transition active:scale-95"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Commentary Composer */}
        <div className="pt-2 border-t border-emerald-950 space-y-2">
          <div className="flex gap-2">
            <select
              value={commentaryType}
              onChange={(e) => setCommentaryType(e.target.value as MatchCommentary['type'])}
              className="bg-[#051813] border border-emerald-800/60 rounded-xl px-2.5 py-2 text-xs text-white shrink-0 font-medium"
            >
              <option value="general">সাধারণ বিবরণ</option>
              <option value="goal">⚽ গোল</option>
              <option value="save">🧤 গোল সেভ</option>
              <option value="card">🟨 কার্ড</option>
              <option value="foul">🛑 ফাউল</option>
              <option value="highlight">🔥 হাইলাইটস</option>
              <option value="whistle">⏱️ বাঁশি</option>
            </select>

            <input
              type="text"
              placeholder="সরাসরি ধারাভাষ্য লিখুন... (যেমন: দুর্দান্ত হেডার শট কর্নার পেল)"
              value={commentaryText}
              onChange={(e) => setCommentaryText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handlePostCommentary();
                }
              }}
              className="flex-1 bg-[#051813] border border-emerald-800/60 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500"
            />

            <button
              type="button"
              onClick={() => handlePostCommentary()}
              disabled={!commentaryText.trim()}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition flex items-center gap-1 shadow"
            >
              <Send className="w-3.5 h-3.5" />
              <span>পাঠান</span>
            </button>
          </div>
        </div>

        {/* Stream of Posted Commentary for Undo */}
        {currentMatch.commentary && currentMatch.commentary.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-emerald-950 max-h-48 overflow-y-auto">
            {currentMatch.commentary.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-2 rounded-lg bg-[#07241c] text-xs"
              >
                <div className="flex items-center gap-2 truncate pr-2">
                  <span className="font-display font-bold text-amber-400 shrink-0">
                    {num(c.minute)}'
                  </span>
                  <span className="text-white truncate">{c.text}</span>
                </div>
                <button
                  onClick={() => removeMatchCommentary(currentMatch.id, c.id)}
                  className="min-w-[28px] min-h-[28px] flex items-center justify-center text-red-400 hover:text-red-300 rounded"
                  title="ধারাভাষ্য মুছুন"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Goal Entry Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-emerald-500/40 p-5 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>⚽</span> গোল নথিভুক্ত করুন
              </h3>
              <button
                onClick={() => setShowGoalModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  গোলকারী দল:
                </label>
                <select
                  value={goalTeamId}
                  onChange={(e) => {
                    setGoalTeamId(e.target.value);
                    setGoalPlayerName('');
                  }}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                >
                  <option value={currentMatch.team1Id}>{team1?.name}</option>
                  <option value={currentMatch.team2Id}>{team2?.name}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  খেলোয়াড়ের নাম:
                </label>
                <div className="space-y-1.5">
                  <select
                    onChange={(e) => setGoalPlayerName(e.target.value)}
                    value={goalPlayerName}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  >
                    <option value="">-- খেলোয়াড় নির্বাচন করুন --</option>
                    {(goalTeamId === currentMatch.team1Id
                      ? selectedTeam1Players
                      : selectedTeam2Players
                    ).map((p) => (
                      <option key={p.id} value={p.name}>
                        #{p.jerseyNumber} - {p.name} ({p.position})
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="অথবা সরাসরি নাম লিখুন..."
                    value={goalPlayerName}
                    onChange={(e) => setGoalPlayerName(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white placeholder-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    মিনিট:
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={goalMinute}
                    onChange={(e) => setGoalMinute(parseInt(e.target.value, 10))}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    গোলের ধরন:
                  </label>
                  <select
                    value={goalDetail}
                    onChange={(e) => setGoalDetail(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  >
                    <option value="সাধারণ গোল">সাধারণ গোল</option>
                    <option value="পেনাল্টি গোল">পেনাল্টি গোল</option>
                    <option value="হেডার গোল">হেডার গোল</option>
                    <option value="ফ্রিকিক গোল">ফ্রিকিক গোল</option>
                    <option value="আত্মঘাতী গোল">আত্মঘাতী গোল</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Card Entry Modal */}
      {showCardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/40 p-5 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span
                  className={`w-3 h-4 rounded-xs ${
                    cardType === 'yellow_card' ? 'bg-yellow-400' : 'bg-red-600'
                  }`}
                />
                <span>
                  {cardType === 'yellow_card' ? 'হলুদ কার্ড দিন' : 'লাল কার্ড দিন'}
                </span>
              </h3>
              <button
                onClick={() => setShowCardModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCard} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  দল:
                </label>
                <select
                  value={cardTeamId}
                  onChange={(e) => {
                    setCardTeamId(e.target.value);
                    setCardPlayerName('');
                  }}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                >
                  <option value={currentMatch.team1Id}>{team1?.name}</option>
                  <option value={currentMatch.team2Id}>{team2?.name}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  খেলোয়াড়:
                </label>
                <div className="space-y-1.5">
                  <select
                    onChange={(e) => setCardPlayerName(e.target.value)}
                    value={
                      (cardTeamId === currentMatch.team1Id
                        ? selectedTeam1Players
                        : selectedTeam2Players
                      ).some((p) => p.name === cardPlayerName)
                        ? cardPlayerName
                        : ''
                    }
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  >
                    <option value="">-- খেলোয়াড় নির্বাচন করুন --</option>
                    {(cardTeamId === currentMatch.team1Id
                      ? selectedTeam1Players
                      : selectedTeam2Players
                    ).map((p) => (
                      <option key={p.id} value={p.name}>
                        #{p.jerseyNumber} - {p.name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="অথবা সরাসরি খেলোয়াড়ের নাম লিখুন..."
                    value={cardPlayerName}
                    onChange={(e) => setCardPlayerName(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white placeholder-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    মিনিট:
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={cardMinute}
                    onChange={(e) => setCardMinute(parseInt(e.target.value, 10))}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    কারণ:
                  </label>
                  <input
                    type="text"
                    value={cardDetail}
                    onChange={(e) => setCardDetail(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCardModal(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold"
                >
                  কার্ড যুক্ত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOTM Modal */}
      {showMOTMModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/40 p-5 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-amber-400 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                <span>ম্যান অফ দ্য ম্যাচ নির্বাচন</span>
              </h3>
              <button
                onClick={() => setShowMOTMModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMOTM} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  খেলোয়াড়ের দল:
                </label>
                <select
                  value={motmTeamId}
                  onChange={(e) => {
                    const newTeamId = e.target.value;
                    setMotmTeamId(newTeamId);
                    const players =
                      newTeamId === currentMatch.team1Id
                        ? selectedTeam1Players
                        : selectedTeam2Players;
                    if (players.length > 0) {
                      setMotmPlayerId(players[0].id);
                      setMotmPlayerName(players[0].name);
                    }
                  }}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                >
                  <option value={currentMatch.team1Id}>{team1?.name}</option>
                  <option value={currentMatch.team2Id}>{team2?.name}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  সেরা খেলোয়াড় নির্বাচন করুন:
                </label>
                <select
                  value={motmPlayerName}
                  onChange={(e) => {
                    const selectedName = e.target.value;
                    setMotmPlayerName(selectedName);
                    const allP = [...selectedTeam1Players, ...selectedTeam2Players];
                    const found = allP.find((p) => p.name === selectedName);
                    if (found) setMotmPlayerId(found.id);
                  }}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                >
                  {(motmTeamId === currentMatch.team1Id
                    ? selectedTeam1Players
                    : selectedTeam2Players
                  ).map((p) => (
                    <option key={p.id} value={p.name}>
                      #{p.jerseyNumber} - {p.name} ({p.position})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMOTMModal(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                >
                  পুরস্কৃত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};
