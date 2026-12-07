import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Clock,
  MapPin,
  X,
  UserCheck,
  GitBranch,
  BarChart3,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { Match } from '../../types/tournament';
import {
  formatBengaliDate,
  formatBengaliTime,
  getLocalTodayDateInput,
  getMatchStatusLabel,
  isMatchConcludedStatus,
  isMatchLiveStatus,
  toBengaliNumber,
} from '../../utils/bengali';
import {
  ballsToOversString,
  createDefaultCricketMatchData,
  getDefaultCricketRules,
} from '../../utils/cricket';
import { MatchCountdown } from '../MatchCountdown';
import { MatchGoalManager } from './MatchGoalManager';
import { MatchCardManager } from './MatchCardManager';
import { CricketScorecardEditor } from './CricketScorecardEditor';

interface AdminFixturesProps {
  onGoToLiveController: (matchId: string) => void;
}

export const AdminFixtures: React.FC<AdminFixturesProps> = ({ onGoToLiveController }) => {
  const {
    matches,
    teams,
    activeTournament,
    standingsByGroup,
    addMatch,
    updateMatch,
    deleteMatch,
    advanceKnockoutFixtures,
    useBengaliNumerals,
  } = useTournament();

  const isCricketTournament = activeTournament.sportType === 'cricket';

  const [showAddForm, setShowAddForm] = useState(false);
  const [showKnockoutGen, setShowKnockoutGen] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [goalModalMatchId, setGoalModalMatchId] = useState<string | null>(null);
  const [cricketModalMatchId, setCricketModalMatchId] = useState<string | null>(null);
  const [eventModalTab, setEventModalTab] = useState<'goals' | 'cards'>('goals');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'completed' | 'upcoming'>('all');
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));
  const goalModalMatch = goalModalMatchId
    ? matches.find((m) => m.id === goalModalMatchId) || null
    : null;
  const cricketModalMatch = cricketModalMatchId
    ? matches.find((m) => m.id === cricketModalMatchId) || null
    : null;

  const filteredMatches =
    statusFilter === 'all'
      ? matches
      : statusFilter === 'live'
      ? matches.filter((m) => isMatchLiveStatus(m.status))
      : statusFilter === 'completed'
      ? matches.filter((m) => isMatchConcludedStatus(m.status))
      : matches.filter((m) => m.status === 'upcoming' || m.status === 'postponed');

  // Form State
  const [team1Id, setTeam1Id] = useState<string>(teams[0]?.id || '');
  const [team2Id, setTeam2Id] = useState<string>(teams[1]?.id || '');
  const [round, setRound] = useState<string>('গ্রুপ পর্ব');
  const [group, setGroup] = useState<string>(activeTournament.groups[0] || 'গ্রুপ ক');
  const [date, setDate] = useState<string>(() => getLocalTodayDateInput());
  const [time, setTime] = useState<string>('15:30');
  const [venue, setVenue] = useState<string>(activeTournament.defaultVenue || 'আখরকান্দা হাই স্কুল মাঠ');
  const [referee, setReferee] = useState<string>('');

  // Knockout Round Generator State
  const [koRound, setKoRound] = useState<string>('সেমিফাইনাল');
  const [koTeam1, setKoTeam1] = useState<string>(teams[0]?.id || '');
  const [koTeam2, setKoTeam2] = useState<string>(teams[1]?.id || '');
  const [koDate, setKoDate] = useState<string>(() => getLocalTodayDateInput(1));
  const [koTime, setKoTime] = useState<string>('15:30');

  const resetForm = () => {
    setTeam1Id(teams[0]?.id || '');
    setTeam2Id(teams[1]?.id || '');
    setRound('গ্রুপ পর্ব');
    setGroup(activeTournament.groups[0] || 'গ্রুপ ক');
    setDate(getLocalTodayDateInput());
    setTime('15:30');
    setVenue(activeTournament.defaultVenue || 'আখরকান্দা হাই স্কুল মাঠ');
    setReferee('');
    setFormError('');
    setShowAddForm(false);
    setEditingMatchId(null);
  };

  const handleStartEdit = (m: Match) => {
    setEditingMatchId(m.id);
    setTeam1Id(m.team1Id);
    setTeam2Id(m.team2Id);
    setRound(m.round);
    setGroup(m.group || activeTournament.groups[0] || '');
    setDate(m.date);
    setTime(m.time);
    setVenue(m.venue || activeTournament.defaultVenue);
    setReferee(m.referee || '');
    setFormError('');
    setShowAddForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!team1Id || !team2Id) {
      setFormError('অনুগ্রহ করে দুটি ভিন্ন দল নির্বাচন করুন।');
      return;
    }
    if (team1Id === team2Id) {
      setFormError('দুটি একই দল নিয়ে ম্যাচ হতে পারে না!');
      return;
    }

    const isGroupStage = round === 'গ্রুপ পর্ব' || round === 'পয়েন্ট পর্ব' || round === 'লিগ পর্ব';

    if (editingMatchId) {
      updateMatch(editingMatchId, {
        team1Id,
        team2Id,
        round,
        group: isGroupStage ? group : undefined,
        date,
        time,
        venue: venue.trim() || activeTournament.defaultVenue,
        referee: referee.trim() || undefined,
      });
    } else {
      const baseRules =
        activeTournament.cricketRules || getDefaultCricketRules('short_pitch');
      addMatch({
        sportType: isCricketTournament ? 'cricket' : 'football',
        team1Id,
        team2Id,
        team1Score: 0,
        team2Score: 0,
        round,
        group: isGroupStage ? group : undefined,
        date,
        time,
        venue: venue.trim() || activeTournament.defaultVenue,
        referee: referee.trim() || undefined,
        status: 'upcoming',
        currentHalf: '1st_half',
        cricketData: isCricketTournament
          ? createDefaultCricketMatchData(team1Id, team2Id, baseRules)
          : undefined,
      });
    }
    resetForm();
  };

  const handleAutoGenerateSemiFinals = () => {
    const groupKeys = Object.keys(standingsByGroup);
    const pairs: Array<{ team1Id: string; team2Id: string; date?: string; time?: string }> = [];

    if (groupKeys.length >= 2) {
      const g1 = standingsByGroup[groupKeys[0]] || [];
      const g2 = standingsByGroup[groupKeys[1]] || [];
      if (g1[0] && g2[1]) {
        pairs.push({ team1Id: g1[0].teamId, team2Id: g2[1].teamId, date: koDate, time: koTime });
      }
      if (g2[0] && g1[1]) {
        pairs.push({ team1Id: g2[0].teamId, team2Id: g1[1].teamId, date: koDate, time: koTime });
      }
    } else if (groupKeys.length === 1) {
      const table = standingsByGroup[groupKeys[0]] || [];
      if (table.length >= 4) {
        pairs.push({ team1Id: table[0].teamId, team2Id: table[3].teamId, date: koDate, time: koTime });
        pairs.push({ team1Id: table[1].teamId, team2Id: table[2].teamId, date: koDate, time: koTime });
      }
    }

    if (pairs.length > 0) {
      advanceKnockoutFixtures('সেমিফাইনাল', pairs);
      setShowKnockoutGen(false);
    }
  };

  const handleCreateSingleKnockoutMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!koTeam1 || !koTeam2 || koTeam1 === koTeam2) return;
    advanceKnockoutFixtures(koRound, [
      { team1Id: koTeam1, team2Id: koTeam2, date: koDate, time: koTime },
    ]);
    setShowKnockoutGen(false);
  };

  const getTeam = (id: string) => teams.find((t) => t.id === id);

  return (
    <div className="space-y-4">
      {/* Header and Add Match Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#061e18] p-3.5 rounded-2xl border border-emerald-900/60">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <span>{isCricketTournament ? '🏏' : '⚽'}</span>
            <span>ফিক্সচার ও ম্যাচ শিডিউলার</span>
          </h3>
          <p className="text-xs text-slate-400">
            টুর্নামেন্ট: <strong className="text-amber-400">{activeTournament.name}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowKnockoutGen(!showKnockoutGen);
              setShowAddForm(false);
            }}
            className="min-h-[40px] px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>পরবর্তী রাউন্ড</span>
          </button>
          <button
            onClick={() => {
              resetForm();
              setShowKnockoutGen(false);
              setShowAddForm(!showAddForm);
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showAddForm ? 'বন্ধ করুন' : 'নতুন ম্যাচ'}</span>
          </button>
        </div>
      </div>

      {/* Next Round / Knockout Progression Tool */}
      {showKnockoutGen && (
        <div className="rounded-2xl bg-[#07241c] border border-amber-500/50 p-4 space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-2 border-b border-emerald-900/50">
            <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <GitBranch className="w-4 h-4" />
              <span>নকআউট ও পরবর্তী রাউন্ড সেটআপ (R16 / QF / SF / Final)</span>
            </h4>
            <button type="button" onClick={() => setShowKnockoutGen(false)}>
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#04140f] border border-emerald-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-white">
                পয়েন্ট টেবিল থেকে স্বয়ংক্রিয় সেমিফাইনাল তৈরি
              </div>
              <p className="text-[11px] text-slate-400">
                গ্রুপ চ্যাম্পিয়ন বনাম রানার্স-আপ (বা পয়েন্ট টেবিলের ১ বনাম ৪, ২ বনাম ৩) ম্যাচ তৈরি হবে।
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoGenerateSemiFinals}
              className="min-h-[38px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0"
            >
              ⚡ অটো সেমিফাইনাল তৈরি
            </button>
          </div>

          <form onSubmit={handleCreateSingleKnockoutMatch} className="space-y-2.5 pt-1">
            <div className="text-[11px] font-bold text-emerald-300">
              অথবা ম্যানুয়ালি নকআউট ম্যাচ যোগ করুন:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={koRound}
                onChange={(e) => setKoRound(e.target.value)}
                className="min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
              >
                <option value="রাউন্ড অফ ১৬">রাউন্ড অফ ১৬</option>
                <option value="কোয়ার্টার ফাইনাল">কোয়ার্টার ফাইনাল</option>
                <option value="সেমিফাইনাল">সেমিফাইনাল</option>
                <option value="ফাইনাল">ফাইনাল</option>
              </select>
              <select
                value={koTeam1}
                onChange={(e) => setKoTeam1(e.target.value)}
                className="min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
              >
                <option value="">দল ১...</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                value={koTeam2}
                onChange={(e) => setKoTeam2(e.target.value)}
                className="min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
              >
                <option value="">দল ২...</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="date"
                value={koDate}
                onChange={(e) => setKoDate(e.target.value)}
                className="min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
              />
              <input
                type="time"
                value={koTime}
                onChange={(e) => setKoTime(e.target.value)}
                className="min-h-[40px] bg-[#04140f] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
              />
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                ম্যাচ যোগ করুন
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-[#04140f] border border-emerald-900/50 rounded-xl px-3 py-2">
              <span className="text-slate-300">
                নির্ধারিত সময়: <strong className="text-amber-300">{formatBengaliDate(koDate)} · {formatBengaliTime(koTime)}</strong>
              </span>
              <MatchCountdown
                date={koDate}
                time={koTime}
                status="upcoming"
                useBengaliNumerals={useBengaliNumerals}
                variant="compact"
              />
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Match Form Drawer */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#07241c] border border-emerald-600/50 p-4 shadow-xl space-y-3 animate-in fade-in"
        >
          <div className="flex items-center justify-between pb-2 border-b border-emerald-800/40">
            <h4 className="text-xs font-bold text-amber-400">
              {editingMatchId ? 'ম্যাচ তথ্য সম্পাদনা করুন' : 'নতুন ম্যাচ যুক্ত করুন'}
            </h4>
            <button type="button" onClick={resetForm} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-300 font-semibold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                দল ১ (স্বাগতিক):
              </label>
              <select
                value={team1Id}
                onChange={(e) => setTeam1Id(e.target.value)}
                className="w-full min-h-[44px] bg-[#051813] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
                required
              >
                <option value="">দল নির্বাচন করুন</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.group})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                দল ২ (অতিথি):
              </label>
              <select
                value={team2Id}
                onChange={(e) => setTeam2Id(e.target.value)}
                className="w-full min-h-[44px] bg-[#051813] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
                required
              >
                <option value="">দল নির্বাচন করুন</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.group})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                টুর্নামেন্ট পর্ব (Round):
              </label>
              <select
                value={round}
                onChange={(e) => setRound(e.target.value)}
                className="w-full min-h-[44px] bg-[#051813] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
              >
                <option value="গ্রুপ পর্ব">গ্রুপ পর্ব</option>
                <option value="লিগ পর্ব">লিগ / পয়েন্ট পর্ব</option>
                <option value="রাউন্ড অফ ১৬">রাউন্ড অফ ১৬</option>
                <option value="কোয়ার্টার ফাইনাল">কোয়ার্টার ফাইনাল</option>
                <option value="সেমিফাইনাল">সেমিফাইনাল</option>
                <option value="ফাইনাল">ফাইনাল</option>
                <option value="প্রীতি ম্যাচ">প্রীতি ম্যাচ</option>
              </select>
            </div>

            {(round === 'গ্রুপ পর্ব' || round === 'পয়েন্ট পর্ব' || round === 'লিগ পর্ব') && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  গ্রুপ / টেবিল:
                </label>
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                  className="w-full min-h-[44px] bg-[#051813] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
                >
                  {activeTournament.groups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">তারিখ:</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] bg-[#051813] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">সময়:</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[44px] bg-[#051813] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
                required
              />
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#04140f] border border-emerald-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">
              সঠিক তারিখ ও সময়: <strong className="text-amber-300">{formatBengaliDate(date)} · {formatBengaliTime(time)}</strong>
            </span>
            <MatchCountdown
              date={date}
              time={time}
              status="upcoming"
              useBengaliNumerals={useBengaliNumerals}
              variant="compact"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                ম্যাচ ভেন্যু (মাঠের নাম):
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full min-h-[44px] bg-[#051813] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {isCricketTournament ? 'আম্পায়ার (অপশনাল):' : 'রেফারি (অপশনাল):'}
              </label>
              <input
                type="text"
                value={referee}
                onChange={(e) => setReferee(e.target.value)}
                className="w-full min-h-[44px] bg-[#051813] border border-emerald-800 rounded-xl px-2.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow"
            >
              {editingMatchId ? 'আপডেট করুন' : 'ম্যাচ সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}

      {/* Quick Status Filter Bar */}
      {matches.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: `সব ম্যাচ (${num(matches.length)})` },
              {
                id: 'live',
                label: `লাইভ (${num(matches.filter((m) => isMatchLiveStatus(m.status)).length)})`,
              },
              {
                id: 'completed',
                label: `সমাপ্ত (${num(matches.filter((m) => isMatchConcludedStatus(m.status)).length)})`,
              },
              {
                id: 'upcoming',
                label: `আসন্ন (${num(matches.filter((m) => m.status === 'upcoming' || m.status === 'postponed').length)})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition ${
                statusFilter === f.id
                  ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                  : 'bg-[#061e18] text-slate-300 border-emerald-900/60 hover:bg-[#092a21]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Match List */}
      <div className="space-y-2.5">
        {filteredMatches.length === 0 ? (
          <div className="rounded-2xl bg-[#061813] border border-emerald-900/50 p-6 text-center text-slate-400 text-xs">
            {matches.length === 0
              ? 'এই টুর্নামেন্টে এখনও কোনো ম্যাচ তৈরি করা হয়নি। উপরের বাটনে চাপ দিয়ে ম্যাচ যুক্ত করুন।'
              : 'এই ক্যাটাগরিতে কোনো ম্যাচ নেই।'}
          </div>
        ) : (
          filteredMatches.map((m) => {
            const t1 = getTeam(m.team1Id);
            const t2 = getTeam(m.team2Id);
            const isCr = (m.sportType || activeTournament.sportType) === 'cricket' || Boolean(m.cricketData);
            const loggedGoalsCount = m.events.filter((ev) => ev.type === 'goal').length;
            const loggedCardsCount = m.events.filter(
              (ev) => ev.type === 'yellow_card' || ev.type === 'red_card'
            ).length;

            const inn1 = m.cricketData?.innings1;
            const inn2 = m.cricketData?.innings2;
            const t1CrInn =
              inn1?.battingTeamId === m.team1Id ? inn1 : inn2?.battingTeamId === m.team1Id ? inn2 : undefined;
            const t2CrInn =
              inn1?.battingTeamId === m.team2Id ? inn1 : inn2?.battingTeamId === m.team2Id ? inn2 : undefined;

            return (
              <div
                key={m.id}
                className="p-3.5 rounded-2xl bg-[#061d17] border border-emerald-900/60 shadow flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span>{isCr ? '🏏' : '⚽'}</span>
                    <span className="font-bold text-amber-400">{m.round}</span>
                    {m.group && <span className="text-slate-400">· {m.group}</span>}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      isMatchLiveStatus(m.status)
                        ? 'bg-red-950 text-red-400 border border-red-500/40'
                        : isMatchConcludedStatus(m.status)
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-emerald-950 text-emerald-400'
                    }`}
                  >
                    {getMatchStatusLabel(m.status)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm py-1 font-semibold">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t1?.color }} />
                    <span className="text-white truncate">{t1?.name || 'দল ১'}</span>
                  </div>

                  <div className="flex flex-col items-center shrink-0 mx-2 tabular-nums">
                    {isCr && (t1CrInn || t2CrInn) ? (
                      <div className="px-3 py-1 bg-slate-900 font-display font-bold text-amber-400 rounded-md border border-slate-800 text-xs">
                        {t1CrInn ? `${num(t1CrInn.totalRuns)}/${num(t1CrInn.wickets)} (${num(ballsToOversString(t1CrInn.legalBalls))})` : '০/০'}
                        {'  vs  '}
                        {t2CrInn ? `${num(t2CrInn.totalRuns)}/${num(t2CrInn.wickets)} (${num(ballsToOversString(t2CrInn.legalBalls))})` : '০/০'}
                      </div>
                    ) : (
                      <div className="px-3 py-0.5 bg-slate-900 font-display font-bold text-amber-400 rounded-md border border-slate-800">
                        {num(m.team1Score)} - {num(m.team2Score)}
                      </div>
                    )}
                    {m.hasPenaltyShootout && (
                      <span className="text-[10px] text-amber-400 font-bold mt-0.5">
                        পেনাল্টি: {num(m.team1PenaltyScore ?? 0)}-{num(m.team2PenaltyScore ?? 0)}
                      </span>
                    )}
                    {isCr && m.cricketData?.resultSummary && (
                      <span className="text-[10px] text-emerald-300 mt-0.5 text-center">
                        {m.cricketData.resultSummary}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-1 justify-end min-w-0 text-right">
                    <span className="text-white truncate">{t2?.name || 'দল ২'}</span>
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t2?.color }} />
                  </div>
                </div>

                {/* Venue and Referee Row */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 px-0.5">
                  <span className="flex items-center gap-1 truncate text-slate-300">
                    <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="truncate">{m.venue}</span>
                  </span>
                  {m.referee && (
                    <span className="flex items-center gap-1 shrink-0 text-amber-400/90">
                      <UserCheck className="w-3 h-3" />
                      <span>{m.referee}</span>
                    </span>
                  )}
                </div>

                {(m.status === 'upcoming' || m.status === 'postponed') && (
                  <div className="pt-0.5">
                    <MatchCountdown
                      date={m.date}
                      time={m.time}
                      status={m.status}
                      useBengaliNumerals={useBengaliNumerals}
                      variant="compact"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-emerald-900/40 text-xs text-slate-400 gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[11px] truncate">
                    <Calendar className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>{formatBengaliDate(m.date)}</span>
                    <Clock className="w-3 h-3 text-emerald-500 shrink-0 ml-1" />
                    <span>{formatBengaliTime(m.time)}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                    {isCr ? (
                      <button
                        type="button"
                        onClick={() => setCricketModalMatchId(m.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[11px] transition shadow flex items-center gap-1"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>স্কোরকার্ড এডিট</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEventModalTab('goals');
                            setGoalModalMatchId(m.id);
                          }}
                          className="px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[11px] transition shadow flex items-center gap-1"
                        >
                          <span>⚽</span>
                          <span>গোল ({num(loggedGoalsCount)})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEventModalTab('cards');
                            setGoalModalMatchId(m.id);
                          }}
                          className="px-2 py-1 rounded-lg bg-amber-950/90 hover:bg-amber-900 text-amber-200 border border-amber-500/40 font-bold text-[11px] transition shadow flex items-center gap-1"
                        >
                          <span className="w-2 h-3 rounded-xs bg-yellow-400 inline-block" />
                          <span>কার্ড ({num(loggedCardsCount)})</span>
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => onGoToLiveController(m.id)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition shadow"
                    >
                      লাইভ কন্ট্রোল
                    </button>
                    <button
                      onClick={() => handleStartEdit(m)}
                      className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-300 hover:text-white bg-slate-800/80 rounded-lg"
                      title="সম্পাদনা"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === m.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            deleteMatch(m.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold"
                        >
                          মুছুন?
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-700 text-slate-200 text-[10px]"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(m.id)}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center text-red-400 hover:text-red-300 bg-red-950/60 rounded-lg"
                        title="মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Football Goal & Card Modal */}
      {goalModalMatch && (
        <div
          onClick={() => setGoalModalMatchId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-in fade-in"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg my-auto space-y-2">
            <div className="grid grid-cols-2 gap-1.5 bg-[#04140f] p-1 rounded-2xl border border-emerald-800/60 shadow-lg">
              <button
                type="button"
                onClick={() => setEventModalTab('goals')}
                className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  eventModalTab === 'goals'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <span>⚽</span>
                <span>গোল ম্যানেজমেন্ট</span>
              </button>
              <button
                type="button"
                onClick={() => setEventModalTab('cards')}
                className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  eventModalTab === 'cards'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-0.5">
                  <span className="w-2 h-3 rounded-xs bg-yellow-400 inline-block" />
                  <span className="w-2 h-3 rounded-xs bg-red-600 inline-block" />
                </span>
                <span>হলুদ ও লাল কার্ড</span>
              </button>
            </div>

            {eventModalTab === 'goals' ? (
              <MatchGoalManager
                match={goalModalMatch}
                team1={getTeam(goalModalMatch.team1Id)}
                team2={getTeam(goalModalMatch.team2Id)}
                isModal
                onClose={() => setGoalModalMatchId(null)}
              />
            ) : (
              <MatchCardManager
                match={goalModalMatch}
                team1={getTeam(goalModalMatch.team1Id)}
                team2={getTeam(goalModalMatch.team2Id)}
                isModal
                onClose={() => setGoalModalMatchId(null)}
              />
            )}
          </div>
        </div>
      )}

      {/* Cricket Full Scorecard Edit Modal */}
      {cricketModalMatch && (
        <div
          onClick={() => setCricketModalMatchId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-in fade-in"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl my-auto">
            <CricketScorecardEditor
              match={cricketModalMatch}
              team1={getTeam(cricketModalMatch.team1Id)}
              team2={getTeam(cricketModalMatch.team2Id)}
              isModal
              onClose={() => setCricketModalMatchId(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
