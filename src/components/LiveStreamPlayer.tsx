import React from 'react';
import { ExternalLink, Radio, Tv, VideoOff } from 'lucide-react';
import { parseLiveStreamUrl } from '../utils/streaming';

interface LiveStreamPlayerProps {
  isStreamingLive: boolean;
  liveStreamUrl: string;
  matchTitle?: string;
}

export const LiveStreamPlayer: React.FC<LiveStreamPlayerProps> = ({
  isStreamingLive,
  liveStreamUrl,
  matchTitle,
}) => {
  const parsed = parseLiveStreamUrl(liveStreamUrl);
  const shouldShowPlayer = isStreamingLive && parsed.isValid;

  if (!shouldShowPlayer) {
    return (
      <div className="rounded-2xl bg-gradient-to-r from-[#071f18] via-[#061a14] to-[#051410] border border-emerald-900/60 px-4 py-3.5 shadow-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#0b2a20] border border-emerald-800/50 flex items-center justify-center text-slate-400 shrink-0">
            <VideoOff className="w-5 h-5 text-amber-400/80" />
          </div>
          <div className="min-w-0">
            <span className="text-xs sm:text-sm font-bold text-slate-100 block truncate">
              লাইভ স্ট্রিমিং এই মুহূর্তে বন্ধ আছে।
            </span>
            <span className="text-[11px] text-slate-400 block truncate mt-0.5">
              খেলা সরাসরি সম্প্রচার শুরু হলেই ভিডিও প্লেয়ার এখানে চালু হবে
            </span>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-[#04120e] border border-emerald-900/60 text-[11px] font-semibold text-slate-400 shrink-0">
          অফলাইন
        </span>
      </div>
    );
  }

  return (
    <section
      aria-label="লাইভ ম্যাচ স্ট্রিমিং ভিডিও প্লেয়ার"
      className="rounded-2xl bg-gradient-to-b from-[#09241c] to-[#051510] border border-emerald-700/50 shadow-xl overflow-hidden"
    >
      {/* Stream Header */}
      <div className="px-4 py-2.5 bg-[#04140f] border-b border-emerald-900/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Tv className="w-4 h-4 text-emerald-400 shrink-0" />
          <h3 className="text-xs sm:text-sm font-bold text-white truncate">
            {matchTitle ? `${matchTitle} · সরাসরি সম্প্রচার` : 'সরাসরি ম্যাচ লাইভ স্ট্রিমিং'}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-bold text-red-400">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span>{parsed.platform === 'youtube' ? 'YouTube লাইভ' : 'Facebook লাইভ'}</span>
        </div>
      </div>

      {/* Responsive 16:9 Embedded Player */}
      <div className="relative w-full aspect-video bg-black">
        <iframe
          key={parsed.embedUrl}
          src={parsed.embedUrl}
          title={matchTitle || 'APL লাইভ ম্যাচ স্ট্রিমিং'}
          className="absolute inset-0 w-full h-full border-0"
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>

      {/* Facebook App CTA Footer */}
      <div className="p-3 sm:p-4 bg-[#051812] border-t border-emerald-900/50 space-y-2">
        <a
          href={parsed.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs sm:text-sm font-bold shadow-lg shadow-blue-950/50 transition active:scale-[0.99] flex items-center justify-center gap-2"
        >
          <Radio className="w-4 h-4 shrink-0" />
          <span>Facebook অ্যাপে খেলা দেখুন</span>
          <ExternalLink className="w-4 h-4 shrink-0 opacity-90" />
        </a>
        <p className="text-[11px] text-slate-400 text-center">
          লাইভ শেয়ার করতে ও কমেন্টে অংশ নিতে সরাসরি Facebook অ্যাপে খুলুন
        </p>
      </div>
    </section>
  );
};
