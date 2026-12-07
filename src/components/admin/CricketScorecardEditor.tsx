import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Save,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import {
  CricketBattingEntry,
  CricketBowlingEntry,
  CricketDismissalType,
  CricketInnings,
  CricketMatchData,
  Match,
  Team,
} from '../../types/tournament';
import { toBengaliNumber } from '../../utils/bengali';
import {
  ballsToOversString,
  calculateEconomy,
  calculateStrikeRate,
  createDefaultCricketMatchData,
  createEmptyInnings,
  getDefaultCricketRules,
  getDismissalLabel,
  oversStringToBalls,
  recalculateInningsTotals,
} from '../../utils/cricket';

interface CricketScorecardEditorProps {
  match: Match;
  team1?: Team;
  team2?: Team;
  isModal?: boolean;
  onClose?: () => void;
}

const DISMISSAL_OPTIONS: Array<{ value: CricketDismissalType; label: string }> = [
  { value: 'not_out', label: 'নট আউট' },
  { value: 'bowled', label: 'বোল্ড' },
  { value: 'caught', label: 'ক্যাচ আউট' },
  { value: 'run_out', label: 'রান আউট' },
  { value: 'stumped', label: 'স্টাম্পড' },
  { value: 'lbw', label: 'এলবিডব্লিউ (LBW)' },
  { value: 'hit_wicket', label: 'হিট উইকেট' },
  { value: 'retired', label: 'রিটায়ার্ড' },
];

export const CricketScorecardEditor: React.FC<CricketScorecardEditorProps> = ({
  match,
  team1,
  team2,
  isModal = false,
  onClose,
}) => {
  const { activeTournament, updateCricketMatchData, addQuickPlayer, useBengaliNumerals } =
    useTournament();

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));

  const getCricketData = (): CricketMatchData => {
    if (match.cricketData) return match.cricketData;
    const rules = activeTournament.cricketRules || getDefaultCricketRules('short_pitch');
    return createDefaultCricketMatchData(match.team1Id, match.team2Id, rules);
  };

  const cd = getCricketData();
  const [selectedInnings, setSelectedInnings] = useState<1 | 2>(cd.currentInnings || 1);

  // Add/Edit Batter Form
  const [showBatterForm, setShowBatterForm] = useState(false);
  const [editingBatterId, setEditingBatterId] = useState<string | null>(null);
  const [batPlayerName, setBatPlayerName] = useState('');
  const [batRuns, setBatRuns] = useState(0);
  const [batBalls, setBatBalls] = useState(0);
  const [batFours, setBatFours] = useState(0);
  const [batSixes, setBatSixes] = useState(0);
  const [batDismissal, setBatDismissal] = useState<CricketDismissalType>('not_out');
  const [batBowlerName, setBatBowlerName] = useState('');
  const [batFielderName, setBatFielderName] = useState('');

  // Add/Edit Bowler Form
  const [showBowlerForm, setShowBowlerForm] = useState(false);
  const [editingBowlerId, setEditingBowlerId] = useState<string | null>(null);
  const [bowlPlayerName, setBowlPlayerName] = useState('');
  const [bowlOversStr, setBowlOversStr] = useState('1.0');
  const [bowlMaidens, setBowlMaidens] = useState(0);
  const [bowlRuns, setBowlRuns] = useState(0);
  const [bowlWickets, setBowlWickets] = useState(0);

  // Quick Guest Player
  const [guestName, setGuestName] = useState('');

  const currentInn: CricketInnings =
    selectedInnings === 1
      ? cd.innings1 || createEmptyInnings(1, match.team1Id, match.team2Id)
      : cd.innings2 || createEmptyInnings(2, match.team2Id, match.team1Id);

  const battingTeam = currentInn.battingTeamId === team1?.id ? team1 : team2;
  const bowlingTeam = currentInn.bowlingTeamId === team1?.id ? team1 : team2;

  const commitInningsUpdate = (updatedInnings: CricketInnings) => {
    const recalculated = recalculateInningsTotals(updatedInnings);
    const nextCd: CricketMatchData = {
      ...cd,
      innings1:
        selectedInnings === 1
          ? recalculated
          : cd.innings1 || createEmptyInnings(1, match.team1Id, match.team2Id),
      innings2:
        selectedInnings === 2
          ? recalculated
          : cd.innings2 || createEmptyInnings(2, match.team2Id, match.team1Id),
    };
    updateCricketMatchData(match.id, nextCd);
  };

  // Extras Editor
  const handleUpdateExtra = (key: keyof CricketInnings['extras'], value: number) => {
    const safeVal = Math.max(0, Number.isFinite(value) ? value : 0);
    commitInningsUpdate({
      ...currentInn,
      extras: {
        ...currentInn.extras,
        [key]: safeVal,
      },
    });
  };

  // Batter Actions
  const openBatterForm = (entry?: CricketBattingEntry) => {
    if (entry) {
      setEditingBatterId(entry.id);
      setBatPlayerName(entry.playerName);
      setBatRuns(entry.runs);
      setBatBalls(entry.balls);
      setBatFours(entry.fours);
      setBatSixes(entry.sixes);
      setBatDismissal(entry.dismissalType);
      setBatBowlerName(entry.bowlerName || '');
      setBatFielderName(entry.fielderName || '');
    } else {
      setEditingBatterId(null);
      setBatPlayerName('');
      setBatRuns(0);
      setBatBalls(0);
      setBatFours(0);
      setBatSixes(0);
      setBatDismissal('not_out');
      setBatBowlerName('');
      setBatFielderName('');
    }
    setShowBatterForm(true);
  };

  const handleSaveBatter = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = batPlayerName.trim();
    if (!trimmed) return;

    const matchedPlayer = battingTeam?.players.find((p) => p.name === trimmed);
    const isOut = batDismissal !== 'not_out';

    let nextCard: CricketBattingEntry[];
    if (editingBatterId) {
      nextCard = currentInn.battingCard.map((b) =>
        b.id === editingBatterId
          ? {
              ...b,
              playerId: matchedPlayer?.id || b.playerId,
              playerName: trimmed,
              runs: Math.max(0, batRuns),
              balls: Math.max(0, batBalls),
              fours: Math.max(0, batFours),
              sixes: Math.max(0, batSixes),
              isOut,
              dismissalType: batDismissal,
              bowlerName: isOut ? batBowlerName.trim() || undefined : undefined,
              fielderName: isOut ? batFielderName.trim() || undefined : undefined,
            }
          : b
      );
    } else {
      const newEntry: CricketBattingEntry = {
        id: `bat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        playerId: matchedPlayer?.id,
        playerName: trimmed,
        runs: Math.max(0, batRuns),
        balls: Math.max(0, batBalls),
        fours: Math.max(0, batFours),
        sixes: Math.max(0, batSixes),
        isOut,
        dismissalType: batDismissal,
        bowlerName: isOut ? batBowlerName.trim() || undefined : undefined,
        fielderName: isOut ? batFielderName.trim() || undefined : undefined,
        battingOrder: currentInn.battingCard.length + 1,
      };
      nextCard = [...currentInn.battingCard, newEntry];
    }

    commitInningsUpdate({ ...currentInn, battingCard: nextCard });
    setShowBatterForm(false);
  };

  const handleDeleteBatter = (id: string) => {
    commitInningsUpdate({
      ...currentInn,
      battingCard: currentInn.battingCard.filter((b) => b.id !== id),
    });
  };

  // Bowler Actions
  const openBowlerForm = (entry?: CricketBowlingEntry) => {
    if (entry) {
      setEditingBowlerId(entry.id);
      setBowlPlayerName(entry.playerName);
      setBowlOversStr(ballsToOversString(entry.ballsBowled));
      setBowlMaidens(entry.maidens);
      setBowlRuns(entry.runsConceded);
      setBowlWickets(entry.wickets);
    } else {
      setEditingBowlerId(null);
      setBowlPlayerName('');
      setBowlOversStr('1.0');
      setBowlMaidens(0);
      setBowlRuns(0);
      setBowlWickets(0);
    }
    setShowBowlerForm(true);
  };

  const handleSaveBowler = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = bowlPlayerName.trim();
    if (!trimmed) return;

    const matchedPlayer = bowlingTeam?.players.find((p) => p.name === trimmed);
    const balls = oversStringToBalls(bowlOversStr);

    let nextCard: CricketBowlingEntry[];
    if (editingBowlerId) {
      nextCard = currentInn.bowlingCard.map((bw) =>
        bw.id === editingBowlerId
          ? {
              ...bw,
              playerId: matchedPlayer?.id || bw.playerId,
              playerName: trimmed,
              ballsBowled: balls,
              maidens: Math.max(0, bowlMaidens),
              runsConceded: Math.max(0, bowlRuns),
              wickets: Math.max(0, bowlWickets),
            }
          : bw
      );
    } else {
      const newEntry: CricketBowlingEntry = {
        id: `bowl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        playerId: matchedPlayer?.id,
        playerName: trimmed,
        ballsBowled: balls,
        maidens: Math.max(0, bowlMaidens),
        runsConceded: Math.max(0, bowlRuns),
        wickets: Math.max(0, bowlWickets),
      };
      nextCard = [...currentInn.bowlingCard, newEntry];
    }

    commitInningsUpdate({ ...currentInn, bowlingCard: nextCard });
    setShowBowlerForm(false);
  };

  const handleDeleteBowler = (id: string) => {
    commitInningsUpdate({
      ...currentInn,
      bowlingCard: currentInn.bowlingCard.filter((bw) => bw.id !== id),
    });
  };

  const handleAddGuestPlayer = (teamId?: string) => {
    if (!teamId || !guestName.trim()) return;
    addQuickPlayer(teamId, guestName.trim(), 'অলরাউন্ডার');
    setGuestName('');
  };

  return (
    <div
      className={`rounded-2xl bg-[#051a14] border border-emerald-700/60 shadow-2xl overflow-hidden text-slate-100 ${
        isModal ? 'max-h-[85vh] flex flex-col' : ''
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#07241c] border-b border-emerald-800/50 flex items-center justify-between gap-2 shrink-0">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <span>📊 পূর্ণ ক্রিকেট স্কোরকার্ড এডিটর</span>
          </h4>
          <p className="text-[11px] text-emerald-300/90 mt-0.5">
            লাইভ ও সমাপ্ত ম্যাচের রান, বল, উইকেট ও ওভার যেকোনো সময় সংশোধন করুন (অটো-সিঙ্ক)
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-4 space-y-4 overflow-y-auto">
        {/* Innings Switcher */}
        <div className="grid grid-cols-2 gap-2">
          {([1, 2] as const).map((innNum) => {
            const inn = innNum === 1 ? cd.innings1 : cd.innings2;
            const batT = inn?.battingTeamId === team1?.id ? team1 : team2;
            const active = selectedInnings === innNum;
            return (
              <button
                key={innNum}
                type="button"
                onClick={() => setSelectedInnings(innNum)}
                className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition ${
                  active
                    ? 'bg-emerald-600/25 border-emerald-400 text-white shadow'
                    : 'bg-[#072019] border-emerald-900/60 text-slate-300 hover:bg-[#092920]'
                }`}
              >
                <div className="text-[10px] font-bold text-amber-400">
                  {innNum === 1 ? '১ম ইনিংস' : '২য় ইনিংস'}
                </div>
                <div className="text-xs font-bold truncate">
                  {batT?.name || `দল ${innNum}`} —{' '}
                  <span className="text-emerald-300 tabular-nums">
                    {num(inn?.totalRuns || 0)}/{num(inn?.wickets || 0)} (
                    {num(ballsToOversString(inn?.legalBalls || 0))})
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Batting Card Section */}
        <div className="rounded-xl bg-[#072019] border border-emerald-900/60 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h5 className="text-xs font-bold text-emerald-300">
                🏏 ব্যাটিং স্কোরকার্ড ({battingTeam?.name || 'ব্যাটিং দল'})
              </h5>
            </div>
            <button
              type="button"
              onClick={() => openBatterForm()}
              className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ব্যাটার যোগ</span>
            </button>
          </div>

          {currentInn.battingCard.length === 0 ? (
            <p className="text-xs text-slate-400 py-2 text-center">
              এই ইনিংসে এখনও কোনো ব্যাটার যুক্ত হয়নি।
            </p>
          ) : (
            <div className="space-y-1.5">
              {currentInn.battingCard.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#04140f] border border-emerald-900/40 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span className="truncate">{b.playerName}</span>
                      {!b.isOut && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 font-semibold">
                          নট আউট
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {getDismissalLabel(b.dismissalType, b.bowlerName, b.fielderName)}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="font-bold text-amber-300">
                      {num(b.runs)} ({num(b.balls)})
                    </div>
                    <div className="text-[10px] text-slate-400">
                      ৪:{num(b.fours)} · ৬:{num(b.sixes)} · SR:{num(calculateStrikeRate(b.runs, b.balls))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openBatterForm(b)}
                      className="min-h-[32px] min-w-[32px] rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBatter(b.id)}
                      className="min-h-[32px] min-w-[32px] rounded-md bg-red-950/60 hover:bg-red-900/70 text-red-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add/Edit Batter Inline Form */}
          {showBatterForm && (
            <form
              onSubmit={handleSaveBatter}
              className="p-3 rounded-xl bg-[#04140f] border border-emerald-500/50 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400">
                  {editingBatterId ? 'ব্যাটার তথ্য এডিট' : 'নতুন ব্যাটার যুক্ত করুন'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowBatterForm(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] text-slate-300 mb-1">ব্যাটারের নাম:</label>
                <input
                  type="text"
                  list={`bat-squad-${battingTeam?.id}`}
                  value={batPlayerName}
                  onChange={(e) => setBatPlayerName(e.target.value)}
                  placeholder="স্কোয়াড থেকে বেছে নিন বা নাম লিখুন"
                  required
                  className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                />
                <datalist id={`bat-squad-${battingTeam?.id}`}>
                  {(battingTeam?.players || []).map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">রান</label>
                  <input
                    type="number"
                    min={0}
                    value={batRuns}
                    onChange={(e) => setBatRuns(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">বল</label>
                  <input
                    type="number"
                    min={0}
                    value={batBalls}
                    onChange={(e) => setBatBalls(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">৪ (চার)</label>
                  <input
                    type="number"
                    min={0}
                    value={batFours}
                    onChange={(e) => setBatFours(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">৬ (ছক্কা)</label>
                  <input
                    type="number"
                    min={0}
                    value={batSixes}
                    onChange={(e) => setBatSixes(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">আউটের ধরন</label>
                  <select
                    value={batDismissal}
                    onChange={(e) => setBatDismissal(e.target.value as CricketDismissalType)}
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
                  >
                    {DISMISSAL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                {batDismissal !== 'not_out' && (
                  <>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">বোলার (যদি থাকে)</label>
                      <input
                        type="text"
                        value={batBowlerName}
                        onChange={(e) => setBatBowlerName(e.target.value)}
                        placeholder="বোলারের নাম"
                        className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">ফিল্ডার (ক্যাচ/রান-আউট)</label>
                      <input
                        type="text"
                        value={batFielderName}
                        onChange={(e) => setBatFielderName(e.target.value)}
                        placeholder="ফিল্ডারের নাম"
                        className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
                      />
                    </div>
                  </>
                )}
              </div>

              <button
                type="submit"
                className="w-full min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>ব্যাটার সেভ করুন ও স্কোর আপডেট করুন</span>
              </button>
            </form>
          )}
        </div>

        {/* Extras Section */}
        <div className="rounded-xl bg-[#072019] border border-emerald-900/60 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-bold text-amber-300">অতিরিক্ত রান (Extras)</h5>
            <span className="text-xs font-bold text-slate-300 tabular-nums">
              মোট:{' '}
              {num(
                currentInn.extras.wides +
                  currentInn.extras.noBalls +
                  currentInn.extras.byes +
                  currentInn.extras.legByes
              )}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                { key: 'wides', label: 'Wide' },
                { key: 'noBalls', label: 'No Ball' },
                { key: 'byes', label: 'Bye' },
                { key: 'legByes', label: 'Leg Bye' },
              ] as const
            ).map((ex) => (
              <div key={ex.key}>
                <label className="block text-[10px] text-slate-400 mb-0.5">{ex.label}</label>
                <input
                  type="number"
                  min={0}
                  value={currentInn.extras[ex.key]}
                  onChange={(e) => handleUpdateExtra(ex.key, parseInt(e.target.value, 10) || 0)}
                  className="w-full min-h-[38px] bg-[#04140f] border border-emerald-800/60 rounded-lg px-2 text-xs text-white tabular-nums"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Bowling Card Section */}
        <div className="rounded-xl bg-[#072019] border border-emerald-900/60 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h5 className="text-xs font-bold text-sky-300">
              ⚡ বোলিং স্কোরকার্ড ({bowlingTeam?.name || 'বোলিং দল'})
            </h5>
            <button
              type="button"
              onClick={() => openBowlerForm()}
              className="min-h-[36px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>বোলার যোগ</span>
            </button>
          </div>

          {currentInn.bowlingCard.length === 0 ? (
            <p className="text-xs text-slate-400 py-2 text-center">
              এই ইনিংসে এখনও কোনো বোলার যুক্ত হয়নি।
            </p>
          ) : (
            <div className="space-y-1.5">
              {currentInn.bowlingCard.map((bw) => (
                <div
                  key={bw.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#04140f] border border-emerald-900/40 text-xs"
                >
                  <div className="min-w-0 flex-1 font-bold text-white truncate">
                    {bw.playerName}
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="font-bold text-sky-300">
                      {num(bw.wickets)}/{num(bw.runsConceded)} ({num(ballsToOversString(bw.ballsBowled))} ওভার)
                    </div>
                    <div className="text-[10px] text-slate-400">
                      মেডেন:{num(bw.maidens)} · ইকোনমি:{num(calculateEconomy(bw.runsConceded, bw.ballsBowled))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openBowlerForm(bw)}
                      className="min-h-[32px] min-w-[32px] rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBowler(bw.id)}
                      className="min-h-[32px] min-w-[32px] rounded-md bg-red-950/60 hover:bg-red-900/70 text-red-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showBowlerForm && (
            <form
              onSubmit={handleSaveBowler}
              className="p-3 rounded-xl bg-[#04140f] border border-sky-500/50 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-300">
                  {editingBowlerId ? 'বোলার তথ্য এডিট' : 'নতুন বোলার যুক্ত করুন'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowBowlerForm(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] text-slate-300 mb-1">বোলারের নাম:</label>
                <input
                  type="text"
                  list={`bowl-squad-${bowlingTeam?.id}`}
                  value={bowlPlayerName}
                  onChange={(e) => setBowlPlayerName(e.target.value)}
                  placeholder="স্কোয়াড থেকে বেছে নিন বা নাম লিখুন"
                  required
                  className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                />
                <datalist id={`bowl-squad-${bowlingTeam?.id}`}>
                  {(bowlingTeam?.players || []).map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">ওভার (যেমন 2.3)</label>
                  <input
                    type="text"
                    value={bowlOversStr}
                    onChange={(e) => setBowlOversStr(e.target.value)}
                    placeholder="2.0"
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">মেডেন</label>
                  <input
                    type="number"
                    min={0}
                    value={bowlMaidens}
                    onChange={(e) => setBowlMaidens(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">রান</label>
                  <input
                    type="number"
                    min={0}
                    value={bowlRuns}
                    onChange={(e) => setBowlRuns(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">উইকেট</label>
                  <input
                    type="number"
                    min={0}
                    value={bowlWickets}
                    onChange={(e) => setBowlWickets(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[40px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>বোলার সেভ করুন</span>
              </button>
            </form>
          )}
        </div>

        {/* Quick In-Match Squad Player Add */}
        <div className="rounded-xl bg-[#072019] border border-emerald-900/60 p-3 flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300 shrink-0">
            <UserPlus className="w-4 h-4" />
            <span>তাৎক্ষণিক নতুন/গেস্ট প্লেয়ার যোগ:</span>
          </div>
          <div className="flex flex-1 gap-1.5">
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="খেলোয়াড়ের নাম লিখুন..."
              className="flex-1 min-h-[38px] bg-[#04140f] border border-emerald-800/60 rounded-lg px-2.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => handleAddGuestPlayer(battingTeam?.id)}
              className="min-h-[38px] px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold shrink-0"
            >
              + ব্যাটিং দল
            </button>
            <button
              type="button"
              onClick={() => handleAddGuestPlayer(bowlingTeam?.id)}
              className="min-h-[38px] px-2.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-bold shrink-0"
            >
              + বোলিং দল
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
