/**
 * Akhorkanda Premier League (APL) - Types
 */

export type SportType = 'football' | 'cricket';
export type CricketPitchType = 'short_pitch' | 'full_pitch';
export type TournamentStructure =
  | 'friendly'
  | 'knockout'
  | 'league_final'
  | 'group_knockout'
  | 'round_robin';

export type MatchHalf = '1st_half' | 'half_time' | '2nd_half' | 'extra_time' | 'finished';
export type MatchStatus =
  | 'upcoming'
  | 'live'
  | 'innings_break'
  | 'super_over'
  | 'completed'
  | 'walkover'
  | 'postponed'
  | 'abandoned';
export type EventType = 'goal' | 'yellow_card' | 'red_card';
export type PlayerPosition =
  | 'গোলকিপার'
  | 'ডিফেন্ডার'
  | 'মিডফিল্ডার'
  | 'ফরওয়ার্ড'
  | 'ব্যাটার'
  | 'বোলার'
  | 'অলরাউন্ডার'
  | 'উইকেটকিপার';
export type TournamentFormat =
  | 'friendly'
  | '4_teams'
  | '6_teams'
  | '8_teams'
  | '16_teams'
  | 'custom_group_knockout';

export interface CricketMatchRules {
  pitchType: CricketPitchType;
  oversPerInnings: number;
  playersPerTeam: number;
  maxOversPerBowler: number;
  extrasOnWideAndNoBall: boolean;
  freeHitEnabled: boolean;
  lbwEnabled: boolean;
  lastManBatting: boolean;
}

export type CricketDismissalType =
  | 'not_out'
  | 'bowled'
  | 'caught'
  | 'run_out'
  | 'stumped'
  | 'lbw'
  | 'hit_wicket'
  | 'retired';

export type CricketExtraType = 'none' | 'wide' | 'no_ball' | 'bye' | 'leg_bye';

export interface CricketBattingEntry {
  id: string;
  playerId?: string;
  playerName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalType: CricketDismissalType;
  bowlerName?: string;
  fielderName?: string;
  battingOrder: number;
}

export interface CricketBowlingEntry {
  id: string;
  playerId?: string;
  playerName: string;
  ballsBowled: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
}

export interface CricketBallEvent {
  id: string;
  inningsNumber: 1 | 2;
  overNumber: number;
  ballInOver: number;
  batterId: string;
  nonStrikerId?: string;
  bowlerId: string;
  runsOffBat: number;
  extraType: CricketExtraType;
  extraRuns: number;
  isLegalDelivery: boolean;
  isWicket: boolean;
  dismissalType?: CricketDismissalType;
  dismissedBatterId?: string;
  fielderName?: string;
  wasFreeHit?: boolean;
  triggersFreeHitNext?: boolean;
  totalRunsAdded: number;
  label: string;
}

export interface CricketInnings {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
  };
  battingCard: CricketBattingEntry[];
  bowlingCard: CricketBowlingEntry[];
  strikerId?: string;
  nonStrikerId?: string;
  currentBowlerId?: string;
  freeHitActive?: boolean;
  ballHistory: CricketBallEvent[];
  isCompleted: boolean;
}

export interface CricketSuperOver {
  enabled: boolean;
  team1Runs: number;
  team1Wickets: number;
  team1Balls: number;
  team2Runs: number;
  team2Wickets: number;
  team2Balls: number;
  winnerTeamId?: string;
}

export interface CricketMatchData {
  rules: CricketMatchRules;
  tossWinnerTeamId?: string;
  tossDecision?: 'bat' | 'bowl';
  currentInnings: 1 | 2;
  innings1?: CricketInnings;
  innings2?: CricketInnings;
  superOver?: CricketSuperOver;
  winnerTeamId?: string;
  walkoverWinnerTeamId?: string;
  resultSummary?: string;
}

export interface Player {
  id: string;
  name: string;
  jerseyNumber: number;
  position: PlayerPosition;
  teamId: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  group: string; // e.g. "গ্রুপ ক", "গ্রুপ খ"
  color: string; // hex color for jersey/badge
  logoUrl?: string;
  managerName?: string; // টিম ম্যানেজারের নাম
  managerPhone?: string; // ম্যানেজারের মোবাইল নং
  players: Player[];
}

export interface CommitteeMember {
  id: string;
  name: string;
  role: string; // e.g. সভাপতি, সহ-সভাপতি, সাধারণ সম্পাদক, ইত্যাদি
  phone: string; // e.g. 017xxxxxxxx
  photoUrl?: string; // compressed base64 or URL
  order?: number;
}

export interface MatchEvent {
  id: string;
  type: EventType;
  teamId: string;
  playerId?: string;
  playerName: string;
  minute: number;
  detail?: string; // e.g. "পেনাল্টি" or "অ্যাসিস্ট: ..."
}

export interface MatchCommentary {
  id: string;
  minute: number;
  text: string;
  type: 'goal' | 'card' | 'save' | 'whistle' | 'general' | 'foul' | 'highlight';
  timestamp: string;
}

export interface Match {
  id: string;
  sportType?: SportType;
  team1Id: string;
  team2Id: string;
  team1Score: number;
  team2Score: number;
  round: string; // "গ্রুপ পর্ব", "রাউন্ড অফ ১৬", "কোয়ার্টার ফাইনাল", "সেমিফাইনাল", "ফাইনাল", "প্রীতি ম্যাচ"
  group?: string; // "গ্রুপ ক", "গ্রুপ খ"
  date: string; // "2026-11-15"
  time: string; // "15:30"
  venue: string; // Custom editable venue
  referee?: string; // Optional referee / umpire name
  status: MatchStatus;
  currentHalf: MatchHalf;
  elapsedSeconds: number;
  isTimerRunning: boolean;
  events: MatchEvent[];
  commentary?: MatchCommentary[]; // Live text commentary updates
  
  // Penalty Shootout (টাইব্রেকার - Football)
  hasPenaltyShootout?: boolean;
  team1PenaltyScore?: number;
  team2PenaltyScore?: number;

  // Cricket Live & Full Scorecard Data
  cricketData?: CricketMatchData;

  manOfTheMatchPlayerId?: string;
  manOfTheMatchPlayerName?: string;
  manOfTheMatchTeamId?: string;

  // Live Match Streaming Video
  isStreamingLive?: boolean;
  liveStreamUrl?: string;
}

export interface Sponsor {
  id: string;
  name: string;
  category: string; // "টাইটেল স্পন্সর", "কো-স্পন্সর", "জার্সি পার্টনার", ইত্যাদি
  tier?: 'প্রধান পৃষ্ঠপোষক' | 'সহযোগী পৃষ্ঠপোষক' | 'মিডিয়া পার্টনার' | 'অফিসিয়াল পার্টনার';
  tagline?: string;
  logoUrl?: string;
}

export interface Tournament {
  id: string;
  name: string;
  subtitle: string;
  sportType?: SportType;
  format: TournamentFormat;
  tournamentStructure?: TournamentStructure;
  cricketRules?: CricketMatchRules;
  defaultVenue: string;
  halfDurationMinutes: number;
  rulesNotice: string;
  championPrize: string;
  runnerUpPrize: string;
  committeeNote: string;
  groups: string[];
  status: 'active' | 'completed' | 'upcoming';

  // Tournament Awards
  playerOfTournament?: string;
  playerOfTournamentTeam?: string;
  bestGoalkeeper?: string;
  bestGoalkeeperTeam?: string;

  // Sponsors
  sponsors?: Sponsor[];

  teams: Team[];
  matches: Match[];
}

export interface OrganizationSettings {
  orgName: string;
  customLogoUrl: string;
  adminPin?: string;
  activeTournamentId: string;
  enableSoundEffects?: boolean;
  isStreamingLive?: boolean;
  liveStreamUrl?: string;
}

export interface MatchState {
  matchTitle: string;
  status: 'UPCOMING' | 'LIVE' | 'HALF_TIME' | 'FINISHED';
  matchTime: string;
  teamA: { name: string; score: number; scorers: string[] };
  teamB: { name: string; score: number; scorers: string[] };
  pointTable: Array<{
    rank: number;
    team: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    points: number;
  }>;
  isStreamingLive: boolean;
  liveStreamUrl: string;
}

export interface GroupStanding {
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamColor: string;
  teamLogoUrl?: string;
  group: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  noResultOrTied?: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  runsScored?: number;
  ballsFaced?: number;
  runsConceded?: number;
  ballsBowled?: number;
  netRunRate?: number;
  points: number;
}

export interface TopScorer {
  playerName: string;
  teamName: string;
  teamColor: string;
  goals: number;
}

export interface TopMoM {
  playerName: string;
  teamName: string;
  teamColor: string;
  awardsCount: number;
}

export interface CricketBatterStat {
  playerName: string;
  teamName: string;
  teamColor: string;
  innings: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  highestScore: number;
  strikeRate: number;
}

export interface CricketBowlerStat {
  playerName: string;
  teamName: string;
  teamColor: string;
  innings: number;
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
  maidens: number;
  economy: number;
}
