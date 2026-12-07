import {
  CricketBallEvent,
  CricketBattingEntry,
  CricketBowlingEntry,
  CricketDismissalType,
  CricketExtraType,
  CricketInnings,
  CricketMatchData,
  CricketMatchRules,
  CricketPitchType,
  Match,
  Team,
} from '../types/tournament';
import { formatBengaliDate, formatBengaliTime, toBengaliNumber } from './bengali';

export function getDefaultCricketRules(pitchType: CricketPitchType): CricketMatchRules {
  if (pitchType === 'short_pitch') {
    return {
      pitchType: 'short_pitch',
      oversPerInnings: 8,
      playersPerTeam: 8,
      maxOversPerBowler: 2,
      extrasOnWideAndNoBall: false,
      freeHitEnabled: false,
      lbwEnabled: false,
      lastManBatting: true,
    };
  }
  return {
    pitchType: 'full_pitch',
    oversPerInnings: 16,
    playersPerTeam: 11,
    maxOversPerBowler: 4,
    extrasOnWideAndNoBall: true,
    freeHitEnabled: true,
    lbwEnabled: true,
    lastManBatting: false,
  };
}

export function getCricketPitchLabel(pitchType?: CricketPitchType): string {
  return pitchType === 'short_pitch' ? 'শর্টপিচ ক্রিকেট' : 'ফুল পিচ ক্রিকেট';
}

export function ballsToOversString(legalBalls: number): string {
  const safeBalls = Math.max(0, Math.floor(legalBalls));
  const overs = Math.floor(safeBalls / 6);
  const rem = safeBalls % 6;
  return `${overs}.${rem}`;
}

export function oversStringToBalls(oversInput: string | number): number {
  const str = String(oversInput).trim();
  if (!str) return 0;
  if (!str.includes('.')) {
    const whole = parseInt(str, 10);
    return Number.isFinite(whole) && whole >= 0 ? whole * 6 : 0;
  }
  const [oPart, bPart] = str.split('.');
  const overs = parseInt(oPart, 10) || 0;
  const remBalls = Math.min(5, Math.max(0, parseInt(bPart.slice(0, 1), 10) || 0));
  return Math.max(0, overs * 6 + remBalls);
}

export function calculateRunRate(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((runs / legalBalls) * 6).toFixed(2);
}

export function calculateStrikeRate(runs: number, balls: number): string {
  if (balls <= 0) return '0.0';
  return ((runs / balls) * 100).toFixed(1);
}

export function calculateEconomy(runsConceded: number, ballsBowled: number): string {
  if (ballsBowled <= 0) return '0.00';
  return ((runsConceded / ballsBowled) * 6).toFixed(2);
}

export function getDismissalLabel(
  dismissalType: CricketDismissalType,
  bowlerName?: string,
  fielderName?: string
): string {
  switch (dismissalType) {
    case 'not_out':
      return 'নট আউট';
    case 'bowled':
      return bowlerName ? `বোল্ড (b ${bowlerName})` : 'বোল্ড';
    case 'caught':
      if (fielderName && bowlerName) return `ক্যাচ (${fielderName}) b ${bowlerName}`;
      if (bowlerName) return `ক্যাচ (b ${bowlerName})`;
      return 'ক্যাচ আউট';
    case 'run_out':
      return fielderName ? `রান আউট (${fielderName})` : 'রান আউট';
    case 'stumped':
      if (fielderName && bowlerName) return `স্টাম্পড (${fielderName}) b ${bowlerName}`;
      if (bowlerName) return `স্টাম্পড (b ${bowlerName})`;
      return 'স্টাম্পড';
    case 'lbw':
      return bowlerName ? `এলবিডব্লিউ (b ${bowlerName})` : 'এলবিডব্লিউ';
    case 'hit_wicket':
      return bowlerName ? `হিট উইকেট (b ${bowlerName})` : 'হিট উইকেট';
    case 'retired':
      return 'রিটায়ার্ড হার্ট';
    default:
      return '';
  }
}

export function getMaxWicketsForRules(rules: CricketMatchRules): number {
  const players = Math.max(2, rules.playersPerTeam || 8);
  return rules.lastManBatting ? players : Math.max(1, players - 1);
}

export function createEmptyInnings(
  inningsNumber: 1 | 2,
  battingTeamId: string,
  bowlingTeamId: string
): CricketInnings {
  return {
    inningsNumber,
    battingTeamId,
    bowlingTeamId,
    totalRuns: 0,
    wickets: 0,
    legalBalls: 0,
    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
    battingCard: [],
    bowlingCard: [],
    freeHitActive: false,
    ballHistory: [],
    isCompleted: false,
  };
}

export function createDefaultCricketMatchData(
  team1Id: string,
  team2Id: string,
  rules: CricketMatchRules
): CricketMatchData {
  return {
    rules: { ...rules },
    currentInnings: 1,
    innings1: createEmptyInnings(1, team1Id, team2Id),
    innings2: createEmptyInnings(2, team2Id, team1Id),
  };
}

export interface RecordBallPayload {
  runsOffBat: number;
  extraType: CricketExtraType;
  extraRuns?: number; // extra runs beyond standard penalty (or total extra for bye/leg_bye)
  isWicket: boolean;
  dismissalType?: CricketDismissalType;
  dismissedBatterId?: string;
  fielderName?: string;
}

export function applyBallToInnings(
  innings: CricketInnings,
  rules: CricketMatchRules,
  payload: RecordBallPayload
): CricketInnings {
  const striker = innings.battingCard.find((b) => b.id === innings.strikerId);
  const bowler = innings.bowlingCard.find((bw) => bw.id === innings.currentBowlerId);
  if (!striker || !bowler) return innings;

  const isLegal = payload.extraType !== 'wide' && payload.extraType !== 'no_ball';
  const wasFreeHit = Boolean(innings.freeHitActive);

  let penaltyRuns = 0;
  let widesDelta = 0;
  let noBallsDelta = 0;
  let byesDelta = 0;
  let legByesDelta = 0;
  let runsOffBat = payload.runsOffBat;

  if (payload.extraType === 'wide') {
    runsOffBat = 0; // Cannot score off bat on a wide
    const baseWide = rules.extrasOnWideAndNoBall ? 1 : 0;
    const totalWide = baseWide + (payload.extraRuns || 0);
    penaltyRuns = totalWide;
    widesDelta = totalWide;
  } else if (payload.extraType === 'no_ball') {
    const baseNoBall = rules.extrasOnWideAndNoBall ? 1 : 0;
    penaltyRuns = baseNoBall + (payload.extraRuns || 0);
    noBallsDelta = penaltyRuns;
  } else if (payload.extraType === 'bye') {
    runsOffBat = 0;
    byesDelta = Math.max(1, payload.extraRuns || payload.runsOffBat || 1);
    penaltyRuns = byesDelta;
  } else if (payload.extraType === 'leg_bye') {
    runsOffBat = 0;
    legByesDelta = Math.max(1, payload.extraRuns || payload.runsOffBat || 1);
    penaltyRuns = legByesDelta;
  }

  const totalRunsAdded = runsOffBat + penaltyRuns;
  const nextLegalBalls = isLegal ? innings.legalBalls + 1 : innings.legalBalls;
  const overNum = Math.floor(innings.legalBalls / 6);
  const ballInOver = isLegal ? (innings.legalBalls % 6) + 1 : (innings.legalBalls % 6);

  // Determine Free Hit trigger for next ball
  const triggersFreeHitNext = Boolean(
    rules.freeHitEnabled && payload.extraType === 'no_ball'
  );

  // Format short pill label
  let label = String(runsOffBat);
  if (payload.isWicket) {
    label = totalRunsAdded > 0 ? `W+${totalRunsAdded}` : 'W';
  } else if (payload.extraType === 'wide') {
    label = penaltyRuns > 1 ? `Wd+${penaltyRuns - 1}` : penaltyRuns === 0 ? 'Wd(0)' : 'Wd';
  } else if (payload.extraType === 'no_ball') {
    label = runsOffBat > 0 ? `Nb+${runsOffBat}` : penaltyRuns === 0 ? 'Nb(0)' : 'Nb';
  } else if (payload.extraType === 'bye') {
    label = `${byesDelta}B`;
  } else if (payload.extraType === 'leg_bye') {
    label = `${legByesDelta}Lb`;
  }

  const dismissedId = payload.isWicket
    ? payload.dismissedBatterId || striker.id
    : undefined;

  const ballEvent: CricketBallEvent = {
    id: `ball-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    inningsNumber: innings.inningsNumber,
    overNumber: overNum,
    ballInOver,
    batterId: striker.id,
    nonStrikerId: innings.nonStrikerId,
    bowlerId: bowler.id,
    runsOffBat,
    extraType: payload.extraType,
    extraRuns: penaltyRuns,
    isLegalDelivery: isLegal,
    isWicket: payload.isWicket,
    dismissalType: payload.dismissalType,
    dismissedBatterId: dismissedId,
    fielderName: payload.fielderName,
    wasFreeHit,
    triggersFreeHitNext,
    totalRunsAdded,
    label,
  };

  // Update Batting Card
  const updatedBattingCard: CricketBattingEntry[] = innings.battingCard.map((b) => {
    let next = { ...b };
    if (b.id === striker.id) {
      // Wide does not count as ball faced by batter; No-Ball & legal balls count as ball faced
      if (payload.extraType !== 'wide') {
        next.balls += 1;
      }
      next.runs += runsOffBat;
      if (runsOffBat === 4) next.fours += 1;
      if (runsOffBat === 6) next.sixes += 1;
    }
    if (payload.isWicket && b.id === dismissedId) {
      next.isOut = true;
      next.dismissalType = payload.dismissalType || 'bowled';
      next.bowlerName =
        payload.dismissalType === 'run_out' || payload.dismissalType === 'retired'
          ? undefined
          : bowler.playerName;
      next.fielderName = payload.fielderName?.trim() || undefined;
    }
    return next;
  });

  // Update Bowling Card (Byes & Leg Byes are NOT charged to bowler runsConceded; Run Out doesn't credit bowler wicket)
  const bowlerCreditedWicket =
    payload.isWicket &&
    payload.dismissalType !== 'run_out' &&
    payload.dismissalType !== 'retired';

  const runsChargedToBowler =
    payload.extraType === 'bye' || payload.extraType === 'leg_bye'
      ? 0
      : totalRunsAdded;

  const updatedBowlingCard: CricketBowlingEntry[] = innings.bowlingCard.map((bw) => {
    if (bw.id !== bowler.id) return bw;
    return {
      ...bw,
      ballsBowled: isLegal ? bw.ballsBowled + 1 : bw.ballsBowled,
      runsConceded: bw.runsConceded + runsChargedToBowler,
      wickets: bowlerCreditedWicket ? bw.wickets + 1 : bw.wickets,
    };
  });

  // Strike rotation logic (runs off bat + running extras)
  const physicalRunsRan =
    payload.extraType === 'wide'
      ? Math.max(0, penaltyRuns - (rules.extrasOnWideAndNoBall ? 1 : 0))
      : payload.extraType === 'no_ball'
      ? runsOffBat
      : totalRunsAdded;

  let nextStrikerId: string | undefined = innings.strikerId;
  let nextNonStrikerId: string | undefined = innings.nonStrikerId;

  if (physicalRunsRan % 2 === 1 && nextNonStrikerId) {
    const tmp = nextStrikerId;
    nextStrikerId = nextNonStrikerId;
    nextNonStrikerId = tmp;
  }

  // If striker/non-striker was dismissed, clear that crease slot so admin selects next batter (unless Last Man Standing)
  if (payload.isWicket && dismissedId) {
    if (nextStrikerId === dismissedId) nextStrikerId = undefined;
    if (nextNonStrikerId === dismissedId) nextNonStrikerId = undefined;
  }

  // Rotate strike on completion of legal over (6th ball)
  const isOverComplete = isLegal && nextLegalBalls % 6 === 0;
  if (isOverComplete) {
    const tmp = nextStrikerId;
    nextStrikerId = nextNonStrikerId;
    nextNonStrikerId = tmp;
  }

  const nextWickets = payload.isWicket ? innings.wickets + 1 : innings.wickets;
  const maxWickets = getMaxWicketsForRules(rules);
  const maxBalls = Math.max(1, rules.oversPerInnings) * 6;
  const inningsDone = nextWickets >= maxWickets || nextLegalBalls >= maxBalls;

  return {
    ...innings,
    totalRuns: innings.totalRuns + totalRunsAdded,
    wickets: nextWickets,
    legalBalls: nextLegalBalls,
    extras: {
      wides: innings.extras.wides + widesDelta,
      noBalls: innings.extras.noBalls + noBallsDelta,
      byes: innings.extras.byes + byesDelta,
      legByes: innings.extras.legByes + legByesDelta,
    },
    battingCard: updatedBattingCard,
    bowlingCard: updatedBowlingCard,
    strikerId: nextStrikerId,
    nonStrikerId: nextNonStrikerId,
    currentBowlerId: isOverComplete ? undefined : innings.currentBowlerId,
    freeHitActive: triggersFreeHitNext,
    ballHistory: [...innings.ballHistory, ballEvent],
    isCompleted: inningsDone || innings.isCompleted,
  };
}

export function undoLastBallInInnings(
  innings: CricketInnings,
  rules: CricketMatchRules
): CricketInnings {
  if (!innings.ballHistory || innings.ballHistory.length === 0) return innings;

  const last = innings.ballHistory[innings.ballHistory.length - 1];
  const remainingHistory = innings.ballHistory.slice(0, -1);

  let widesDelta = 0;
  let noBallsDelta = 0;
  let byesDelta = 0;
  let legByesDelta = 0;

  if (last.extraType === 'wide') widesDelta = last.extraRuns;
  else if (last.extraType === 'no_ball') noBallsDelta = last.extraRuns;
  else if (last.extraType === 'bye') byesDelta = last.extraRuns;
  else if (last.extraType === 'leg_bye') legByesDelta = last.extraRuns;

  const updatedBattingCard = innings.battingCard.map((b) => {
    let next = { ...b };
    if (b.id === last.batterId) {
      if (last.extraType !== 'wide') {
        next.balls = Math.max(0, next.balls - 1);
      }
      next.runs = Math.max(0, next.runs - last.runsOffBat);
      if (last.runsOffBat === 4) next.fours = Math.max(0, next.fours - 1);
      if (last.runsOffBat === 6) next.sixes = Math.max(0, next.sixes - 1);
    }
    if (last.isWicket && b.id === last.dismissedBatterId) {
      next.isOut = false;
      next.dismissalType = 'not_out';
      next.bowlerName = undefined;
      next.fielderName = undefined;
    }
    return next;
  });

  const bowlerCreditedWicket =
    last.isWicket &&
    last.dismissalType !== 'run_out' &&
    last.dismissalType !== 'retired';

  const runsChargedToBowler =
    last.extraType === 'bye' || last.extraType === 'leg_bye'
      ? 0
      : last.totalRunsAdded;

  const updatedBowlingCard = innings.bowlingCard.map((bw) => {
    if (bw.id !== last.bowlerId) return bw;
    return {
      ...bw,
      ballsBowled: last.isLegalDelivery ? Math.max(0, bw.ballsBowled - 1) : bw.ballsBowled,
      runsConceded: Math.max(0, bw.runsConceded - runsChargedToBowler),
      wickets: bowlerCreditedWicket ? Math.max(0, bw.wickets - 1) : bw.wickets,
    };
  });

  const nextLegalBalls = last.isLegalDelivery
    ? Math.max(0, innings.legalBalls - 1)
    : innings.legalBalls;
  const nextWickets = last.isWicket ? Math.max(0, innings.wickets - 1) : innings.wickets;

  const prevBall = remainingHistory[remainingHistory.length - 1];
  const prevFreeHit = Boolean(rules.freeHitEnabled && prevBall?.triggersFreeHitNext);

  return {
    ...innings,
    totalRuns: Math.max(0, innings.totalRuns - last.totalRunsAdded),
    wickets: nextWickets,
    legalBalls: nextLegalBalls,
    extras: {
      wides: Math.max(0, innings.extras.wides - widesDelta),
      noBalls: Math.max(0, innings.extras.noBalls - noBallsDelta),
      byes: Math.max(0, innings.extras.byes - byesDelta),
      legByes: Math.max(0, innings.extras.legByes - legByesDelta),
    },
    battingCard: updatedBattingCard,
    bowlingCard: updatedBowlingCard,
    strikerId: last.batterId,
    nonStrikerId: last.nonStrikerId,
    currentBowlerId: last.bowlerId,
    freeHitActive: last.wasFreeHit ?? prevFreeHit,
    ballHistory: remainingHistory,
    isCompleted: false,
  };
}

/**
 * Recompute totalRuns, wickets, and legalBalls accurately after any Post-Match or Live Scorecard edit
 */
export function recalculateInningsTotals(innings: CricketInnings): CricketInnings {
  const battingRuns = innings.battingCard.reduce((sum, b) => sum + Math.max(0, b.runs), 0);
  const totalExtras =
    Math.max(0, innings.extras.wides) +
    Math.max(0, innings.extras.noBalls) +
    Math.max(0, innings.extras.byes) +
    Math.max(0, innings.extras.legByes);

  const wicketsCount = innings.battingCard.filter((b) => b.isOut).length;
  const bowlingBallsSum = innings.bowlingCard.reduce(
    (sum, bw) => sum + Math.max(0, bw.ballsBowled),
    0
  );

  return {
    ...innings,
    totalRuns: battingRuns + totalExtras,
    wickets: wicketsCount,
    legalBalls: bowlingBallsSum > 0 ? bowlingBallsSum : innings.legalBalls,
  };
}

/**
 * Derive match result summary, winnerTeamId, and synced team1Score / team2Score
 */
export function deriveCricketMatchOutcome(
  match: Match,
  teams: Team[],
  useBengali = true
): {
  winnerTeamId?: string;
  resultSummary: string;
  team1Score: number;
  team2Score: number;
} {
  const num = (v: number | string) => (useBengali ? toBengaliNumber(v) : String(v));
  const cd = match.cricketData;
  if (!cd) {
    return {
      resultSummary: '',
      team1Score: match.team1Score,
      team2Score: match.team2Score,
    };
  }

  const getTeamName = (id?: string) =>
    teams.find((t) => t.id === id)?.name || (id === match.team1Id ? 'দল ১' : 'দল ২');

  const inn1 = cd.innings1;
  const inn2 = cd.innings2;

  const getRunsForTeam = (teamId: string): number => {
    if (inn1?.battingTeamId === teamId) return inn1.totalRuns;
    if (inn2?.battingTeamId === teamId) return inn2.totalRuns;
    return 0;
  };

  const t1Score = getRunsForTeam(match.team1Id);
  const t2Score = getRunsForTeam(match.team2Id);

  if (match.status === 'abandoned') {
    return {
      winnerTeamId: undefined,
      resultSummary: 'বৃষ্টি/বিশেষ কারণে ম্যাচ পরিত্যক্ত (উভয় দল সমান পয়েন্ট)',
      team1Score: t1Score,
      team2Score: t2Score,
    };
  }

  if (match.status === 'postponed') {
    return {
      winnerTeamId: undefined,
      resultSummary: 'ম্যাচ সাময়িকভাবে স্থগিত করা হয়েছে',
      team1Score: t1Score,
      team2Score: t2Score,
    };
  }

  if (match.status === 'walkover' && cd.walkoverWinnerTeamId) {
    return {
      winnerTeamId: cd.walkoverWinnerTeamId,
      resultSummary: `${getTeamName(cd.walkoverWinnerTeamId)} ওয়াকওভারে জয়ী`,
      team1Score: t1Score,
      team2Score: t2Score,
    };
  }

  if (cd.superOver?.enabled && cd.superOver.winnerTeamId) {
    return {
      winnerTeamId: cd.superOver.winnerTeamId,
      resultSummary: `${getTeamName(cd.superOver.winnerTeamId)} সুপার ওভারে জয়ী (${num(cd.superOver.team1Runs)}-${num(cd.superOver.team2Runs)})`,
      team1Score: t1Score,
      team2Score: t2Score,
    };
  }

  if (inn1 && inn2) {
    const target = inn1.totalRuns + 1;

    if (match.status === 'live' && cd.currentInnings === 2) {
      const remRuns = Math.max(0, target - inn2.totalRuns);
      const maxBalls = (cd.rules?.oversPerInnings || 8) * 6;
      const remBalls = Math.max(0, maxBalls - inn2.legalBalls);
      return {
        winnerTeamId: undefined,
        resultSummary:
          inn2.totalRuns >= target
            ? `${getTeamName(inn2.battingTeamId)} ${num(Math.max(1, getMaxWicketsForRules(cd.rules) - inn2.wickets))} উইকেটে জয়ী`
            : `${getTeamName(inn2.battingTeamId)}-এর জয়ের জন্য ${num(remBalls)} বলে ${num(remRuns)} রান প্রয়োজন`,
        team1Score: t1Score,
        team2Score: t2Score,
      };
    }

    if (match.status === 'completed') {
      if (inn1.totalRuns > inn2.totalRuns) {
        const margin = inn1.totalRuns - inn2.totalRuns;
        return {
          winnerTeamId: inn1.battingTeamId,
          resultSummary: `${getTeamName(inn1.battingTeamId)} ${num(margin)} রানে জয়ী`,
          team1Score: t1Score,
          team2Score: t2Score,
        };
      }
      if (inn2.totalRuns > inn1.totalRuns) {
        const maxWickets = getMaxWicketsForRules(cd.rules);
        const wktsRemaining = Math.max(1, maxWickets - inn2.wickets);
        return {
          winnerTeamId: inn2.battingTeamId,
          resultSummary: `${getTeamName(inn2.battingTeamId)} ${num(wktsRemaining)} উইকেটে জয়ী`,
          team1Score: t1Score,
          team2Score: t2Score,
        };
      }
      return {
        winnerTeamId: undefined,
        resultSummary: 'ম্যাচ টাই (সমান রান)',
        team1Score: t1Score,
        team2Score: t2Score,
      };
    }
  }

  if (cd.tossWinnerTeamId) {
    const decisionText = cd.tossDecision === 'bat' ? 'ব্যাটিং' : 'বোলিং';
    return {
      winnerTeamId: undefined,
      resultSummary: `টস: ${getTeamName(cd.tossWinnerTeamId)} জিতে ${decisionText} নিয়েছে`,
      team1Score: t1Score,
      team2Score: t2Score,
    };
  }

  return {
    winnerTeamId: undefined,
    resultSummary: '',
    team1Score: t1Score,
    team2Score: t2Score,
  };
}

export function generateCricketShareSummary(
  match: Match,
  team1?: Team,
  team2?: Team,
  orgName = 'আখরকান্দা দক্ষিণ পাড়া প্রিমিয়ার লিগ - APL',
  tournamentName = '',
  useBengali = true
): string {
  const num = (v: number | string) => (useBengali ? toBengaliNumber(v) : String(v));
  const cd = match.cricketData;
  const t1Name = team1?.name || 'দল ১';
  const t2Name = team2?.name || 'দল ২';

  let text = `🏏 ${orgName}\n`;
  if (tournamentName) text += `🏆 ${tournamentName}\n`;
  text += `📌 ${match.round}${match.group ? ` · ${match.group}` : ''} (${getCricketPitchLabel(cd?.rules.pitchType)})\n\n`;

  const inn1 = cd?.innings1;
  const inn2 = cd?.innings2;
  const getInnTeamName = (id: string) => (id === match.team1Id ? t1Name : t2Name);

  if (inn1 && (inn1.totalRuns > 0 || inn1.legalBalls > 0 || inn1.battingCard.length > 0)) {
    text += `১ম ইনিংস — ${getInnTeamName(inn1.battingTeamId)}: ${num(inn1.totalRuns)}/${num(inn1.wickets)} (${num(ballsToOversString(inn1.legalBalls))} ওভার)\n`;
    const topBat1 = [...inn1.battingCard].sort((a, b) => b.runs - a.runs).slice(0, 2);
    if (topBat1.length > 0) {
      text += `   ব্যাটিং: ${topBat1.map((b) => `${b.playerName} ${num(b.runs)}(${num(b.balls)})`).join(', ')}\n`;
    }
  }

  if (inn2 && (inn2.totalRuns > 0 || inn2.legalBalls > 0 || inn2.battingCard.length > 0 || cd?.currentInnings === 2)) {
    text += `২য় ইনিংস — ${getInnTeamName(inn2.battingTeamId)}: ${num(inn2.totalRuns)}/${num(inn2.wickets)} (${num(ballsToOversString(inn2.legalBalls))} ওভার)\n`;
    const topBat2 = [...inn2.battingCard].sort((a, b) => b.runs - a.runs).slice(0, 2);
    if (topBat2.length > 0) {
      text += `   ব্যাটিং: ${topBat2.map((b) => `${b.playerName} ${num(b.runs)}(${num(b.balls)})`).join(', ')}\n`;
    }
  }

  if (!inn1 || (match.status === 'upcoming' && !cd?.tossWinnerTeamId)) {
    text += `⚔️ ${t1Name} বনাম ${t2Name}\n`;
    text += `📅 ${formatBengaliDate(match.date)} · ${formatBengaliTime(match.time)}\n`;
  }

  if (cd?.resultSummary) {
    text += `\n✨ ফলাফল / অবস্থা: ${cd.resultSummary}\n`;
  }
  if (match.manOfTheMatchPlayerName) {
    text += `🌟 ম্যান অব দ্য ম্যাচ: ${match.manOfTheMatchPlayerName}\n`;
  }
  text += `📍 মাঠ: ${match.venue}\n`;
  text += `\n📲 লাইভ ক্রিকেট স্কোরবোর্ড দেখতে ভিজিট করুন!`;

  return text;
}
