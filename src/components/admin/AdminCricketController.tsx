import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Award,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Loader2,
  RotateCcw,
  Settings2,
  ShieldAlert,
  Sparkles,
  Tv,
  UserPlus,
  X,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import {
  CricketBattingEntry,
  CricketBowlingEntry,
  CricketDismissalType,
  CricketExtraType,
  CricketInnings,
  CricketMatchData,
  CricketMatchRules,
  CricketPitchType,
  Match,
  MatchStatus,
} from '../../types/tournament';
import { getMatchStatusLabel, toBengaliNumber } from '../../utils/bengali';
import {
  applyBallToInnings,
  ballsToOversString,
  calculateRunRate,
  createDefaultCricketMatchData,
  createEmptyInnings,
  getCricketPitchLabel,
  getDefaultCricketRules,
  getMaxWicketsForRules,
  undoLastBallInInnings,
} from '../../utils/cricket';
import { parseLiveStreamUrl } from '../../utils/streaming';
import { CricketScorecardEditor } from './CricketScorecardEditor';

interface AdminCricketControllerProps {
  match: Match;
}

const CRICKET_STATUSES: MatchStatus[] = [
  'upcoming',
  'live',
  'innings_break',
  'super_over',
  'completed',
  'walkover',
  'postponed',
  'abandoned',
];

export const AdminCricketController: React.FC<AdminCricketControllerProps> = ({ match }) => {
  const {
    teams,
    activeTournament,
    updateCricketMatchData,
    setMatchStatus,
    setWalkoverWinner,
    setManOfTheMatch,
    addQuickPlayer,
    updateMatchLiveStream,
    useBengaliNumerals,
  } = useTournament();

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));

  const team1 = teams.find((t) => t.id === match.team1Id);
  const team2 = teams.find((t) => t.id === match.team2Id);

  const cd: CricketMatchData =
    match.cricketData ||
    createDefaultCricketMatchData(
      match.team1Id,
      match.team2Id,
      activeTournament.cricketRules || getDefaultCricketRules('short_pitch')
    );

  const rules = cd.rules || getDefaultCricketRules('short_pitch');
  const currentInningsNum = cd.currentInnings || 1;
  const activeInn: CricketInnings =
    currentInningsNum === 1
      ? cd.innings1 || createEmptyInnings(1, match.team1Id, match.team2Id)
      : cd.innings2 || createEmptyInnings(2, match.team2Id, match.team1Id);

  const battingTeam = activeInn.battingTeamId === team1?.id ? team1 : team2;
  const bowlingTeam = activeInn.bowlingTeamId === team1?.id ? team1 : team2;

  // UI Panels
  const [showRulesEditor, setShowRulesEditor] = useState(false);
  const [showScorecardEditor, setShowScorecardEditor] = useState(false);
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [showExtraModal, setShowExtraModal] = useState<CricketExtraType | null>(null);
  const [showMOTMModal, setShowMOTMModal] = useState(false);

  // Extra & Wicket modal states
  const [extraRunsInput, setExtraRunsInput] = useState(0);
  const [wicketType, setWicketType] = useState<CricketDismissalType>('bowled');
  const [wicketFielder, setWicketFielder] = useState('');
  const [wicketDismissedId, setWicketDismissedId] = useState<string>('');
  const [wicketRunsScored, setWicketRunsScored] = useState(0);

  // Inline Guest Player states
  const [guestBatterName, setGuestBatterName] = useState('');
  const [guestBowlerName, setGuestBowlerName] = useState('');

  // MOTM Modal State
  const [motmTeamId, setMotmTeamId] = useState(match.manOfTheMatchTeamId || match.team1Id);
  const [motmPlayerId, setMotmPlayerId] = useState(match.manOfTheMatchPlayerId || '');
  const [motmPlayerName, setMotmPlayerName] = useState(match.manOfTheMatchPlayerName || '');

  // Live Stream State
  const [streamUrlInput, setStreamUrlInput] = useState(match.liveStreamUrl || '');
  const [isStreamLiveLocal, setIsStreamLiveLocal] = useState(Boolean(match.isStreamingLive));
  const [isSyncingStream, setIsSyncingStream] = useState(false);
  const [streamSyncStatus, setStreamSyncStatus] = useState<{ text: string; isError: boolean } | null>(null);
  const parsedStream = parseLiveStreamUrl(streamUrlInput);

  // Helper to commit cricketData safely
  const commitCricketData = (nextCd: CricketMatchData, nextStatus?: MatchStatus) => {
    updateCricketMatchData(match.id, nextCd, nextStatus);
  };

  const commitActiveInnings = (nextInn: CricketInnings, nextStatus?: MatchStatus) => {
    const nextCd: CricketMatchData = {
      ...cd,
      innings1:
        currentInningsNum === 1
          ? nextInn
          : cd.innings1 || createEmptyInnings(1, match.team1Id, match.team2Id),
      innings2:
        currentInningsNum === 2
          ? nextInn
          : cd.innings2 || createEmptyInnings(2, match.team2Id, match.team1Id),
    };
    commitCricketData(nextCd, nextStatus);
  };

  // Toss Handlers
  const handleSetToss = (winnerId: string, decision: 'bat' | 'bowl') => {
    const otherId = winnerId === match.team1Id ? match.team2Id : match.team1Id;
    const batFirstId = decision === 'bat' ? winnerId : otherId;
    const bowlFirstId = decision === 'bat' ? otherId : winnerId;

    const inn1Empty = (cd.innings1?.ballHistory?.length || 0) === 0 && (cd.innings1?.totalRuns || 0) === 0;
    const inn2Empty = (cd.innings2?.ballHistory?.length || 0) === 0 && (cd.innings2?.totalRuns || 0) === 0;

    commitCricketData({
      ...cd,
      tossWinnerTeamId: winnerId,
      tossDecision: decision,
      innings1: inn1Empty
        ? createEmptyInnings(1, batFirstId, bowlFirstId)
        : cd.innings1,
      innings2: inn2Empty
        ? createEmptyInnings(2, bowlFirstId, batFirstId)
        : cd.innings2,
    });
  };

  // Rules Updater
  const handleUpdateRules = (updates: Partial<CricketMatchRules>) => {
    commitCricketData({
      ...cd,
      rules: { ...rules, ...updates },
    });
  };

  const handleSwitchPitchPreset = (pitch: CricketPitchType) => {
    commitCricketData({
      ...cd,
      rules: getDefaultCricketRules(pitch),
    });
  };

  // Select or Add Batter to Active Innings
  const handleSelectBatter = (slot: 'striker' | 'nonStriker', playerName: string, playerId?: string) => {
    if (!playerName) return;
    let existing = activeInn.battingCard.find(
      (b) => (playerId && b.playerId === playerId) || b.playerName === playerName
    );
    let updatedCard = [...activeInn.battingCard];
    if (!existing) {
      existing = {
        id: `bat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        playerId,
        playerName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        dismissalType: 'not_out',
        battingOrder: updatedCard.length + 1,
      };
      updatedCard.push(existing);
    }
    commitActiveInnings({
      ...activeInn,
      battingCard: updatedCard,
      strikerId: slot === 'striker' ? existing.id : activeInn.strikerId,
      nonStrikerId: slot === 'nonStriker' ? existing.id : activeInn.nonStrikerId,
    });
  };

  // Select or Add Bowler to Active Innings
  const handleSelectBowler = (playerName: string, playerId?: string) => {
    if (!playerName) return;
    let existing = activeInn.bowlingCard.find(
      (bw) => (playerId && bw.playerId === playerId) || bw.playerName === playerName
    );
    let updatedCard = [...activeInn.bowlingCard];
    if (!existing) {
      existing = {
        id: `bowl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        playerId,
        playerName,
        ballsBowled: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
      };
      updatedCard.push(existing);
    }
    commitActiveInnings({
      ...activeInn,
      bowlingCard: updatedCard,
      currentBowlerId: existing.id,
    });
  };

  const handleAddGuestBatter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!battingTeam || !guestBatterName.trim()) return;
    const p = addQuickPlayer(battingTeam.id, guestBatterName.trim(), 'ব্যাটার');
    if (p) {
      handleSelectBatter(!activeInn.strikerId ? 'striker' : 'nonStriker', p.name, p.id);
    }
    setGuestBatterName('');
  };

  const handleAddGuestBowler = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bowlingTeam || !guestBowlerName.trim()) return;
    const p = addQuickPlayer(bowlingTeam.id, guestBowlerName.trim(), 'বোলার');
    if (p) {
      handleSelectBowler(p.name, p.id);
    }
    setGuestBowlerName('');
  };

  const handleSwapStrike = () => {
    commitActiveInnings({
      ...activeInn,
      strikerId: activeInn.nonStrikerId,
      nonStrikerId: activeInn.strikerId,
    });
  };

  // Record Legal Delivery (0,1,2,3,4,6)
  const striker = activeInn.battingCard.find((b) => b.id === activeInn.strikerId);
  const nonStriker = activeInn.battingCard.find((b) => b.id === activeInn.nonStrikerId);
  const currentBowler = activeInn.bowlingCard.find((bw) => bw.id === activeInn.currentBowlerId);
  const readyToBowl = Boolean(striker && currentBowler);
  const bowlerQuotaReached = Boolean(
    currentBowler && currentBowler.ballsBowled >= rules.maxOversPerBowler * 6
  );

  const handleRecordRuns = (runs: number) => {
    if (!readyToBowl) return;
    const nextInn = applyBallToInnings(activeInn, rules, {
      runsOffBat: runs,
      extraType: 'none',
      isWicket: false,
    });
    const autoLive = match.status === 'upcoming' || match.status === 'innings_break' ? 'live' : undefined;
    commitActiveInnings(nextInn, autoLive);
  };

  const handleConfirmExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!readyToBowl || !showExtraModal) return;
    const nextInn = applyBallToInnings(activeInn, rules, {
      runsOffBat: showExtraModal === 'no_ball' ? extraRunsInput : 0,
      extraType: showExtraModal,
      extraRuns: showExtraModal === 'no_ball' ? 0 : extraRunsInput,
      isWicket: false,
    });
    const autoLive = match.status === 'upcoming' || match.status === 'innings_break' ? 'live' : undefined;
    commitActiveInnings(nextInn, autoLive);
    setShowExtraModal(null);
    setExtraRunsInput(0);
  };

  const handleConfirmWicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!readyToBowl) return;
    const nextInn = applyBallToInnings(activeInn, rules, {
      runsOffBat: wicketRunsScored,
      extraType: 'none',
      isWicket: true,
      dismissalType: wicketType,
      dismissedBatterId: wicketDismissedId || activeInn.strikerId,
      fielderName: wicketFielder.trim() || undefined,
    });
    const autoLive = match.status === 'upcoming' || match.status === 'innings_break' ? 'live' : undefined;
    commitActiveInnings(nextInn, autoLive);
    setShowWicketModal(false);
    setWicketFielder('');
    setWicketRunsScored(0);
  };

  const handleUndoBall = () => {
    if (!activeInn.ballHistory.length) return;
    const prevInn = undoLastBallInInnings(activeInn, rules);
    commitActiveInnings(prevInn);
  };

  const handleSwitchInnings = (innNum: 1 | 2) => {
    commitCricketData(
      {
        ...cd,
        currentInnings: innNum,
      },
      innNum === 2 && match.status === 'innings_break' ? 'live' : undefined
    );
  };

  // Super Over Update
  const superOver = cd.superOver || {
    enabled: false,
    team1Runs: 0,
    team1Wickets: 0,
    team1Balls: 6,
    team2Runs: 0,
    team2Wickets: 0,
    team2Balls: 6,
  };

  const handleUpdateSuperOver = (updates: Partial<typeof superOver>) => {
    const nextSO = { ...superOver, ...updates };
    commitCricketData(
      { ...cd, superOver: nextSO },
      nextSO.enabled && !nextSO.winnerTeamId ? 'super_over' : undefined
    );
  };

  // Stream Sync
  const handleSyncStreamToSupabase = async (nextLive: boolean, nextUrl: string) => {
    setIsSyncingStream(true);
    setStreamSyncStatus(null);
    const ok = await updateMatchLiveStream(match.id, nextLive, nextUrl);
    setIsSyncingStream(false);
    setStreamSyncStatus({
      text: ok
        ? nextLive
          ? 'লাইভ স্ট্রিমিং চালু ও Supabase-এ সিঙ্ক হয়েছে!'
          : 'লাইভ স্ট্রিমিং বন্ধ করা হয়েছে।'
        : 'লোকালি সেভ হয়েছে (Supabase সিঙ্ক হয়নি)।',
      isError: !ok,
    });
  };

  // Chase / RRR calculations for 2nd Innings
  const targetRuns = (cd.innings1?.totalRuns || 0) + 1;
  const maxBalls = Math.max(1, rules.oversPerInnings) * 6;
  const remainingBalls = Math.max(0, maxBalls - activeInn.legalBalls);
  const runsNeeded = Math.max(0, targetRuns - activeInn.totalRuns);

  return (
    <div className="space-y-4">
      {/* 1. Match Status & Special Conditions Bar */}
      <div className="rounded-2xl bg-[#07221a] border border-emerald-800/60 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-amber-400">🏏 ম্যাচ অবস্থা ও ফলাফল নিয়ন্ত্রণ:</span>
          <span className="text-[11px] font-semibold text-emerald-300">
            {getCricketPitchLabel(rules.pitchType)} · {num(rules.oversPerInnings)} ওভার
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {CRICKET_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setMatchStatus(match.id, st)}
              className={`min-h-[38px] px-2 py-1 rounded-xl text-[11px] font-bold transition border ${
                match.status === st
                  ? st === 'live' || st === 'super_over'
                    ? 'bg-red-600 text-white border-red-400 shadow'
                    : 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                  : 'bg-[#04140f] text-slate-300 border-emerald-900/60 hover:bg-[#092920]'
              }`}
            >
              {getMatchStatusLabel(st)}
            </button>
          ))}
        </div>

        {/* Walkover Winner Selector */}
        {match.status === 'walkover' && (
          <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-300">
              ওয়াকওভারে কোন দল জয়ী হবে নির্বাচন করুন:
            </span>
            <div className="flex items-center gap-2">
              {[team1, team2].map(
                (t) =>
                  t && (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setWalkoverWinner(match.id, t.id)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border transition ${
                        cd.walkoverWinnerTeamId === t.id
                          ? 'bg-emerald-600 text-white border-emerald-400'
                          : 'bg-[#051a14] text-slate-200 border-emerald-800'
                      }`}
                    >
                      {t.name}
                    </button>
                  )
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Toss & Custom Rules Collapsible Header */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Toss Card */}
        <div className="rounded-2xl bg-[#07221a] border border-emerald-800/60 p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-emerald-300 flex items-center justify-between">
            <span>🪙 টস (Toss) ও ব্যাটিং ক্রম</span>
            {cd.tossWinnerTeamId && (
              <span className="text-[11px] text-amber-300">
                {(cd.tossWinnerTeamId === team1?.id ? team1?.shortName : team2?.shortName) || ''}:{' '}
                {cd.tossDecision === 'bat' ? 'ব্যাটিং' : 'বোলিং'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={cd.tossWinnerTeamId || ''}
              onChange={(e) => handleSetToss(e.target.value, cd.tossDecision || 'bat')}
              className="min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
            >
              <option value="">টস জয়ী দল...</option>
              {team1 && <option value={team1.id}>{team1.name}</option>}
              {team2 && <option value={team2.id}>{team2.name}</option>}
            </select>
            <div className="grid grid-cols-2 gap-1.5">
              {(['bat', 'bowl'] as const).map((dec) => (
                <button
                  key={dec}
                  type="button"
                  disabled={!cd.tossWinnerTeamId}
                  onClick={() => cd.tossWinnerTeamId && handleSetToss(cd.tossWinnerTeamId, dec)}
                  className={`min-h-[40px] rounded-xl text-xs font-bold border transition disabled:opacity-40 ${
                    cd.tossDecision === dec && cd.tossWinnerTeamId
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : 'bg-[#04140f] text-slate-300 border-emerald-900/60'
                  }`}
                >
                  {dec === 'bat' ? 'ব্যাটিং' : 'বোলিং'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Custom Match Rules Quick Toggle */}
        <div className="rounded-2xl bg-[#07221a] border border-emerald-800/60 p-3.5 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowRulesEditor(!showRulesEditor)}
            className="w-full flex items-center justify-between text-xs font-bold text-white"
          >
            <span className="flex items-center gap-1.5 text-amber-300">
              <Settings2 className="w-4 h-4" />
              <span>কাস্টম ক্রিকেট নিয়মাবলি ({getCricketPitchLabel(rules.pitchType)})</span>
            </span>
            {showRulesEditor ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-300">
            <span className="px-2 py-0.5 rounded bg-[#04140f] border border-emerald-900">
              {num(rules.oversPerInnings)} ওভার
            </span>
            <span className="px-2 py-0.5 rounded bg-[#04140f] border border-emerald-900">
              {num(rules.playersPerTeam)} জন/দল
            </span>
            <span className="px-2 py-0.5 rounded bg-[#04140f] border border-emerald-900">
              বোলার সর্বোচ্চ {num(rules.maxOversPerBowler)} ওভার
            </span>
            <span className="px-2 py-0.5 rounded bg-[#04140f] border border-emerald-900">
              Wd/NB রান: {rules.extrasOnWideAndNoBall ? 'হ্যাঁ' : 'না'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#04140f] border border-emerald-900">
              লাস্ট ম্যান: {rules.lastManBatting ? 'চালু' : 'বন্ধ'}
            </span>
          </div>
        </div>
      </div>

      {showRulesEditor && (
        <div className="rounded-2xl bg-[#051a14] border border-amber-500/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-300">পিচ ধরন ও কাস্টম নিয়ম:</span>
            <div className="flex items-center gap-2">
              {(['short_pitch', 'full_pitch'] as CricketPitchType[]).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => handleSwitchPitchPreset(pt)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border ${
                    rules.pitchType === pt
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {getCricketPitchLabel(pt)} প্রিসেট
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">মোট ওভার/ইনিংস</label>
              <input
                type="number"
                min={1}
                max={50}
                value={rules.oversPerInnings}
                onChange={(e) =>
                  handleUpdateRules({ oversPerInnings: Math.max(1, parseInt(e.target.value, 10) || 6) })
                }
                className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">দলে প্লেয়ার সংখ্যা</label>
              <input
                type="number"
                min={2}
                max={15}
                value={rules.playersPerTeam}
                onChange={(e) =>
                  handleUpdateRules({ playersPerTeam: Math.max(2, parseInt(e.target.value, 10) || 8) })
                }
                className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">বোলার সর্বোচ্চ ওভার</label>
              <input
                type="number"
                min={1}
                max={15}
                value={rules.maxOversPerBowler}
                onChange={(e) =>
                  handleUpdateRules({ maxOversPerBowler: Math.max(1, parseInt(e.target.value, 10) || 2) })
                }
                className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {(
              [
                { key: 'extrasOnWideAndNoBall', label: 'Wide/NB অতিরিক্ত রান' },
                { key: 'freeHitEnabled', label: 'ফ্রি-হিট (Free Hit)' },
                { key: 'lbwEnabled', label: 'LBW আউট চালু' },
                { key: 'lastManBatting', label: 'লাস্ট ম্যান ব্যাটিং' },
              ] as const
            ).map((tog) => (
              <label
                key={tog.key}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] font-semibold text-slate-200 cursor-pointer"
              >
                <span>{tog.label}</span>
                <input
                  type="checkbox"
                  checked={rules[tog.key]}
                  onChange={(e) => handleUpdateRules({ [tog.key]: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 3. Live Cricket Scoreboard & Ball-by-Ball Scorer */}
      <div className="rounded-2xl bg-gradient-to-b from-[#0a2c22] via-[#061f18] to-[#04140f] border border-emerald-700/60 p-4 shadow-xl space-y-4">
        {/* Innings Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-emerald-900/50">
          <div className="flex items-center gap-2">
            {([1, 2] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleSwitchInnings(n)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border transition ${
                  currentInningsNum === n
                    ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                    : 'bg-[#04140f] text-slate-300 border-emerald-900/60'
                }`}
              >
                {n === 1 ? '১ম ইনিংস' : '২য় ইনিংস'} (
                {(n === 1
                  ? cd.innings1?.battingTeamId === team1?.id
                    ? team1?.shortName
                    : team2?.shortName
                  : cd.innings2?.battingTeamId === team1?.id
                  ? team1?.shortName
                  : team2?.shortName) || `দল ${n}`}
                )
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowScorecardEditor(!showScorecardEditor)}
            className="min-h-[40px] px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold"
          >
            {showScorecardEditor ? 'লাইভ প্যাডে ফিরুন' : '📊 পূর্ণ স্কোরকার্ড এডিট'}
          </button>
        </div>

        {/* Live Score Hero Box */}
        <div className="rounded-2xl bg-[#04140f]/90 border border-emerald-800/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: battingTeam?.color || '#10b981' }}
              />
              <span className="text-sm font-bold text-white">{battingTeam?.name || 'ব্যাটিং দল'}</span>
              {activeInn.freeHitActive && (
                <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black animate-pulse flex items-center gap-1">
                  <Flame className="w-3 h-3" /> FREE HIT
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2.5 mt-1 tabular-nums">
              <span className="text-3xl sm:text-4xl font-display font-black text-amber-300">
                {num(activeInn.totalRuns)}/{num(activeInn.wickets)}
              </span>
              <span className="text-sm font-bold text-emerald-300">
                ({num(ballsToOversString(activeInn.legalBalls))} / {num(rules.oversPerInnings)} ওভার)
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
              CRR: <strong className="text-white">{num(calculateRunRate(activeInn.totalRuns, activeInn.legalBalls))}</strong>
              {' · '}অতিরিক্ত: {num(activeInn.extras.wides + activeInn.extras.noBalls + activeInn.extras.byes + activeInn.extras.legByes)}
            </div>
          </div>

          {currentInningsNum === 2 && cd.innings1 && (
            <div className="rounded-xl bg-amber-950/30 border border-amber-500/40 px-3.5 py-2.5 text-right tabular-nums">
              <div className="text-[11px] text-amber-300 font-bold">
                টার্গেট: {num(targetRuns)} রান
              </div>
              <div className="text-xs font-bold text-white mt-0.5">
                {runsNeeded === 0
                  ? 'টার্গেট অর্জিত!'
                  : `${num(remainingBalls)} বলে প্রয়োজন ${num(runsNeeded)} রান`}
              </div>
              <div className="text-[11px] text-sky-300 mt-0.5">
                RRR: {num(calculateRunRate(runsNeeded, remainingBalls))}
              </div>
            </div>
          )}
        </div>

        {showScorecardEditor ? (
          <CricketScorecardEditor match={match} team1={team1} team2={team2} />
        ) : (
          <>
            {/* Striker / Non-Striker / Current Bowler Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {/* Striker */}
              <div className="rounded-xl bg-[#051a14] border border-emerald-900/60 p-2.5 space-y-1.5">
                <label className="text-[11px] font-bold text-emerald-400 flex items-center justify-between">
                  <span>🏏 স্ট্রাইকার ব্যাটার *</span>
                  {striker && (
                    <span className="text-amber-300 tabular-nums">
                      {num(striker.runs)}({num(striker.balls)})
                    </span>
                  )}
                </label>
                <select
                  value={striker?.playerName || ''}
                  onChange={(e) => {
                    const p = battingTeam?.players.find((pl) => pl.name === e.target.value);
                    handleSelectBatter('striker', e.target.value, p?.id);
                  }}
                  className="w-full min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-lg px-2 text-xs text-white"
                >
                  <option value="">স্ট্রাইকার নির্বাচন...</option>
                  {battingTeam?.players.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                  {activeInn.battingCard
                    .filter((b) => !b.isOut && !battingTeam?.players.some((p) => p.name === b.playerName))
                    .map((b) => (
                      <option key={b.id} value={b.playerName}>
                        {b.playerName}
                      </option>
                    ))}
                </select>
              </div>

              {/* Non-Striker + Swap */}
              <div className="rounded-xl bg-[#051a14] border border-emerald-900/60 p-2.5 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 flex items-center justify-between">
                  <span>নন-স্ট্রাইকার</span>
                  <button
                    type="button"
                    onClick={handleSwapStrike}
                    className="text-[10px] px-2 py-0.5 rounded bg-emerald-900/70 text-emerald-200 flex items-center gap-1 hover:bg-emerald-800"
                  >
                    <ArrowLeftRight className="w-3 h-3" /> স্ট্রাইক বদল
                  </button>
                </label>
                <select
                  value={nonStriker?.playerName || ''}
                  onChange={(e) => {
                    const p = battingTeam?.players.find((pl) => pl.name === e.target.value);
                    handleSelectBatter('nonStriker', e.target.value, p?.id);
                  }}
                  className="w-full min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-lg px-2 text-xs text-white"
                >
                  <option value="">নন-স্ট্রাইকার নির্বাচন...</option>
                  {battingTeam?.players.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                  {activeInn.battingCard
                    .filter((b) => !b.isOut && !battingTeam?.players.some((p) => p.name === b.playerName))
                    .map((b) => (
                      <option key={b.id} value={b.playerName}>
                        {b.playerName}
                      </option>
                    ))}
                </select>
              </div>

              {/* Current Bowler */}
              <div className="rounded-xl bg-[#051a14] border border-emerald-900/60 p-2.5 space-y-1.5">
                <label className="text-[11px] font-bold text-sky-400 flex items-center justify-between">
                  <span>⚡ বর্তমান বোলার *</span>
                  {currentBowler && (
                    <span className="text-sky-200 tabular-nums">
                      {num(currentBowler.wickets)}/{num(currentBowler.runsConceded)} (
                      {num(ballsToOversString(currentBowler.ballsBowled))})
                    </span>
                  )}
                </label>
                <select
                  value={currentBowler?.playerName || ''}
                  onChange={(e) => {
                    const p = bowlingTeam?.players.find((pl) => pl.name === e.target.value);
                    handleSelectBowler(e.target.value, p?.id);
                  }}
                  className="w-full min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-lg px-2 text-xs text-white"
                >
                  <option value="">বোলার নির্বাচন...</option>
                  {bowlingTeam?.players.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                  {activeInn.bowlingCard
                    .filter((bw) => !bowlingTeam?.players.some((p) => p.name === bw.playerName))
                    .map((bw) => (
                      <option key={bw.id} value={bw.playerName}>
                        {bw.playerName}
                      </option>
                    ))}
                </select>
                {bowlerQuotaReached && (
                  <p className="text-[10px] text-amber-400 font-semibold">
                    সতর্কতা: এই বোলারের সর্বোচ্চ {num(rules.maxOversPerBowler)} ওভার কোটা পূর্ণ হয়েছে!
                  </p>
                )}
              </div>
            </div>

            {/* Quick In-Match Guest Player Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <form onSubmit={handleAddGuestBatter} className="flex gap-1.5">
                <input
                  type="text"
                  value={guestBatterName}
                  onChange={(e) => setGuestBatterName(e.target.value)}
                  placeholder="+ নতুন ব্যাটার যোগ (ব্যাটিং দল)..."
                  className="flex-1 min-h-[38px] bg-[#04140f] border border-emerald-900/70 rounded-lg px-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>যোগ</span>
                </button>
              </form>
              <form onSubmit={handleAddGuestBowler} className="flex gap-1.5">
                <input
                  type="text"
                  value={guestBowlerName}
                  onChange={(e) => setGuestBowlerName(e.target.value)}
                  placeholder="+ নতুন বোলার যোগ (বোলিং দল)..."
                  className="flex-1 min-h-[38px] bg-[#04140f] border border-emerald-900/70 rounded-lg px-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>যোগ</span>
                </button>
              </form>
            </div>

            {/* Ball-by-Ball One-Tap Scoring Pad */}
            {!readyToBowl && (
              <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs text-amber-200 font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>বল এন্ট্রি শুরু করতে উপরের তালিকা থেকে স্ট্রাইকার ও বোলার নির্বাচন করুন।</span>
              </div>
            )}

            <div className="space-y-2.5">
              {/* Runs Buttons */}
              <div className="grid grid-cols-6 gap-2">
                {[0, 1, 2, 3, 4, 6].map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={!readyToBowl}
                    onClick={() => handleRecordRuns(r)}
                    className={`min-h-[52px] rounded-xl font-display font-black text-lg transition shadow disabled:opacity-40 ${
                      r === 6
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : r === 4
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-[#082b21] hover:bg-[#0d3b2e] text-white border border-emerald-700/60'
                    }`}
                  >
                    {num(r)}
                  </button>
                ))}
              </div>

              {/* Extras & Wicket & Undo Row */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                {(
                  [
                    { type: 'wide', label: 'Wide' },
                    { type: 'no_ball', label: 'No Ball' },
                    { type: 'bye', label: 'Bye' },
                    { type: 'leg_bye', label: 'Leg Bye' },
                  ] as const
                ).map((ex) => (
                  <button
                    key={ex.type}
                    type="button"
                    disabled={!readyToBowl}
                    onClick={() => {
                      setExtraRunsInput(ex.type === 'bye' || ex.type === 'leg_bye' ? 1 : 0);
                      setShowExtraModal(ex.type);
                    }}
                    className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs font-bold disabled:opacity-40"
                  >
                    + {ex.label}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={!readyToBowl}
                  onClick={() => {
                    setWicketDismissedId(activeInn.strikerId || '');
                    setShowWicketModal(true);
                  }}
                  className="min-h-[44px] rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black shadow disabled:opacity-40"
                >
                  আউট (W)
                </button>

                <button
                  type="button"
                  disabled={activeInn.ballHistory.length === 0}
                  onClick={handleUndoBall}
                  className="min-h-[44px] rounded-xl bg-amber-950/60 hover:bg-amber-900/70 border border-amber-600/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>
              </div>
            </div>

            {/* Recent Balls Ticker */}
            {activeInn.ballHistory.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
                <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1">সাম্প্রতিক বল:</span>
                {activeInn.ballHistory.slice(-12).map((b) => (
                  <span
                    key={b.id}
                    className={`min-w-[30px] h-7 px-2 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                      b.isWicket
                        ? 'bg-red-600 text-white'
                        : b.runsOffBat === 6
                        ? 'bg-amber-500 text-slate-950'
                        : b.runsOffBat === 4
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#04140f] text-slate-200 border border-emerald-800/60'
                    }`}
                  >
                    {b.label}
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* 4. Super Over Panel */}
      <div className="rounded-2xl bg-[#061e18] border border-emerald-900/60 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>সুপার ওভার (Super Over — ম্যাচ টাই হলে)</span>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-amber-300 cursor-pointer">
            <input
              type="checkbox"
              checked={superOver.enabled}
              onChange={(e) => handleUpdateSuperOver({ enabled: e.target.checked })}
              className="w-4 h-4 accent-amber-500"
            />
            <span>সুপার ওভার চালু</span>
          </label>
        </div>

        {superOver.enabled && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-emerald-900/50">
            <div className="p-2.5 rounded-xl bg-[#04140f] border border-emerald-900/50 space-y-1.5">
              <div className="text-[11px] font-bold text-emerald-300 truncate">{team1?.name}</div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={superOver.team1Runs}
                  onChange={(e) => handleUpdateSuperOver({ team1Runs: parseInt(e.target.value, 10) || 0 })}
                  placeholder="রান"
                  className="min-h-[36px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  max={2}
                  value={superOver.team1Wickets}
                  onChange={(e) =>
                    handleUpdateSuperOver({ team1Wickets: parseInt(e.target.value, 10) || 0 })
                  }
                  placeholder="উইকেট"
                  className="min-h-[36px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#04140f] border border-emerald-900/50 space-y-1.5">
              <div className="text-[11px] font-bold text-sky-300 truncate">{team2?.name}</div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={superOver.team2Runs}
                  onChange={(e) => handleUpdateSuperOver({ team2Runs: parseInt(e.target.value, 10) || 0 })}
                  placeholder="রান"
                  className="min-h-[36px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  max={2}
                  value={superOver.team2Wickets}
                  onChange={(e) =>
                    handleUpdateSuperOver({ team2Wickets: parseInt(e.target.value, 10) || 0 })
                  }
                  placeholder="উইকেট"
                  className="min-h-[36px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#04140f] border border-emerald-900/50 space-y-1.5">
              <div className="text-[11px] font-bold text-amber-300">সুপার ওভার বিজয়ী:</div>
              <select
                value={superOver.winnerTeamId || ''}
                onChange={(e) => handleUpdateSuperOver({ winnerTeamId: e.target.value || undefined })}
                className="w-full min-h-[36px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
              >
                <option value="">বিজয়ী নির্বাচন...</option>
                {team1 && <option value={team1.id}>{team1.name}</option>}
                {team2 && <option value={team2.id}>{team2.name}</option>}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 5. Man of the Match + Live Stream Controller */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#061e18] border border-emerald-900/60 p-4 flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              <span>ম্যান অব দ্য ম্যাচ (MoM)</span>
            </div>
            <p className="text-xs text-white font-semibold mt-1">
              {match.manOfTheMatchPlayerName || 'এখনও নির্বাচিত হয়নি'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMOTMModal(true)}
            className="min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
          >
            নির্বাচন করুন
          </button>
        </div>

        <div className="rounded-2xl bg-[#061e18] border border-emerald-900/60 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Tv className="w-4 h-4 text-emerald-400" />
              <span>লাইভ স্ট্রিম কন্ট্রোলার</span>
            </span>
            <button
              type="button"
              disabled={isSyncingStream}
              onClick={() => {
                const next = !isStreamLiveLocal;
                setIsStreamLiveLocal(next);
                handleSyncStreamToSupabase(next, streamUrlInput);
              }}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-bold border ${
                isStreamLiveLocal
                  ? 'bg-red-600 text-white border-red-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {isSyncingStream ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : isStreamLiveLocal ? 'LIVE চালু' : 'বন্ধ আছে'}
            </button>
          </div>
          <div className="flex gap-1.5">
            <input
              type="url"
              value={streamUrlInput}
              onChange={(e) => setStreamUrlInput(e.target.value)}
              placeholder="Facebook / YouTube Live লিংক দিন..."
              className="flex-1 min-h-[38px] bg-[#04140f] border border-emerald-800 rounded-lg px-2.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => handleSyncStreamToSupabase(isStreamLiveLocal, streamUrlInput)}
              className="min-h-[38px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              সেভ
            </button>
            {parsedStream.isValid && (
              <a
                href={streamUrlInput}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-2.5 rounded-lg bg-blue-600 text-white flex items-center"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          {streamSyncStatus && (
            <p className={`text-[11px] ${streamSyncStatus.isError ? 'text-red-400' : 'text-emerald-400'}`}>
              {streamSyncStatus.text}
            </p>
          )}
        </div>
      </div>

      {/* Extra Modal */}
      {showExtraModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleConfirmExtra}
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/40 p-5 space-y-4 text-slate-100"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-sm font-bold text-amber-300">
                {showExtraModal === 'wide'
                  ? 'ওয়াইড (Wide) বল'
                  : showExtraModal === 'no_ball'
                  ? 'নো বল (No Ball)'
                  : showExtraModal === 'bye'
                  ? 'বাই (Bye) রান'
                  : 'লেগ বাই (Leg Bye) রান'}
              </h4>
              <button type="button" onClick={() => setShowExtraModal(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-2">
                {showExtraModal === 'no_ball'
                  ? 'নো-বলে ব্যাট থেকে অতিরিক্ত রান:'
                  : showExtraModal === 'wide'
                  ? 'দৌড়ে নেওয়া অতিরিক্ত বাই রান (0 = শুধু ওয়াইড):'
                  : 'মোট দৌড়ে নেওয়া রান:'}
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[0, 1, 2, 3, 4].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setExtraRunsInput(v)}
                    className={`min-h-[42px] rounded-xl font-bold text-sm border ${
                      extraRunsInput === v
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-white border-slate-700'
                    }`}
                  >
                    {num(v)}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              নিশ্চিত করুন
            </button>
          </form>
        </div>
      )}

      {/* Wicket Modal */}
      {showWicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleConfirmWicket}
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-red-500/40 p-5 space-y-3 text-slate-100"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-sm font-bold text-red-400 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                <span>উইকেট এন্ট্রি করুন</span>
              </h4>
              <button type="button" onClick={() => setShowWicketModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] text-slate-300 mb-1">আউটের ধরন:</label>
              <select
                value={wicketType}
                onChange={(e) => setWicketType(e.target.value as CricketDismissalType)}
                className="w-full min-h-[42px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
              >
                <option value="bowled">বোল্ড (Bowled)</option>
                <option value="caught">ক্যাচ আউট (Caught)</option>
                <option value="run_out">রান আউট (Run Out)</option>
                <option value="stumped">স্টাম্পড (Stumped)</option>
                {rules.lbwEnabled && <option value="lbw">এলবিডব্লিউ (LBW)</option>}
                <option value="hit_wicket">হিট উইকেট (Hit Wicket)</option>
              </select>
            </div>

            {wicketType === 'run_out' && (
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">কোন ব্যাটার আউট হয়েছেন?</label>
                <select
                  value={wicketDismissedId}
                  onChange={(e) => setWicketDismissedId(e.target.value)}
                  className="w-full min-h-[42px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                >
                  {striker && <option value={striker.id}>{striker.playerName} (স্ট্রাইকার)</option>}
                  {nonStriker && <option value={nonStriker.id}>{nonStriker.playerName} (নন-স্ট্রাইকার)</option>}
                </select>
              </div>
            )}

            {(wicketType === 'caught' || wicketType === 'run_out' || wicketType === 'stumped') && (
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">ফিল্ডার / উইকেটকিপারের নাম:</label>
                <input
                  type="text"
                  list={`fielder-${bowlingTeam?.id}`}
                  value={wicketFielder}
                  onChange={(e) => setWicketFielder(e.target.value)}
                  placeholder="ফিল্ডারের নাম লিখুন..."
                  className="w-full min-h-[42px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                />
                <datalist id={`fielder-${bowlingTeam?.id}`}>
                  {bowlingTeam?.players.map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>
              </div>
            )}

            <div>
              <label className="block text-[11px] text-slate-300 mb-1">এই বলে সম্পন্ন রান (যদি থাকে):</label>
              <input
                type="number"
                min={0}
                max={3}
                value={wicketRunsScored}
                onChange={(e) => setWicketRunsScored(parseInt(e.target.value, 10) || 0)}
                className="w-full min-h-[40px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
            >
              উইকেট নিশ্চিত করুন
            </button>
          </form>
        </div>
      )}

      {/* MOTM Modal */}
      {showMOTMModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/40 p-5 space-y-3 text-slate-100">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-sm font-bold text-amber-400">🌟 ম্যান অব দ্য ম্যাচ নির্বাচন</h4>
              <button type="button" onClick={() => setShowMOTMModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[team1, team2].map(
                (t) =>
                  t && (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setMotmTeamId(t.id);
                        setMotmPlayerName('');
                      }}
                      className={`min-h-[38px] rounded-xl text-xs font-bold border ${
                        motmTeamId === t.id
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {t.shortName}
                    </button>
                  )
              )}
            </div>
            <input
              type="text"
              list={`motm-${motmTeamId}`}
              value={motmPlayerName}
              onChange={(e) => {
                setMotmPlayerName(e.target.value);
                const pl = teams
                  .find((t) => t.id === motmTeamId)
                  ?.players.find((p) => p.name === e.target.value);
                setMotmPlayerId(pl?.id || '');
              }}
              placeholder="সেরা খেলোয়াড়ের নাম..."
              className="w-full min-h-[42px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
            />
            <datalist id={`motm-${motmTeamId}`}>
              {(teams.find((t) => t.id === motmTeamId)?.players || []).map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={() => {
                if (!motmPlayerName.trim()) return;
                setManOfTheMatch(match.id, motmPlayerId, motmPlayerName.trim(), motmTeamId);
                setShowMOTMModal(false);
              }}
              className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              <span>সংরক্ষণ করুন</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
