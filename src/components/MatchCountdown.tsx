import React, { useEffect, useState } from 'react';
import { Clock, BellRing } from 'lucide-react';
import { MatchStatus } from '../types/tournament';
import {
  formatBengaliDate,
  formatBengaliTime,
  getMatchCountdownInfo,
  toBengaliNumber,
} from '../utils/bengali';

interface MatchCountdownProps {
  date: string;
  time: string;
  status?: MatchStatus;
  useBengaliNumerals?: boolean;
  variant?: 'card' | 'compact';
  className?: string;
}

export const MatchCountdown: React.FC<MatchCountdownProps> = ({
  date,
  time,
  status = 'upcoming',
  useBengaliNumerals = true,
  variant = 'compact',
  className = '',
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [date, time]);

  const info = getMatchCountdownInfo(date, time, nowMs);
  if (!info.isValid) return null;

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));
  const pad2 = (v: number) => num(v < 10 ? `0${v}` : `${v}`);
  const isUrgent = !info.isExpired && info.days === 0;
  const scheduleLabel = `${formatBengaliDate(date)} · ${formatBengaliTime(time)}`;

  if (variant === 'compact') {
    if (info.isExpired) {
      return (
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/70 border border-amber-500/40 text-amber-300 text-[11px] font-bold tabular-nums ${className}`}
        >
          <BellRing className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
          <span>নির্ধারিত সময় হয়েছে ({scheduleLabel})</span>
        </div>
      );
    }

    return (
      <div
        className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold tabular-nums ${
          isUrgent
            ? 'bg-amber-950/60 border-amber-500/50 text-amber-300'
            : 'bg-emerald-950/70 border-emerald-700/50 text-emerald-300'
        } ${className}`}
      >
        <Clock className={`w-3.5 h-3.5 shrink-0 ${isUrgent ? 'text-amber-400 animate-pulse' : 'text-emerald-400'}`} />
        <span className="text-slate-300 font-semibold">
          {status === 'postponed' ? 'স্থগিত · বাকি:' : 'বাকি:'}
        </span>
        <span className="font-display tracking-wide">
          {info.days > 0 && <>{num(info.days)} দিন </>}
          {pad2(info.hours)} ঘ. {pad2(info.minutes)} মি. {pad2(info.seconds)} সে.
        </span>
      </div>
    );
  }

  // Full Card Variant
  if (info.isExpired) {
    return (
      <div
        className={`rounded-xl bg-amber-950/40 border border-amber-500/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${className}`}
      >
        <div className="flex items-center gap-2 text-amber-300 font-bold">
          <BellRing className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
          <span>ম্যাচ শুরুর নির্ধারিত সময় হয়েছে!</span>
        </div>
        <span className="text-[11px] text-amber-200/80 font-medium">{scheduleLabel}</span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border p-3 space-y-2.5 ${
        isUrgent
          ? 'bg-gradient-to-r from-amber-950/50 via-[#072019] to-emerald-950/50 border-amber-500/40'
          : 'bg-[#04140f]/90 border-emerald-800/50'
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="flex items-center gap-1.5 font-bold text-emerald-300">
          <Clock className={`w-3.5 h-3.5 ${isUrgent ? 'text-amber-400 animate-pulse' : 'text-emerald-400'}`} />
          <span>{status === 'postponed' ? 'নতুন সময় অনুযায়ী বাকি' : 'ম্যাচ শুরু হতে বাকি'}</span>
        </span>
        <span className="text-amber-300 font-semibold">{scheduleLabel}</span>
      </div>

      <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
        {[
          { value: pad2(info.days), label: 'দিন' },
          { value: pad2(info.hours), label: 'ঘণ্টা' },
          { value: pad2(info.minutes), label: 'মিনিট' },
          { value: pad2(info.seconds), label: 'সেকেন্ড' },
        ].map((unit, idx) => (
          <div
            key={idx}
            className="py-1.5 px-1 rounded-lg bg-[#07221a] border border-emerald-800/60 shadow-inner"
          >
            <div
              className={`font-display font-black text-lg sm:text-xl leading-none ${
                isUrgent ? 'text-amber-300' : 'text-white'
              }`}
            >
              {unit.value}
            </div>
            <div className="text-[10px] text-slate-400 font-semibold mt-1">{unit.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
