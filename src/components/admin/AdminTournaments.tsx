import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Trophy, X, ArrowRight } from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import {
  CricketMatchRules,
  CricketPitchType,
  SportType,
  Tournament,
  TournamentFormat,
  TournamentStructure,
} from '../../types/tournament';
import { getTournamentFormatLabel, getTournamentStructureLabel, toBengaliNumber } from '../../utils/bengali';
import { getCricketPitchLabel, getDefaultCricketRules } from '../../utils/cricket';

function getDefaultGroupsForSetup(format: TournamentFormat, structure: TournamentStructure): string[] {
  if (format === 'friendly') return ['প্রীতি ম্যাচ'];
  if (format === '4_teams') {
    return structure === 'knockout' ? ['নকআউট পর্ব'] : ['লিগ পর্ব'];
  }
  if (format === '6_teams') {
    return structure === 'round_robin' ? ['লিগ পর্ব'] : ['গ্রুপ A', 'গ্রুপ B'];
  }
  if (format === '8_teams') {
    return structure === 'knockout' ? ['নকআউট পর্ব'] : ['গ্রুপ A', 'গ্রুপ B'];
  }
  if (format === '16_teams') {
    return structure === 'knockout'
      ? ['নকআউট পর্ব']
      : ['গ্রুপ A', 'গ্রুপ B', 'গ্রুপ C', 'গ্রুপ D'];
  }
  return ['গ্রুপ ক', 'গ্রুপ খ'];
}

export const AdminTournaments: React.FC = () => {
  const {
    tournaments,
    activeTournamentId,
    setActiveTournamentId,
    createTournament,
    updateTournament,
    deleteTournament,
    useBengaliNumerals,
  } = useTournament();

  const num = (v: number | string) => (useBengaliNumerals ? toBengaliNumber(v) : String(v));

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [sportType, setSportType] = useState<SportType>('cricket');
  const [format, setFormat] = useState<TournamentFormat>('4_teams');
  const [structure, setStructure] = useState<TournamentStructure>('league_final');
  const [cricketRules, setCricketRules] = useState<CricketMatchRules>(
    getDefaultCricketRules('short_pitch')
  );
  const [defaultVenue, setDefaultVenue] = useState('আখরকান্দা হাই স্কুল মাঠ');
  const [halfDuration, setHalfDuration] = useState(25);
  const [championPrize, setChampionPrize] = useState('চ্যাম্পিয়ন ট্রফি + প্রাইজমানি');
  const [runnerUpPrize, setRunnerUpPrize] = useState('রানার্স-আপ ট্রফি + প্রাইজমানি');
  const [committeeNote, setCommitteeNote] = useState('আখরকান্দা দক্ষিণ পাড়া — আফসায়াল স্পোর্টস ও টুর্নামেন্ট হাব');

  const resetForm = () => {
    setName('');
    setSubtitle('');
    setSportType('cricket');
    setFormat('4_teams');
    setStructure('league_final');
    setCricketRules(getDefaultCricketRules('short_pitch'));
    setDefaultVenue('আখরকান্দা হাই স্কুল মাঠ');
    setHalfDuration(25);
    setChampionPrize('চ্যাম্পিয়ন ট্রফি');
    setRunnerUpPrize('রানার্স-আপ ট্রফি');
    setCommitteeNote('আখরকান্দা দক্ষিণ পাড়া — আফসায়াল স্পোর্টস ও টুর্নামেন্ট হাব');
    setEditingId(null);
    setShowAddModal(false);
  };

  const handleStartEdit = (t: Tournament) => {
    setEditingId(t.id);
    setName(t.name);
    setSubtitle(t.subtitle);
    setSportType(t.sportType || 'football');
    setFormat(t.format);
    setStructure(
      t.tournamentStructure || (t.format === 'friendly' ? 'friendly' : 'group_knockout')
    );
    setCricketRules(t.cricketRules || getDefaultCricketRules('short_pitch'));
    setDefaultVenue(t.defaultVenue);
    setHalfDuration(t.halfDurationMinutes);
    setChampionPrize(t.championPrize);
    setRunnerUpPrize(t.runnerUpPrize);
    setCommitteeNote(t.committeeNote);
    setShowAddModal(true);
  };

  const handleFormatChange = (nextFormat: TournamentFormat) => {
    setFormat(nextFormat);
    if (nextFormat === 'friendly') setStructure('friendly');
    else if (nextFormat === '4_teams') setStructure('league_final');
    else if (nextFormat === '6_teams') setStructure('group_knockout');
    else setStructure('group_knockout');
  };

  const handlePitchChange = (pitch: CricketPitchType) => {
    setCricketRules(getDefaultCricketRules(pitch));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const defaultRulesNotice =
      sportType === 'cricket'
        ? `১. ${getCricketPitchLabel(cricketRules.pitchType)}: প্রতি ইনিংসে ${num(cricketRules.oversPerInnings)} ওভার ও দলে ${num(cricketRules.playersPerTeam)} জন প্লেয়ার।
২. একজন বোলার সর্বোচ্চ ${num(cricketRules.maxOversPerBowler)} ওভার বল করতে পারবেন।
৩. ওয়াইড ও নো-বলে অতিরিক্ত রান: ${cricketRules.extrasOnWideAndNoBall ? 'হ্যাঁ' : 'না'} | ফ্রি-হিট: ${cricketRules.freeHitEnabled ? 'চালু' : 'বন্ধ'} | লাস্ট ম্যান ব্যাটিং: ${cricketRules.lastManBatting ? 'চালু' : 'বন্ধ'}।`
        : 'ফিফার আন্তর্জাতিক নিয়ম অনুযায়ী ম্যাচ পরিচালিত হবে।';

    if (editingId) {
      updateTournament(editingId, {
        name: name.trim(),
        subtitle: subtitle.trim(),
        sportType,
        format,
        tournamentStructure: structure,
        cricketRules: sportType === 'cricket' ? cricketRules : undefined,
        defaultVenue: defaultVenue.trim(),
        halfDurationMinutes: Number(halfDuration) || 25,
        championPrize: championPrize.trim(),
        runnerUpPrize: runnerUpPrize.trim(),
        committeeNote: committeeNote.trim(),
      });
    } else {
      createTournament({
        name: name.trim(),
        subtitle:
          subtitle.trim() ||
          `${getTournamentFormatLabel(format)} (${sportType === 'cricket' ? getCricketPitchLabel(cricketRules.pitchType) : 'ফুটবল'})`,
        sportType,
        format,
        tournamentStructure: structure,
        cricketRules: sportType === 'cricket' ? cricketRules : undefined,
        defaultVenue: defaultVenue.trim() || 'আখরকান্দা খেলার মাঠ',
        halfDurationMinutes: Number(halfDuration) || 25,
        championPrize: championPrize.trim(),
        runnerUpPrize: runnerUpPrize.trim(),
        committeeNote: committeeNote.trim(),
        groups: getDefaultGroupsForSetup(format, structure),
        status: 'active',
        rulesNotice: defaultRulesNotice,
      });
    }
    resetForm();
  };

  return (
    <div className="space-y-4">
      {/* Header and Add Button */}
      <div className="flex items-center justify-between bg-[#061e18] p-3.5 rounded-2xl border border-emerald-900/60">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>মাল্টি-স্পোর্টস টুর্নামেন্ট ম্যানেজার</span>
          </h3>
          <p className="text-xs text-slate-400">
            ফুটবল ও ক্রিকেট (শর্টপিচ/ফুল পিচ) টুর্নামেন্ট তৈরি ও পরিচালনা করুন
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন টুর্নামেন্ট</span>
        </button>
      </div>

      {/* Tournaments List */}
      <div className="space-y-3">
        {tournaments.map((t) => {
          const isActive = t.id === activeTournamentId;
          const isCr = t.sportType === 'cricket';
          return (
            <div
              key={t.id}
              className={`p-4 rounded-2xl border transition shadow-sm ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-950/80 via-[#07241c] to-[#051712] border-emerald-500/70 ring-1 ring-emerald-500/30'
                  : 'bg-[#061c16] border-emerald-900/50 hover:border-emerald-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm">{isCr ? '🏏' : '⚽'}</span>
                    <h4 className="text-sm sm:text-base font-bold text-white truncate">
                      {t.name}
                    </h4>
                    {isActive && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider shrink-0 shadow-sm">
                        সক্রিয়
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-emerald-400 font-medium mt-0.5">
                    {t.subtitle} · {getTournamentFormatLabel(t.format)} ·{' '}
                    {getTournamentStructureLabel(t.tournamentStructure)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    মাঠ: <strong className="text-slate-300">{t.defaultVenue}</strong> · দল: {num(t.teams.length)}টি · ম্যাচ: {num(t.matches.length)}টি
                    {isCr && t.cricketRules && (
                      <span className="text-amber-300">
                        {' '}· {getCricketPitchLabel(t.cricketRules.pitchType)} ({num(t.cricketRules.oversPerInnings)} ওভার)
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isActive && (
                    <button
                      onClick={() => setActiveTournamentId(t.id)}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition flex items-center gap-1 shadow"
                    >
                      <span>সক্রিয় করুন</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => handleStartEdit(t)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-300 hover:text-white bg-slate-800 rounded-xl"
                    title="সম্পাদনা"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {tournaments.length > 1 && (
                    confirmDeleteId === t.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            deleteTournament(t.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold"
                        >
                          নিশ্চিত?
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
                        onClick={() => setConfirmDeleteId(t.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-red-400 hover:text-red-300 bg-red-950/60 rounded-xl"
                        title="মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Tournament Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-emerald-500/40 p-5 shadow-2xl text-slate-100 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <span>{editingId ? 'টুর্নামেন্ট তথ্য সম্পাদনা' : 'নতুন টুর্নামেন্ট তৈরি করুন'}</span>
              </h3>
              <button onClick={resetForm} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {/* Sport Type Switcher */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  খেলার ধরন (Sport Type):
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'cricket', label: '🏏 ক্রিকেট (Short / Full Pitch)' },
                      { id: 'football', label: '⚽ ফুটবল (Football)' },
                    ] as const
                  ).map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setSportType(sp.id)}
                      className={`min-h-[44px] rounded-xl text-xs font-bold border transition ${
                        sportType === sp.id
                          ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  টুর্নামেন্টের পূর্ণ নাম:
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    sportType === 'cricket'
                      ? 'যেমন: আফসায়াল শর্টপিচ ক্রিকেট কাপ ২০২৬'
                      : 'যেমন: আখরকান্দা প্রিমিয়ার লিগ ২০২৬'
                  }
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs sm:text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  সাবটাইটেল / আসর:
                </label>
                <input
                  type="text"
                  placeholder="যেমন: ৮ দলীয় নকআউট চ্যাম্পিয়নশিপ"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                />
              </div>

              {/* Format & Structure */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    টুর্নামেন্ট দল সংখ্যা (Format):
                  </label>
                  <select
                    value={format}
                    onChange={(e) => handleFormatChange(e.target.value as TournamentFormat)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-2.5 text-xs text-white"
                  >
                    <option value="friendly">প্রীতি ম্যাচ (২ দল)</option>
                    <option value="4_teams">৪ দলের টুর্নামেন্ট</option>
                    <option value="6_teams">৬ দলের টুর্নামেন্ট</option>
                    <option value="8_teams">৮ দলের টুর্নামেন্ট</option>
                    <option value="16_teams">১৬ দলের টুর্নামেন্ট</option>
                    <option value="custom_group_knockout">কাস্টম গ্রুপ ও নকআউট</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    খেলার ধাপ / পদ্ধতি (Structure):
                  </label>
                  <select
                    value={structure}
                    onChange={(e) => setStructure(e.target.value as TournamentStructure)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-2.5 text-xs text-white"
                  >
                    {format === 'friendly' && <option value="friendly">একক প্রীতি ম্যাচ</option>}
                    {format === '4_teams' && (
                      <>
                        <option value="league_final">লিগ + ফাইনাল</option>
                        <option value="knockout">নকআউট (সেমিফাইনাল → ফাইনাল)</option>
                        <option value="round_robin">রাউন্ড-রবিন লিগ</option>
                      </>
                    )}
                    {format === '6_teams' && (
                      <>
                        <option value="group_knockout">২ গ্রুপ (৩ দল করে) → সেমি → ফাইনাল</option>
                        <option value="round_robin">রাউন্ড-রবিন লিগ</option>
                      </>
                    )}
                    {format === '8_teams' && (
                      <>
                        <option value="group_knockout">২ গ্রুপ (৪ দল করে) + নকআউট</option>
                        <option value="knockout">কোয়ার্টার → সেমি → ফাইনাল</option>
                      </>
                    )}
                    {format === '16_teams' && (
                      <>
                        <option value="group_knockout">৪ গ্রুপ (৪ দল করে) + নকআউট</option>
                        <option value="knockout">রাউন্ড অফ ১৬ → কোয়ার্টার → সেমি → ফাইনাল</option>
                      </>
                    )}
                    {format === 'custom_group_knockout' && (
                      <>
                        <option value="group_knockout">গ্রুপ পর্ব + নকআউট</option>
                        <option value="knockout">সরাসরি নকআউট</option>
                        <option value="round_robin">রাউন্ড-রবিন লিগ</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Cricket Rules vs Football Half Duration */}
              {sportType === 'cricket' ? (
                <div className="rounded-xl bg-[#051a14] border border-emerald-700/50 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300">🏏 ক্রিকেট পিচ ও ম্যাচ রুলস:</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['short_pitch', 'full_pitch'] as CricketPitchType[]).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => handlePitchChange(pt)}
                        className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                          cricketRules.pitchType === pt
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {pt === 'short_pitch' ? 'শর্টপিচ (Short Pitch)' : 'ফুল পিচ (Full Pitch)'}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">ওভার / ইনিংস</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={cricketRules.oversPerInnings}
                        onChange={(e) =>
                          setCricketRules({
                            ...cricketRules,
                            oversPerInnings: Math.max(1, parseInt(e.target.value, 10) || 8),
                          })
                        }
                        className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">প্লেয়ার / দল</label>
                      <input
                        type="number"
                        min={2}
                        max={15}
                        value={cricketRules.playersPerTeam}
                        onChange={(e) =>
                          setCricketRules({
                            ...cricketRules,
                            playersPerTeam: Math.max(2, parseInt(e.target.value, 10) || 8),
                          })
                        }
                        className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">বোলার ম্যাক্স ওভার</label>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={cricketRules.maxOversPerBowler}
                        onChange={(e) =>
                          setCricketRules({
                            ...cricketRules,
                            maxOversPerBowler: Math.max(1, parseInt(e.target.value, 10) || 2),
                          })
                        }
                        className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { key: 'extrasOnWideAndNoBall', label: 'Wide ও No-Ball অতিরিক্ত রান' },
                        { key: 'freeHitEnabled', label: 'ফ্রি-হিট (Free Hit)' },
                        { key: 'lbwEnabled', label: 'LBW আউট চালু' },
                        { key: 'lastManBatting', label: 'লাস্ট ম্যান ব্যাটিং' },
                      ] as const
                    ).map((tog) => (
                      <label
                        key={tog.key}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-medium text-slate-200 cursor-pointer"
                      >
                        <span>{tog.label}</span>
                        <input
                          type="checkbox"
                          checked={cricketRules[tog.key]}
                          onChange={(e) =>
                            setCricketRules({ ...cricketRules, [tog.key]: e.target.checked })
                          }
                          className="w-4 h-4 accent-emerald-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    প্রতি অর্ধের সময় (মিনিট):
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="45"
                    value={halfDuration}
                    onChange={(e) => setHalfDuration(parseInt(e.target.value, 10) || 25)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  ডিফল্ট ভেন্যু / মাঠের নাম:
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: আখরকান্দা হাই স্কুল মাঠ"
                  value={defaultVenue}
                  onChange={(e) => setDefaultVenue(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    চ্যাম্পিয়ন পুরস্কার:
                  </label>
                  <input
                    type="text"
                    value={championPrize}
                    onChange={(e) => setChampionPrize(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    রানার্স-আপ পুরস্কার:
                  </label>
                  <input
                    type="text"
                    value={runnerUpPrize}
                    onChange={(e) => setRunnerUpPrize(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  আয়োজক ও পরিচালনা কমিটি নোট:
                </label>
                <input
                  type="text"
                  value={committeeNote}
                  onChange={(e) => setCommitteeNote(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-xl px-3 text-xs text-white"
                />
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
                  className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  {editingId ? 'আপডেট করুন' : 'তৈরি করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
