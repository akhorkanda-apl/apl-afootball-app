import { Match, Team } from '../types/tournament';
import { formatBengaliDate, formatBengaliTime, getMatchStatusLabel, toBengaliNumber } from './bengali';
import { ballsToOversString, getCricketPitchLabel } from './cricket';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function downloadMatchScorecardImage(
  match: Match,
  team1?: Team,
  team2?: Team,
  tournamentName = '',
  orgName = 'আখরকান্দা দক্ষিণ পাড়া — আফসায়াল স্পোর্টস ও টুর্নামেন্ট হাব',
  useBengali = true
): Promise<'shared' | 'downloaded'> {
  const num = (v: number | string) => (useBengali ? toBengaliNumber(v) : String(v));
  const isCricket = match.sportType === 'cricket' || Boolean(match.cricketData);

  const width = 1080;
  const height = isCricket ? 1280 : 1020;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Background Gradient (Deep emerald & slate sporty aesthetic)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#022c22');
  bg.addColorStop(0.5, '#064e3b');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow circles
  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
  ctx.beginPath();
  ctx.arc(930, 140, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
  ctx.beginPath();
  ctx.arc(140, height - 120, 200, 0, Math.PI * 2);
  ctx.fill();

  // Header Banner
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 26px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(orgName, width / 2, 68);

  if (tournamentName) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText(tournamentName, width / 2, 116);
  }

  const subMeta = [
    match.round,
    match.group,
    isCricket ? getCricketPitchLabel(match.cricketData?.rules.pitchType) : 'ফুটবল ম্যাচ',
    getMatchStatusLabel(match.status),
  ]
    .filter(Boolean)
    .join('  •  ');

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 22px "Noto Sans Bengali", sans-serif';
  ctx.fillText(subMeta, width / 2, 158);

  const t1Name = team1?.name || 'দল ১';
  const t2Name = team2?.name || 'দল ২';

  // Main Score Card Box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  roundRect(ctx, 56, 195, width - 112, isCricket ? 290 : 250, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (isCricket && match.cricketData) {
    const cd = match.cricketData;
    const inn1 = cd.innings1;
    const inn2 = cd.innings2;
    const getTName = (id?: string) =>
      id === match.team1Id ? t1Name : id === match.team2Id ? t2Name : '';

    // Innings 1 Row
    ctx.textAlign = 'left';
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 22px "Noto Sans Bengali", sans-serif';
    ctx.fillText('১ম ইনিংস', 96, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText(getTName(inn1?.battingTeamId) || t1Name, 96, 294);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 46px "Noto Sans Bengali", sans-serif';
    const inn1ScoreText = inn1
      ? `${num(inn1.totalRuns)}/${num(inn1.wickets)}`
      : `${num(match.team1Score)}/০`;
    ctx.fillText(inn1ScoreText, width - 96, 284);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 22px "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      inn1 ? `(${num(ballsToOversString(inn1.legalBalls))} ওভার)` : '',
      width - 96,
      316
    );

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(96, 342);
    ctx.lineTo(width - 96, 342);
    ctx.stroke();

    // Innings 2 Row
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px "Noto Sans Bengali", sans-serif';
    ctx.fillText('২য় ইনিংস', 96, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText(getTName(inn2?.battingTeamId) || t2Name, 96, 430);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 46px "Noto Sans Bengali", sans-serif';
    const inn2ScoreText = inn2
      ? `${num(inn2.totalRuns)}/${num(inn2.wickets)}`
      : `${num(match.team2Score)}/০`;
    ctx.fillText(inn2ScoreText, width - 96, 420);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 22px "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      inn2 ? `(${num(ballsToOversString(inn2.legalBalls))} ওভার)` : '',
      width - 96,
      452
    );

    // Result Banner
    if (cd.resultSummary) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
      roundRect(ctx, 56, 505, width - 112, 68, 18);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 26px "Noto Sans Bengali", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🏆 ${cd.resultSummary}`, width / 2, 548);
    }

    // Top Batters & Top Bowlers Split Card
    const cardY = 595;
    const colW = (width - 136) / 2;

    // Batters Box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    roundRect(ctx, 56, cardY, colW, 430, 22);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px "Noto Sans Bengali", sans-serif';
    ctx.fillText('🏏 সেরা ব্যাটার', 84, cardY + 46);

    const allBatters = [...(inn1?.battingCard || []), ...(inn2?.battingCard || [])]
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 6);

    allBatters.forEach((b, idx) => {
      const ry = cardY + 96 + idx * 52;
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 22px "Noto Sans Bengali", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(b.playerName.slice(0, 20), 84, ry);

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 23px "Noto Sans Bengali", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${num(b.runs)}${b.isOut ? '' : '*'} (${num(b.balls)})`,
        56 + colW - 26,
        ry
      );
    });

    // Bowlers Box
    const rightX = 56 + colW + 24;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    roundRect(ctx, rightX, cardY, colW, 430, 22);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px "Noto Sans Bengali", sans-serif';
    ctx.fillText('⚡ সেরা বোলার', rightX + 28, cardY + 46);

    const allBowlers = [...(inn1?.bowlingCard || []), ...(inn2?.bowlingCard || [])]
      .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)
      .slice(0, 6);

    allBowlers.forEach((bw, idx) => {
      const ry = cardY + 96 + idx * 52;
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 22px "Noto Sans Bengali", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(bw.playerName.slice(0, 20), rightX + 28, ry);

      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 23px "Noto Sans Bengali", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${num(bw.wickets)}/${num(bw.runsConceded)} (${num(ballsToOversString(bw.ballsBowled))})`,
        rightX + colW - 26,
        ry
      );
    });
  } else {
    // Football Scorecard Canvas
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Noto Sans Bengali", sans-serif';
    ctx.fillText(t1Name, 270, 285);
    ctx.fillText(t2Name, width - 270, 285);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 84px "Noto Sans Bengali", sans-serif';
    ctx.fillText(`${num(match.team1Score)}  -  ${num(match.team2Score)}`, width / 2, 355);

    if (match.hasPenaltyShootout) {
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 24px "Noto Sans Bengali", sans-serif';
      ctx.fillText(
        `পেনাল্টি টাইব্রেকার: ${num(match.team1PenaltyScore ?? 0)} - ${num(match.team2PenaltyScore ?? 0)}`,
        width / 2,
        412
      );
    }

    // Goals & Cards Box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    roundRect(ctx, 56, 475, width - 112, 360, 24);
    ctx.fill();

    ctx.fillStyle = '#34d399';
    ctx.textAlign = 'left';
    ctx.font = 'bold 25px "Noto Sans Bengali", sans-serif';
    ctx.fillText('⚽ গোল ও শৃঙ্খলা বিবরণী', 92, 526);

    const keyEvents = match.events.slice(0, 8);
    if (keyEvents.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '22px "Noto Sans Bengali", sans-serif';
      ctx.fillText('কোনো গোল বা কার্ড ইভেন্ট রেকর্ড করা হয়নি।', 92, 585);
    } else {
      keyEvents.forEach((ev, idx) => {
        const icon = ev.type === 'goal' ? '⚽' : ev.type === 'red_card' ? '🟥' : '🟨';
        const tLabel = ev.teamId === match.team1Id ? t1Name : t2Name;
        ctx.fillStyle = '#f1f5f9';
        ctx.font = '600 22px "Noto Sans Bengali", sans-serif';
        ctx.fillText(
          `${icon} ${num(ev.minute)}'  ${ev.playerName} (${tLabel})`,
          92,
          580 + idx * 36
        );
      });
    }
  }

  // Footer: MoM, Venue, Date & Branding
  const footerY = height - 180;
  if (match.manOfTheMatchPlayerName) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
    roundRect(ctx, 56, footerY, width - 112, 66, 16);
    ctx.fill();
    ctx.fillStyle = '#fcd34d';
    ctx.textAlign = 'center';
    ctx.font = 'bold 25px "Noto Sans Bengali", sans-serif';
    ctx.fillText(`🌟 ম্যান অব দ্য ম্যাচ: ${match.manOfTheMatchPlayerName}`, width / 2, footerY + 42);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 21px "Noto Sans Bengali", sans-serif';
  ctx.fillText(
    `📍 ${match.venue}   •   📅 ${formatBengaliDate(match.date)} · ${formatBengaliTime(match.time)}`,
    width / 2,
    height - 72
  );
  ctx.fillStyle = '#6ee7b7';
  ctx.font = 'bold 20px "Noto Sans Bengali", sans-serif';
  ctx.fillText('আখরকান্দা দক্ষিণ পাড়া — আফসায়াল স্পোর্টস ও টুর্নামেন্ট হাব', width / 2, height - 34);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Image export failed');

  const fileName = `scorecard-${match.id}.png`;

  if (typeof navigator !== 'undefined' && navigator.share) {
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `${t1Name} বনাম ${t2Name} - স্কোরকার্ড`,
        });
        return 'shared';
      } catch {
        // Fallback to direct download
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
