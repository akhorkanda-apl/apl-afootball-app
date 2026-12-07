/**
 * Bengali Language, Formatting, and Social Share Utilities
 */

import {
  Match,
  MatchHalf,
  MatchStatus,
  PlayerPosition,
  SportType,
  Team,
  TournamentFormat,
  TournamentStructure,
} from '../types/tournament';
import { generateCricketShareSummary } from './cricket';

const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliNumber(val: number | string | undefined | null): string {
  if (val === undefined || val === null) return '০';
  const str = String(val);
  return str.replace(/\d/g, (d) => bengaliDigits[parseInt(d, 10)] || d);
}

export function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const minsStr = mins < 10 ? `0${mins}` : `${mins}`;
  const secsStr = secs < 10 ? `0${secs}` : `${secs}`;
  return `${toBengaliNumber(minsStr)}:${toBengaliNumber(secsStr)}`;
}

export function getMatchStatusLabel(status: MatchStatus): string {
  switch (status) {
    case 'live':
      return 'লাইভ';
    case 'innings_break':
      return 'ইনিংস বিরতি';
    case 'super_over':
      return 'সুপার ওভার';
    case 'upcoming':
      return 'আসন্ন';
    case 'completed':
      return 'সমাপ্ত';
    case 'walkover':
      return 'ওয়াকওভার';
    case 'postponed':
      return 'স্থগিত';
    case 'abandoned':
      return 'পরিত্যক্ত';
    default:
      return '';
  }
}

export function isMatchLiveStatus(status: MatchStatus): boolean {
  return status === 'live' || status === 'innings_break' || status === 'super_over';
}

export function isMatchConcludedStatus(status: MatchStatus): boolean {
  return status === 'completed' || status === 'walkover' || status === 'abandoned';
}

export function getMatchHalfLabel(half: MatchHalf): string {
  switch (half) {
    case '1st_half':
      return '১ম অর্ধ';
    case 'half_time':
      return 'বিরতি (হাফ-টাইম)';
    case '2nd_half':
      return '২য় অর্ধ';
    case 'extra_time':
      return 'অতিরিক্ত সময়';
    case 'finished':
      return 'পূর্ণ সমাপ্ত';
    default:
      return '';
  }
}

export function getTournamentFormatLabel(format: TournamentFormat): string {
  switch (format) {
    case 'friendly':
      return 'প্রীতি ম্যাচ / ফ্রেন্ডলি সিরিজ';
    case '4_teams':
      return '৪ দলীয় টুর্নামেন্ট';
    case '6_teams':
      return '৬ দলীয় টুর্নামেন্ট';
    case '8_teams':
      return '৮ দলীয় টুর্নামেন্ট';
    case '16_teams':
      return '১৬ দলীয় টুর্নামেন্ট';
    case 'custom_group_knockout':
      return 'কাস্টম গ্রুপ ও নকআউট';
    default:
      return 'স্পোর্টস টুর্নামেন্ট';
  }
}

export function getTournamentStructureLabel(structure?: TournamentStructure): string {
  switch (structure) {
    case 'friendly':
      return 'একক প্রীতি ম্যাচ';
    case 'knockout':
      return 'সরাসরি নকআউট';
    case 'league_final':
      return 'লিগ + ফাইনাল';
    case 'group_knockout':
      return 'গ্রুপ পর্ব + নকআউট';
    case 'round_robin':
      return 'রাউন্ড-রবিন লিগ';
    default:
      return 'গ্রুপ ও নকআউট';
  }
}

export function getPlayerPositionOptions(sportType?: SportType): PlayerPosition[] {
  if (sportType === 'cricket') {
    return ['ব্যাটার', 'বোলার', 'অলরাউন্ডার', 'উইকেটকিপার'];
  }
  return ['ফরওয়ার্ড', 'মিডফিল্ডার', 'ডিফেন্ডার', 'গোলকিপার'];
}

export function formatBengaliDate(dateStr: string): string {
  if (!dateStr) return '';
  const monthsBn = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
  ];

  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const monthName = monthsBn[monthIdx] || parts[1];
      return `${toBengaliNumber(day)} ${monthName}, ${toBengaliNumber(year)}`;
    }
  } catch {
    // fallback
  }
  return toBengaliNumber(dateStr);
}

export function formatBengaliTime(timeStr: string): string {
  if (!timeStr) return '';
  try {
    const [h, m] = timeStr.split(':');
    const hour = parseInt(h, 10);
    const minute = parseInt(m, 10);

    let period = 'সকাল';
    if (hour >= 20 || hour < 4) {
      period = 'রাত';
    } else if (hour >= 4 && hour < 6) {
      period = 'ভোর';
    } else if (hour >= 6 && hour < 12) {
      period = 'সকাল';
    } else if (hour >= 12 && hour < 15) {
      period = 'দুপুর';
    } else if (hour >= 15 && hour < 18) {
      period = 'বিকাল';
    } else {
      period = 'সন্ধ্যা';
    }

    const hour12 = hour % 12 || 12;
    const minStr = minute < 10 ? `0${minute}` : `${minute}`;
    return `${period} ${toBengaliNumber(hour12)}:${toBengaliNumber(minStr)}`;
  } catch {
    return toBengaliNumber(timeStr);
  }
}

export function getLocalTodayDateInput(offsetDays = 0): string {
  const d = new Date();
  if (offsetDays !== 0) {
    d.setDate(d.getDate() + offsetDays);
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function parseMatchScheduleDateTime(dateStr?: string, timeStr?: string): Date | null {
  if (!dateStr) return null;
  const cleanDate = dateStr.trim().replace(/\//g, '-');
  const dateParts = cleanDate.split('-');
  if (dateParts.length !== 3) return null;

  const year = parseInt(dateParts[0], 10);
  const month = parseInt(dateParts[1], 10);
  const day = parseInt(dateParts[2], 10);

  if (
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    year < 1970 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  let hour = 0;
  let minute = 0;
  let second = 0;
  if (timeStr && timeStr.trim()) {
    const timeParts = timeStr.trim().split(':');
    hour = parseInt(timeParts[0] ?? '0', 10);
    minute = parseInt(timeParts[1] ?? '0', 10);
    second = parseInt(timeParts[2] ?? '0', 10);
    if (
      Number.isNaN(hour) ||
      Number.isNaN(minute) ||
      Number.isNaN(second) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59 ||
      second < 0 ||
      second > 59
    ) {
      return null;
    }
  }

  // Construct strictly in local wall-clock time (no UTC parsing shift)
  const target = new Date(year, month - 1, day, hour, minute, second, 0);
  if (
    target.getFullYear() !== year ||
    target.getMonth() !== month - 1 ||
    target.getDate() !== day
  ) {
    return null;
  }
  return target;
}

export interface MatchCountdownInfo {
  isValid: boolean;
  targetMs: number;
  diffMs: number;
  isExpired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getMatchCountdownInfo(
  dateStr?: string,
  timeStr?: string,
  nowMs: number = Date.now()
): MatchCountdownInfo {
  const target = parseMatchScheduleDateTime(dateStr, timeStr);
  if (!target) {
    return {
      isValid: false,
      targetMs: 0,
      diffMs: 0,
      isExpired: false,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const targetMs = target.getTime();
  const diffMs = targetMs - nowMs;

  if (diffMs <= 0) {
    return {
      isValid: true,
      targetMs,
      diffMs,
      isExpired: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalSeconds = Math.ceil(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isValid: true,
    targetMs,
    diffMs,
    isExpired: false,
    days,
    hours,
    minutes,
    seconds,
  };
}

/**
 * Generate formatted match summary in Bengali for WhatsApp, Facebook, or Clipboard
 */
export function generateMatchShareSummary(
  match: Match,
  team1?: Team,
  team2?: Team,
  orgName = 'আখরকান্দা দক্ষিণ পাড়া প্রিমিয়ার লিগ - APL',
  tournamentName = '',
  useBengali = true
): string {
  if (match.sportType === 'cricket' || match.cricketData) {
    return generateCricketShareSummary(match, team1, team2, orgName, tournamentName, useBengali);
  }
  const num = (v: number | string) => (useBengali ? toBengaliNumber(v) : String(v));
  const t1Name = team1?.name || 'দল ১';
  const t2Name = team2?.name || 'দল ২';

  let statusText = '';
  if (match.status === 'live') {
    statusText = `🔴 লাইভ খেলা চলছে (${getMatchHalfLabel(match.currentHalf)} - ${formatTimer(match.elapsedSeconds)})`;
  } else if (match.status === 'completed') {
    statusText = '🏁 ম্যাচ সমাপ্ত (পূর্ণ ফলাফল)';
  } else {
    statusText = `⏳ আসন্ন ম্যাচ (${formatBengaliDate(match.date)} · ${formatBengaliTime(match.time)})`;
  }

  let text = `⚽ ${orgName}\n`;
  if (tournamentName) text += `🏆 ${tournamentName}\n`;
  text += `📌 ${match.round}${match.group ? ` · ${match.group}` : ''}\n\n`;

  // Score
  if (match.status !== 'upcoming') {
    text += `💥 ফলাফল:\n${t1Name}  ${num(match.team1Score)} - ${num(match.team2Score)}  ${t2Name}\n`;
    if (match.hasPenaltyShootout) {
      text += `🎯 পেনাল্টি শুটআউট (টাইব্রেকার): [${num(match.team1PenaltyScore ?? 0)} - ${num(match.team2PenaltyScore ?? 0)}]\n`;
      const p1 = match.team1PenaltyScore ?? 0;
      const p2 = match.team2PenaltyScore ?? 0;
      if (p1 > p2) {
        text += `✨ বিজয়ী: ${t1Name} (পেনাল্টিতে জয়ী)\n`;
      } else if (p2 > p1) {
        text += `✨ বিজয়ী: ${t2Name} (পেনাল্টিতে জয়ী)\n`;
      }
    }
  } else {
    text += `⚔️ লড়াই: ${t1Name} বনাম ${t2Name}\n`;
  }

  text += `\n⏱️ অবস্থা: ${statusText}\n`;
  text += `📍 ভেন্যু / মাঠ: ${match.venue}\n`;
  if (match.referee) {
    text += `👤 রেফারি: ${match.referee}\n`;
  }

  // Goal Scorers
  const goalEvents = match.events.filter((e) => e.type === 'goal');
  if (goalEvents.length > 0) {
    text += `\n⚽ গোলদাতাগণ:\n`;
    goalEvents.forEach((g) => {
      const gTeam = g.teamId === match.team1Id ? t1Name : t2Name;
      text += `• ${num(g.minute)}' ${g.playerName} (${gTeam})${g.detail ? ` [${g.detail}]` : ''}\n`;
    });
  }

  // Cards
  const cards = match.events.filter((e) => e.type === 'yellow_card' || e.type === 'red_card');
  if (cards.length > 0) {
    text += `\n🟨 কার্ড:\n`;
    cards.forEach((c) => {
      const icon = c.type === 'red_card' ? '🟥' : '🟨';
      text += `• ${icon} ${num(c.minute)}' ${c.playerName}\n`;
    });
  }

  // Man of the Match
  if (match.manOfTheMatchPlayerName) {
    text += `\n🌟 ম্যান অব দ্য ম্যাচ: ${match.manOfTheMatchPlayerName}\n`;
  }

  text += `\n📲 লাইভ স্কোর ও ফিক্সচার দেখতে ভিজিট করুন APL অ্যাপে!`;
  return text;
}

/**
 * Execute native share or fallback to copy
 */
export async function shareMatchSummary(
  text: string,
  title = 'ম্যাচ ফলাফল ও লাইভ স্কোর'
): Promise<{ success: boolean; method: 'native' | 'clipboard' }> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({
        title,
        text,
      });
      return { success: true, method: 'native' };
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { success: false, method: 'native' };
      }
      // fallback to clipboard
    }
  }

  // Clipboard fallback
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return { success: true, method: 'clipboard' };
  }

  return { success: false, method: 'clipboard' };
}
