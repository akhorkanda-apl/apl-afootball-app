import React, { useState } from 'react';
import { Printer, X, Award, ImageDown } from 'lucide-react';
import { Match, Team } from '../types/tournament';
import {
  formatBengaliDate,
  formatBengaliTime,
  getMatchStatusLabel,
  toBengaliNumber,
} from '../utils/bengali';
import {
  ballsToOversString,
  calculateEconomy,
  calculateStrikeRate,
  getCricketPitchLabel,
  getDismissalLabel,
} from '../utils/cricket';
import { downloadMatchScorecardImage } from '../utils/scorecardImage';
import { AplLogo } from './AplLogo';

interface MatchReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: Match;
  team1?: Team;
  team2?: Team;
  tournamentName: string;
  orgName: string;
  useBengaliNumerals?: boolean;
}

export const MatchReportModal: React.FC<MatchReportModalProps> = ({
  isOpen,
  onClose,
  match,
  team1,
  team2,
  tournamentName,
  orgName,
  useBengaliNumerals = true,
}) => {
  const [exportingPng, setExportingPng] = useState(false);

  if (!isOpen) return null;

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));
  const isCricket = match.sportType === 'cricket' || Boolean(match.cricketData);
  const cricketData = match.cricketData;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = async () => {
    setExportingPng(true);
    try {
      await downloadMatchScorecardImage(
        match,
        team1,
        team2,
        tournamentName,
        orgName,
        useBengaliNumerals
      );
    } finally {
      setExportingPng(false);
    }
  };

  const getTeamName = (teamId?: string) => {
    if (!teamId) return 'দল';
    if (teamId === match.team1Id) return team1?.name || 'দল ১';
    if (teamId === match.team2Id) return team2?.name || 'দল ২';
    return 'দল';
  };

  const goals = [...match.events]
    .filter((e) => e.type === 'goal')
    .sort((a, b) => a.minute - b.minute);
  const cards = [...match.events]
    .filter((e) => e.type === 'yellow_card' || e.type === 'red_card')
    .sort((a, b) => a.minute - b.minute);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white animate-in fade-in">
      <div className="w-full max-w-2xl bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 sm:p-7 text-slate-100 shadow-2xl relative print:border-none print:shadow-none print:bg-white print:text-black my-auto">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              {isCricket ? 'অফিসিয়াল ক্রিকেট স্কোরকার্ড শিট' : 'অফিসিয়াল ম্যাচ রিপোর্ট শিট'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPng}
              disabled={exportingPng}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold transition flex items-center gap-1.5"
            >
              <ImageDown className="w-4 h-4" />
              <span>{exportingPng ? 'তৈরি হচ্ছে...' : 'PNG ডাউনলোড'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট / সেভ PDF</span>
            </button>
            <button
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-white rounded-xl"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Match Sheet */}
        <div className="pt-4 space-y-4 print:pt-0">
          {/* Header Lockup */}
          <div className="text-center pb-4 border-b border-emerald-900/60 print:border-slate-300">
            <div className="flex justify-center mb-2">
              <AplLogo size="lg" />
            </div>
            <h1 className="text-lg sm:text-xl font-black text-white print:text-slate-950 font-display uppercase tracking-wide">
              {orgName}
            </h1>
            <h2 className="text-sm font-bold text-amber-400 print:text-slate-800 mt-0.5">
              {tournamentName}
            </h2>
            <p className="text-xs text-slate-300 print:text-slate-600 font-medium mt-1">
              {match.round} {match.group ? `· ${match.group}` : ''}{' '}
              {isCricket && cricketData ? `· ${getCricketPitchLabel(cricketData.rules.pitchType)}` : ''}
            </p>
          </div>

          {/* Match Score Strip */}
          {isCricket && cricketData ? (
            <div className="p-4 rounded-2xl bg-[#061e18] border border-emerald-800/60 print:bg-slate-50 print:border-slate-300 space-y-3">
              {[
                { label: '১ম ইনিংস', inn: cricketData.innings1, fallbackScore: match.team1Score },
                { label: '২য় ইনিংস', inn: cricketData.innings2, fallbackScore: match.team2Score },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between gap-3 ${
                    idx === 1 ? 'pt-3 border-t border-emerald-900/50 print:border-slate-300' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-emerald-400 print:text-slate-600 block">
                      {item.label}
                    </span>
                    <span className="text-sm sm:text-base font-black text-white print:text-slate-950 truncate block">
                      {item.inn
                        ? getTeamName(item.inn.battingTeamId)
                        : idx === 0
                        ? team1?.name
                        : team2?.name}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-display font-black text-xl sm:text-2xl text-amber-400 print:text-slate-950">
                      {item.inn
                        ? `${num(item.inn.totalRuns)}/${num(item.inn.wickets)}`
                        : `${num(item.fallbackScore)}/০`}
                    </span>
                    {item.inn && (
                      <span className="block text-[11px] text-slate-300 print:text-slate-600">
                        ({num(ballsToOversString(item.inn.legalBalls))} ওভার · অতিরিক্ত:{' '}
                        {num(
                          item.inn.extras.wides +
                            item.inn.extras.noBalls +
                            item.inn.extras.byes +
                            item.inn.extras.legByes
                        )}
                        )
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {cricketData.superOver?.enabled && (
                <div className="pt-2 border-t border-amber-500/30 text-xs font-bold text-amber-300 print:text-slate-800 text-center">
                  সুপার ওভার: {team1?.name} ({num(cricketData.superOver.team1Runs)}/{num(cricketData.superOver.team1Wickets)}) বনাম{' '}
                  {team2?.name} ({num(cricketData.superOver.team2Runs)}/{num(cricketData.superOver.team2Wickets)})
                </div>
              )}

              {cricketData.resultSummary && (
                <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 print:bg-slate-200 print:border-slate-300 text-center text-xs font-bold text-amber-300 print:text-slate-900">
                  🏆 {cricketData.resultSummary}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#061e18] border border-emerald-800/60 print:bg-slate-50 print:border-slate-300">
              <div className="grid grid-cols-7 items-center text-center">
                <div className="col-span-3">
                  <span className="text-base sm:text-lg font-black text-white print:text-slate-950 block">
                    {team1?.name}
                  </span>
                  <span className="text-xs text-slate-400 print:text-slate-600 font-semibold">
                    {team1?.shortName}
                  </span>
                </div>

                <div className="col-span-1">
                  <div className="font-display font-black text-3xl text-amber-400 print:text-slate-950">
                    {num(match.team1Score)} - {num(match.team2Score)}
                  </div>
                  {match.hasPenaltyShootout && (
                    <span className="text-[11px] font-bold text-amber-300 print:text-slate-700 block mt-0.5">
                      পেনাল্টি: {num(match.team1PenaltyScore ?? 0)} - {num(match.team2PenaltyScore ?? 0)}
                    </span>
                  )}
                </div>

                <div className="col-span-3">
                  <span className="text-base sm:text-lg font-black text-white print:text-slate-950 block">
                    {team2?.name}
                  </span>
                  <span className="text-xs text-slate-400 print:text-slate-600 font-semibold">
                    {team2?.shortName}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Venue, Date & Referee/Umpire Strip */}
          <div className="grid grid-cols-2 gap-3 text-xs p-3 rounded-xl bg-slate-800/50 print:bg-white print:border print:border-slate-300 text-slate-300 print:text-slate-800">
            <div className="space-y-1">
              <div>
                <strong className="text-white print:text-black">তারিখ ও সময়:</strong>{' '}
                {formatBengaliDate(match.date)} · {formatBengaliTime(match.time)}
              </div>
              <div>
                <strong className="text-white print:text-black">ম্যাচ ভেন্যু:</strong> {match.venue}
              </div>
              {isCricket && cricketData?.tossWinnerTeamId && (
                <div>
                  <strong className="text-white print:text-black">টস:</strong>{' '}
                  {getTeamName(cricketData.tossWinnerTeamId)} (
                  {cricketData.tossDecision === 'bat' ? 'ব্যাটিং' : 'বোলিং'})
                </div>
              )}
            </div>
            <div className="space-y-1">
              <div>
                <strong className="text-white print:text-black">
                  {isCricket ? 'আম্পায়ার:' : 'ম্যাচ রেফারি:'}
                </strong>{' '}
                {match.referee || (isCricket ? 'নির্ধারিত আম্পায়ার' : 'নির্ধারিত রেফারি')}
              </div>
              <div>
                <strong className="text-white print:text-black">ম্যাচের অবস্থা:</strong>{' '}
                {getMatchStatusLabel(match.status)}
              </div>
              {isCricket && cricketData && (
                <div>
                  <strong className="text-white print:text-black">ইনিংস ওভার:</strong>{' '}
                  {num(cricketData.rules.oversPerInnings)} ওভার · {num(cricketData.rules.playersPerTeam)} জন
                </div>
              )}
            </div>
          </div>

          {/* Sport-specific details */}
          {isCricket && cricketData ? (
            <div className="space-y-4">
              {[
                { title: '১ম ইনিংস স্কোরকার্ড', inn: cricketData.innings1 },
                { title: '২য় ইনিংস স্কোরকার্ড', inn: cricketData.innings2 },
              ].map(
                ({ title, inn }, idx) =>
                  inn && (
                    <div key={idx} className="space-y-2 border-t border-slate-800 print:border-slate-300 pt-3">
                      <h4 className="text-xs font-bold text-amber-400 print:text-black flex items-center justify-between">
                        <span>
                          🏏 {title} — {getTeamName(inn.battingTeamId)}
                        </span>
                        <span>
                          {num(inn.totalRuns)}/{num(inn.wickets)} ({num(ballsToOversString(inn.legalBalls))} ওভার)
                        </span>
                      </h4>

                      {inn.battingCard.length > 0 && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-[11px] text-left">
                            <thead className="text-slate-400 print:text-slate-700 border-b border-slate-800 print:border-slate-300">
                              <tr>
                                <th className="py-1 pr-2">ব্যাটার</th>
                                <th className="py-1 text-right">রান</th>
                                <th className="py-1 text-right">বল</th>
                                <th className="py-1 text-right">৪/৬</th>
                                <th className="py-1 text-right">SR</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/50 print:divide-slate-200">
                              {inn.battingCard.map((b) => (
                                <tr key={b.playerId}>
                                  <td className="py-1 pr-2">
                                    <span className="font-bold text-white print:text-black block">
                                      {b.playerName}
                                      {!b.isOut ? '*' : ''}
                                    </span>
                                    <span className="text-[10px] text-slate-400 print:text-slate-600">
                                      {b.isOut ? getDismissalLabel(b.dismissalType) : 'অপরাজিত'}
                                      {b.bowlerName ? ` (${b.bowlerName})` : ''}
                                    </span>
                                  </td>
                                  <td className="py-1 text-right font-bold text-amber-300 print:text-black">
                                    {num(b.runs)}
                                  </td>
                                  <td className="py-1 text-right">{num(b.balls)}</td>
                                  <td className="py-1 text-right">
                                    {num(b.fours)}/{num(b.sixes)}
                                  </td>
                                  <td className="py-1 text-right">
                                    {num(calculateStrikeRate(b.runs, b.balls))}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {inn.bowlingCard.length > 0 && (
                        <div className="overflow-x-auto pt-1">
                          <table className="w-full text-[11px] text-left">
                            <thead className="text-slate-400 print:text-slate-700 border-b border-slate-800 print:border-slate-300">
                              <tr>
                                <th className="py-1 pr-2">বোলার</th>
                                <th className="py-1 text-right">ওভার</th>
                                <th className="py-1 text-right">রান</th>
                                <th className="py-1 text-right">উইকেট</th>
                                <th className="py-1 text-right">ইকো</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/50 print:divide-slate-200">
                              {inn.bowlingCard.map((bw) => (
                                <tr key={bw.playerId}>
                                  <td className="py-1 pr-2 font-bold text-white print:text-black">
                                    {bw.playerName}
                                  </td>
                                  <td className="py-1 text-right">
                                    {num(ballsToOversString(bw.ballsBowled))}
                                  </td>
                                  <td className="py-1 text-right">{num(bw.runsConceded)}</td>
                                  <td className="py-1 text-right font-bold text-sky-300 print:text-black">
                                    {num(bw.wickets)}
                                  </td>
                                  <td className="py-1 text-right">
                                    {num(calculateEconomy(bw.runsConceded, bw.ballsBowled))}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )
              )}
            </div>
          ) : (
            <>
              {/* Goal Scorers Table */}
              <div>
                <h4 className="text-xs font-bold text-amber-400 print:text-black mb-2 uppercase tracking-wide">
                  ⚽ গোল বিবরণী:
                </h4>
                {goals.length === 0 ? (
                  <p className="text-xs text-slate-400 print:text-slate-600 italic">কোনো গোল হয়নি।</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {goals.map((g) => {
                      const gTeam = g.teamId === match.team1Id ? team1?.name : team2?.name;
                      return (
                        <div
                          key={g.id}
                          className="p-2 rounded-lg bg-slate-800/60 print:bg-slate-100 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-amber-400 print:text-black">
                              {num(g.minute)}'
                            </span>
                            <span className="font-bold text-white print:text-black">{g.playerName}</span>
                            {g.detail && (
                              <span className="text-[10px] text-slate-400 print:text-slate-600">
                                ({g.detail})
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 print:text-slate-700">{gTeam}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Yellow & Red Cards Breakdown */}
              {cards.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-amber-400 print:text-black mb-2 uppercase tracking-wide">
                    🟨🟥 হলুদ ও লাল কার্ড বিবরণী:
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {cards.map((c) => {
                      const cTeam = c.teamId === match.team1Id ? team1?.name : team2?.name;
                      return (
                        <div
                          key={c.id}
                          className="p-2 rounded-lg bg-slate-800/60 print:bg-slate-100 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-display font-bold text-amber-400 print:text-black shrink-0">
                              {num(c.minute)}'
                            </span>
                            <span
                              className={`w-2.5 h-3.5 rounded-xs shrink-0 inline-block ${
                                c.type === 'red_card' ? 'bg-red-600' : 'bg-yellow-400'
                              }`}
                            />
                            <span className="font-bold text-white print:text-black truncate">
                              {c.playerName}
                            </span>
                            {c.detail && (
                              <span className="text-[10px] text-slate-400 print:text-slate-600 truncate">
                                ({c.detail})
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 print:text-slate-700 shrink-0 ml-2">
                            {cTeam}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Man of the Match */}
          {match.manOfTheMatchPlayerName && (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 print:bg-slate-100 print:border-slate-300 flex items-center gap-3">
              <Award className="w-5 h-5 text-amber-400 print:text-slate-800 shrink-0" />
              <div>
                <span className="text-[10px] text-amber-400 print:text-slate-700 font-bold uppercase tracking-wider block">
                  ম্যান অব দ্য ম্যাচ (ম্যাচ সেরা)
                </span>
                <span className="text-sm font-bold text-white print:text-black">
                  {match.manOfTheMatchPlayerName}
                </span>
              </div>
            </div>
          )}

          {/* Official Signatures Area */}
          <div className="pt-8 grid grid-cols-2 gap-6 text-center text-xs text-slate-300 print:text-black border-t border-slate-800 print:border-slate-400">
            <div>
              <div className="border-b border-slate-600 print:border-black w-36 mx-auto mb-1 h-8" />
              <span className="font-bold">
                {isCricket ? 'প্রধান আম্পায়ার স্বাক্ষর' : 'প্রধান রেফারি স্বাক্ষর'}
              </span>
              <p className="text-[10px] text-slate-400 print:text-slate-600">
                {isCricket ? 'Match Umpire' : 'Match Referee'}
              </p>
            </div>
            <div>
              <div className="border-b border-slate-600 print:border-black w-36 mx-auto mb-1 h-8" />
              <span className="font-bold">টুর্নামেন্ট পরিচালক স্বাক্ষর</span>
              <p className="text-[10px] text-slate-400 print:text-slate-600">Tournament Secretary</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

