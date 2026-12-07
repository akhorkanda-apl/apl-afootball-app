import React, { useState } from 'react';
import {
  Award,
  Calendar,
  ChevronRight,
  Download,
  FileText,
  Flame,
  MapPin,
  Radio,
  Share2,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { Match, Team } from '../types/tournament';
import {
  formatBengaliDate,
  formatBengaliTime,
  getMatchStatusLabel,
  isMatchLiveStatus,
  toBengaliNumber,
} from '../utils/bengali';
import {
  ballsToOversString,
  calculateEconomy,
  calculateRunRate,
  calculateStrikeRate,
  getCricketPitchLabel,
  getDefaultCricketRules,
  getDismissalLabel,
} from '../utils/cricket';
import { downloadMatchScorecardImage } from '../utils/scorecardImage';
import { LiveStreamPlayer } from './LiveStreamPlayer';
import { MatchCountdown } from './MatchCountdown';

interface CricketLiveViewProps {
  match: Match;
  team1?: Team | null;
  team2?: Team | null;
  onShareMatch: (match: Match) => void;
  onOpenReport: () => void;
  onOpenLineup: () => void;
  onOpenLiveController?: (matchId: string) => void;
}

export const CricketLiveView: React.FC<CricketLiveViewProps> = ({
  match,
  team1,
  team2,
  onShareMatch,
  onOpenReport,
  onOpenLineup,
  onOpenLiveController,
}) => {
  const { activeTournament, orgSettings, isAdmin, useBengaliNumerals } = useTournament();

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));
  const cd = match.cricketData;
  const rules = cd?.rules || activeTournament.cricketRules || getDefaultCricketRules('short_pitch');

  const [selectedInningsTab, setSelectedInningsTab] = useState<1 | 2>(cd?.currentInnings || 1);
  const [feedTab, setFeedTab] = useState<'scorecard' | 'balls'>('scorecard');
  const [isDownloadingImg, setIsDownloadingImg] = useState(false);

  const inn1 = cd?.innings1;
  const inn2 = cd?.innings2;
  const currentInn = (cd?.currentInnings === 2 ? inn2 : inn1) || inn1;
  const viewedInn = selectedInningsTab === 1 ? inn1 : inn2;

  const getTeamById = (id?: string) =>
    id === team1?.id ? team1 : id === team2?.id ? team2 : undefined;

  const handleDownloadPng = async () => {
    setIsDownloadingImg(true);
    try {
      await downloadMatchScorecardImage(
        match,
        team1 || undefined,
        team2 || undefined,
        activeTournament.name,
        orgSettings.orgName,
        useBengaliNumerals
      );
    } finally {
      setIsDownloadingImg(false);
    }
  };

  const renderInningsRow = (inn: typeof inn1, label: string, isCurrentlyBatting: boolean) => {
    if (!inn) return null;
    const batTeam = getTeamById(inn.battingTeamId);
    const hasStarted =
      inn.totalRuns > 0 || inn.legalBalls > 0 || inn.wickets > 0 || inn.battingCard.length > 0;

    return (
      <div
        className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition ${
          isCurrentlyBatting
            ? 'bg-emerald-950/50 border-emerald-500/60 shadow-inner'
            : 'bg-[#04140f]/80 border-emerald-900/40'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-black text-white text-xs shrink-0 border border-white/15 shadow"
            style={{ backgroundColor: batTeam?.color || '#10b981' }}
          >
            {batTeam?.shortName || 'CR'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-amber-400">{label}</span>
              {isCurrentlyBatting && isMatchLiveStatus(match.status) && (
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              )}
            </div>
            <h3 className="text-sm font-bold text-white truncate">{batTeam?.name || 'দল'}</h3>
          </div>
        </div>

        <div className="text-right shrink-0 tabular-nums">
          {hasStarted ? (
            <>
              <div className="text-2xl sm:text-3xl font-display font-black text-amber-300 leading-none">
                {num(inn.totalRuns)}/{num(inn.wickets)}
              </div>
              <div className="text-[11px] text-emerald-300 font-semibold mt-1">
                {num(ballsToOversString(inn.legalBalls))} / {num(rules.oversPerInnings)} ওভার · CRR{' '}
                {num(calculateRunRate(inn.totalRuns, inn.legalBalls))}
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-500 font-semibold">ব্যাটিং বাকি</span>
          )}
        </div>
      </div>
    );
  };

  // Striker / Non-Striker / Bowler on Crease
  const striker = currentInn?.battingCard.find((b) => b.id === currentInn.strikerId);
  const nonStriker = currentInn?.battingCard.find((b) => b.id === currentInn.nonStrikerId);
  const currentBowler = currentInn?.bowlingCard.find((bw) => bw.id === currentInn.currentBowlerId);

  const targetRuns = (inn1?.totalRuns || 0) + 1;
  const maxBalls = Math.max(1, rules.oversPerInnings) * 6;
  const remBalls = Math.max(0, maxBalls - (inn2?.legalBalls || 0));
  const remRuns = Math.max(0, targetRuns - (inn2?.totalRuns || 0));

  return (
    <div className="space-y-4">
      {/* Main Cricket Scoreboard Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#0a271f] via-[#061e18] to-[#041510] border border-emerald-800/50 shadow-xl stadium-card-glow">
        {/* Top Bar */}
        <div className="px-4 py-2.5 border-b border-emerald-900/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-300 min-w-0">
            <span>🏏</span>
            <span className="font-bold text-amber-400 truncate">{match.round}</span>
            <span className="text-slate-600">·</span>
            <span className="text-emerald-300 font-medium truncate">
              {getCricketPitchLabel(rules.pitchType)} ({num(rules.oversPerInnings)} ওভার)
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
            {isMatchLiveStatus(match.status) ? (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-950/80 border border-red-500/50 text-red-400 font-bold text-[11px]">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span>{getMatchStatusLabel(match.status)}</span>
              </div>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-slate-900 text-slate-300 font-semibold text-[11px]">
                {getMatchStatusLabel(match.status)}
              </span>
            )}

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isDownloadingImg}
              className="min-h-[34px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition"
              title="স্কোরকার্ড PNG ইমেজ ডাউনলোড ও শেয়ার"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PNG</span>
            </button>

            <button
              type="button"
              onClick={onOpenLineup}
              className="min-h-[34px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/60 text-xs font-semibold"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">স্কোয়াড</span>
            </button>

            <button
              type="button"
              onClick={onOpenReport}
              className="min-h-[34px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/60 text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">রিপোর্ট</span>
            </button>

            <button
              type="button"
              onClick={() => onShareMatch(match)}
              className="min-h-[34px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 border border-emerald-700/50 text-xs font-semibold"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>শেয়ার</span>
            </button>
          </div>
        </div>

        {/* Scoreboard Body */}
        <div className="p-4 space-y-3">
          {/* Upcoming / Postponed Countdown */}
          {(match.status === 'upcoming' || match.status === 'postponed') && (
            <MatchCountdown
              date={match.date}
              time={match.time}
              status={match.status}
              useBengaliNumerals={useBengaliNumerals}
              variant="card"
            />
          )}

          {/* Toss Pill */}
          {cd?.tossWinnerTeamId && (
            <div className="text-[11px] text-emerald-300/90 font-medium text-center">
              🪙 টস: <strong>{getTeamById(cd.tossWinnerTeamId)?.name}</strong> জিতে{' '}
              {cd.tossDecision === 'bat' ? 'ব্যাটিং' : 'বোলিং'} নিয়েছে
            </div>
          )}

          {/* Innings 1 & 2 Score Rows */}
          <div className="space-y-2">
            {inn1
              ? renderInningsRow(inn1, '১ম ইনিংস', cd?.currentInnings === 1)
              : renderInningsRow(
                  {
                    inningsNumber: 1,
                    battingTeamId: match.team1Id,
                    bowlingTeamId: match.team2Id,
                    totalRuns: 0,
                    wickets: 0,
                    legalBalls: 0,
                    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
                    battingCard: [],
                    bowlingCard: [],
                    ballHistory: [],
                    isCompleted: false,
                  },
                  'দল ১',
                  false
                )}
            {inn2
              ? renderInningsRow(inn2, '২য় ইনিংস', cd?.currentInnings === 2)
              : renderInningsRow(
                  {
                    inningsNumber: 2,
                    battingTeamId: match.team2Id,
                    bowlingTeamId: match.team1Id,
                    totalRuns: 0,
                    wickets: 0,
                    legalBalls: 0,
                    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
                    battingCard: [],
                    bowlingCard: [],
                    ballHistory: [],
                    isCompleted: false,
                  },
                  'দল ২',
                  false
                )}
          </div>

          {/* Result / Target Chase Banner */}
          {(cd?.resultSummary || (cd?.currentInnings === 2 && isMatchLiveStatus(match.status))) && (
            <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-center space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-amber-300">
                {cd?.resultSummary}
              </div>
              {cd?.currentInnings === 2 &&
                match.status === 'live' &&
                inn1 &&
                inn2 &&
                inn2.totalRuns < targetRuns && (
                  <div className="text-[11px] text-slate-300 tabular-nums">
                    টার্গেট: {num(targetRuns)} · প্রয়োজনীয় রান রেট (RRR):{' '}
                    <strong className="text-white">{num(calculateRunRate(remRuns, remBalls))}</strong>
                  </div>
                )}
            </div>
          )}

          {/* Super Over Badge */}
          {cd?.superOver?.enabled && (
            <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/40 text-xs text-center text-purple-200 font-bold">
              ⚡ সুপার ওভার: {team1?.shortName} {num(cd.superOver.team1Runs)}/
              {num(cd.superOver.team1Wickets)} vs {team2?.shortName} {num(cd.superOver.team2Runs)}/
              {num(cd.superOver.team2Wickets)}
            </div>
          )}

          {/* Live Crease (Batters + Bowler) */}
          {isMatchLiveStatus(match.status) && currentInn && (striker || nonStriker || currentBowler) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#04140f] border border-emerald-900/50 space-y-1">
                <div className="text-[10px] font-bold text-emerald-400">ক্রিজে ব্যাটার</div>
                {[
                  { b: striker, isStriker: true },
                  { b: nonStriker, isStriker: false },
                ].map(
                  ({ b, isStriker }) =>
                    b && (
                      <div key={b.id} className="flex items-center justify-between tabular-nums">
                        <span className="font-bold text-white truncate">
                          {b.playerName} {isStriker ? '*' : ''}
                        </span>
                        <span className="text-amber-300 font-bold">
                          {num(b.runs)} ({num(b.balls)})
                        </span>
                      </div>
                    )
                )}
              </div>

              {currentBowler && (
                <div className="p-2.5 rounded-xl bg-[#04140f] border border-emerald-900/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-sky-400">চলমান বোলিং</span>
                    {currentInn.freeHitActive && (
                      <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black">
                        FREE HIT
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between tabular-nums">
                    <span className="font-bold text-white truncate">{currentBowler.playerName}</span>
                    <span className="text-sky-300 font-bold">
                      {num(currentBowler.wickets)}/{num(currentBowler.runsConceded)} (
                      {num(ballsToOversString(currentBowler.ballsBowled))})
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Recent Balls Strip */}
          {currentInn && currentInn.ballHistory.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
              <span className="text-[11px] font-semibold text-slate-400 shrink-0">সাম্প্রতিক বল:</span>
              {currentInn.ballHistory.slice(-12).map((b) => (
                <span
                  key={b.id}
                  className={`min-w-[28px] h-7 px-2 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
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

          {/* Venue, Umpire & Date Footer */}
          <div className="pt-2.5 border-t border-emerald-900/40 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-slate-200 font-medium truncate">{match.venue}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {match.referee && (
                <span className="flex items-center gap-1 text-slate-300">
                  <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>{match.referee}</span>
                </span>
              )}
              <span>
                {formatBengaliDate(match.date)} · {formatBengaliTime(match.time)}
              </span>
            </div>
          </div>
        </div>

        {/* Admin Live Controller Shortcut */}
        {isAdmin && onOpenLiveController && (
          <div className="px-4 py-2 bg-emerald-950/80 border-t border-emerald-800/40 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              অ্যাডমিন: বল-বাই-বল লাইভ স্কোর ও স্কোরকার্ড পরিচালনা করুন
            </span>
            <button
              onClick={() => onOpenLiveController(match.id)}
              className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition flex items-center gap-1 shadow"
            >
              কন্ট্রোলার
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Live Match Streaming Video Player */}
      <LiveStreamPlayer
        isStreamingLive={Boolean(match.isStreamingLive)}
        liveStreamUrl={match.liveStreamUrl || ''}
        matchTitle={team1 && team2 ? `${team1.name} বনাম ${team2.name}` : activeTournament.name}
      />

      {/* Full Batting & Bowling Scorecard + Ball-by-Ball Tabs */}
      <div className="rounded-2xl bg-[#071d17] border border-emerald-900/50 p-4 space-y-3">
        <div className="flex bg-[#051711] p-1 rounded-xl border border-emerald-900/50">
          <button
            type="button"
            onClick={() => setFeedTab('scorecard')}
            className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold transition ${
              feedTab === 'scorecard' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            📊 ব্যাটিং ও বোলিং স্কোরকার্ড
          </button>
          <button
            type="button"
            onClick={() => setFeedTab('balls')}
            className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              feedTab === 'balls' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-amber-400" />
            <span>বল-বাই-বল ({num(currentInn?.ballHistory.length || 0)})</span>
          </button>
        </div>

        {feedTab === 'scorecard' ? (
          <div className="space-y-3">
            {/* Innings Tab Selector */}
            <div className="grid grid-cols-2 gap-2">
              {([1, 2] as const).map((n) => {
                const innObj = n === 1 ? inn1 : inn2;
                const bTeam = getTeamById(innObj?.battingTeamId);
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSelectedInningsTab(n)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition text-left ${
                      selectedInningsTab === n
                        ? 'bg-emerald-700/40 border-emerald-400 text-white'
                        : 'bg-[#04140f] border-emerald-900/50 text-slate-400'
                    }`}
                  >
                    <div className="truncate">
                      {n === 1 ? '১ম ইনিংস' : '২য় ইনিংস'} — {bTeam?.shortName || `দল ${n}`} (
                      {num(innObj?.totalRuns || 0)}/{num(innObj?.wickets || 0)})
                    </div>
                  </button>
                );
              })}
            </div>

            {!viewedInn ||
            (viewedInn.battingCard.length === 0 && viewedInn.bowlingCard.length === 0) ? (
              <div className="py-6 text-center text-xs text-slate-400">
                <Calendar className="w-6 h-6 text-emerald-600 mx-auto mb-1.5 opacity-60" />
                <span>এই ইনিংসের স্কোরকার্ড এখনও শুরু হয়নি।</span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Batting Table */}
                <div className="overflow-x-auto rounded-xl border border-emerald-900/50">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-[#04140f] text-slate-400 border-b border-emerald-900/50 text-[11px]">
                        <th className="py-2 px-3">ব্যাটার</th>
                        <th className="py-2 px-2 text-center">রান</th>
                        <th className="py-2 px-2 text-center">বল</th>
                        <th className="py-2 px-2 text-center">৪</th>
                        <th className="py-2 px-2 text-center">৬</th>
                        <th className="py-2 px-2 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-950/60">
                      {viewedInn.battingCard.map((b) => (
                        <tr key={b.id} className="hover:bg-emerald-950/30">
                          <td className="py-2 px-3">
                            <div className="font-bold text-white">
                              {b.playerName} {!b.isOut && <span className="text-emerald-400">*</span>}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {getDismissalLabel(b.dismissalType, b.bowlerName, b.fielderName)}
                            </div>
                          </td>
                          <td className="py-2 px-2 text-center font-bold text-amber-300 tabular-nums">
                            {num(b.runs)}
                          </td>
                          <td className="py-2 px-2 text-center text-slate-300 tabular-nums">
                            {num(b.balls)}
                          </td>
                          <td className="py-2 px-2 text-center text-slate-300 tabular-nums">
                            {num(b.fours)}
                          </td>
                          <td className="py-2 px-2 text-center text-slate-300 tabular-nums">
                            {num(b.sixes)}
                          </td>
                          <td className="py-2 px-2 text-right text-slate-300 tabular-nums">
                            {num(calculateStrikeRate(b.runs, b.balls))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="px-3 py-2 bg-[#04140f] border-t border-emerald-900/40 text-[11px] text-slate-300 flex items-center justify-between tabular-nums">
                    <span>
                      অতিরিক্ত: Wd {num(viewedInn.extras.wides)}, NB {num(viewedInn.extras.noBalls)}, B{' '}
                      {num(viewedInn.extras.byes)}, LB {num(viewedInn.extras.legByes)}
                    </span>
                    <strong className="text-amber-300">
                      মোট: {num(viewedInn.totalRuns)}/{num(viewedInn.wickets)} (
                      {num(ballsToOversString(viewedInn.legalBalls))} ওভার)
                    </strong>
                  </div>
                </div>

                {/* Bowling Table */}
                {viewedInn.bowlingCard.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-emerald-900/50">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="bg-[#04140f] text-slate-400 border-b border-emerald-900/50 text-[11px]">
                          <th className="py-2 px-3">বোলার</th>
                          <th className="py-2 px-2 text-center">ওভার</th>
                          <th className="py-2 px-2 text-center">মে</th>
                          <th className="py-2 px-2 text-center">রান</th>
                          <th className="py-2 px-2 text-center">উই</th>
                          <th className="py-2 px-2 text-right">ইকোনমি</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-950/60">
                        {viewedInn.bowlingCard.map((bw) => (
                          <tr key={bw.id} className="hover:bg-emerald-950/30">
                            <td className="py-2 px-3 font-bold text-white">{bw.playerName}</td>
                            <td className="py-2 px-2 text-center text-slate-300 tabular-nums">
                              {num(ballsToOversString(bw.ballsBowled))}
                            </td>
                            <td className="py-2 px-2 text-center text-slate-300 tabular-nums">
                              {num(bw.maidens)}
                            </td>
                            <td className="py-2 px-2 text-center text-slate-300 tabular-nums">
                              {num(bw.runsConceded)}
                            </td>
                            <td className="py-2 px-2 text-center font-bold text-sky-300 tabular-nums">
                              {num(bw.wickets)}
                            </td>
                            <td className="py-2 px-2 text-right text-slate-300 tabular-nums">
                              {num(calculateEconomy(bw.runsConceded, bw.ballsBowled))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {!currentInn || currentInn.ballHistory.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                এখনও কোনো বলের বিবরণী রেকর্ড করা হয়নি।
              </p>
            ) : (
              [...currentInn.ballHistory].reverse().map((b) => {
                const batter = currentInn.battingCard.find((bt) => bt.id === b.batterId);
                const bowler = currentInn.bowlingCard.find((bw) => bw.id === b.bowlerId);
                return (
                  <div
                    key={b.id}
                    className="p-2.5 rounded-xl bg-[#04140f] border border-emerald-900/50 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2 py-1 rounded-lg bg-slate-900 text-amber-300 font-bold text-[11px] tabular-nums shrink-0">
                        {num(b.overNumber)}.{num(b.ballInOver)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-white font-semibold truncate">
                          {bowler?.playerName || 'বোলার'} ➔ {batter?.playerName || 'ব্যাটার'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {b.isWicket
                            ? `উইকেট! (${getDismissalLabel(b.dismissalType || 'bowled')})`
                            : b.runsOffBat === 6
                            ? 'বিশাল ছক্কা! ৬ রান'
                            : b.runsOffBat === 4
                            ? 'দারুণ চার! ৪ রান'
                            : `${num(b.totalRunsAdded)} রান`}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg font-bold text-xs shrink-0 ${
                        b.isWicket
                          ? 'bg-red-600 text-white'
                          : b.runsOffBat >= 4
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-emerald-950 text-emerald-300'
                      }`}
                    >
                      {b.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Man of the Match Card */}
      {match.manOfTheMatchPlayerName && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-950/60 via-amber-900/30 to-[#071d17] border border-amber-500/40 p-4 shadow-lg gold-badge-glow">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 shadow-md shrink-0">
              <Award className="w-7 h-7 stroke-[2.2]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>ম্যান অব দ্য ম্যাচ (ম্যাচ সেরা)</span>
              </div>
              <h4 className="text-base font-extrabold text-white truncate leading-tight mt-0.5">
                {match.manOfTheMatchPlayerName}
              </h4>
              <p className="text-xs text-slate-300 truncate">
                {getTeamById(match.manOfTheMatchTeamId)?.name || ''}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
