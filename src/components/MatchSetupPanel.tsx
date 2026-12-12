import { Check, Pencil, Play, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  DEFAULT_FACTION_NAMES,
  DIFFICULTIES,
  FAIRIES_ROSTER,
  STADIUMS,
  WITCHES_ROSTER,
  getCharacterById,
  getCharacterDisplayName,
  getFactionDisplayName,
  getStadiumById,
  getStadiumDisplayName,
} from '../data/gameData';
import type { Faction, StadiumId, TeamCustomization } from '../types/game';
import { CharacterSpriteCanvas } from './CharacterSpriteCanvas';
import { PWAInstallButton } from './PWAInstallButton';

interface MatchSetupPanelProps {
  config: TeamCustomization;
  onChange: (next: TeamCustomization) => void;
  onStartMatch: () => void;
}

export function MatchSetupPanel({
  config,
  onChange,
  onStartMatch,
}: MatchSetupPanelProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [charNameDraft, setCharNameDraft] = useState('');
  const [editingStadiumId, setEditingStadiumId] = useState<StadiumId | null>(null);
  const [stadiumNameDraft, setStadiumNameDraft] = useState('');

  const roster = config.faction === 'fairies' ? FAIRIES_ROSTER : WITCHES_ROSTER;
  const activeStadium = getStadiumById(config.stadiumId);
  const activeStadiumName = getStadiumDisplayName(config.stadiumId, config.customStadiumNames);
  const activeCaptain = getCharacterById(config.captainId);
  const activeCaptainName = getCharacterDisplayName(
    activeCaptain.id,
    config.customCharacterNames,
  );
  const fairiesLabel = getFactionDisplayName('fairies', config.customFactionNames);
  const witchesLabel = getFactionDisplayName('witches', config.customFactionNames);

  const handleFactionSwitch = (faction: Faction) => {
    if (faction === config.faction) return;
    setEditingCharId(null);
    if (faction === 'fairies') {
      const ids =
        config.teamSize === 6
          ? FAIRIES_ROSTER.map((c) => c.id)
          : ['bluma', 'estelle', 'alya'];
      onChange({
        ...config,
        faction: 'fairies',
        captainId: 'bluma',
        squadIds: ids,
        kitPrimary: '#ec4899',
        kitSecondary: '#fde047',
        wingStyle: 'iridescent',
      });
    } else {
      const ids =
        config.teamSize === 6
          ? WITCHES_ROSTER.map((c) => c.id)
          : ['ixia', 'darcia', 'stormia'];
      onChange({
        ...config,
        faction: 'witches',
        captainId: 'ixia',
        squadIds: ids,
        kitPrimary: '#7e22ce',
        kitSecondary: '#38bdf8',
        wingStyle: 'shadow',
      });
    }
  };

  const handleTeamSizeChange = (nextSize: 3 | 6) => {
    if (nextSize === config.teamSize) return;
    if (nextSize === 6) {
      const ordered = [
        config.captainId,
        ...roster.filter((c) => c.id !== config.captainId).map((c) => c.id),
      ].slice(0, 6);
      onChange({
        ...config,
        teamSize: 6,
        squadIds: ordered,
      });
    } else {
      const three = [
        config.captainId,
        ...roster.filter((c) => c.id !== config.captainId).slice(0, 2).map((c) => c.id),
      ];
      onChange({
        ...config,
        teamSize: 3,
        squadIds: three,
      });
    }
  };

  const handleSelectCharacter = (charId: string) => {
    if (config.teamSize === 6) {
      const nextSquad = [
        charId,
        ...roster.filter((c) => c.id !== charId).map((c) => c.id),
      ].slice(0, 6);
      onChange({
        ...config,
        captainId: charId,
        squadIds: nextSquad,
      });
      return;
    }
    const remaining = config.squadIds.filter((id) => id !== charId);
    const nextSquad = [
      charId,
      remaining[0] ?? roster.find((c) => c.id !== charId)?.id ?? charId,
      remaining[1] ?? roster.find((c) => c.id !== charId && c.id !== remaining[0])?.id ?? charId,
    ];
    onChange({
      ...config,
      captainId: charId,
      squadIds: nextSquad,
    });
  };

  const handleToggleTeammate = (charId: string) => {
    if (charId === config.captainId || config.teamSize === 6) return;
    if (config.squadIds.includes(charId)) {
      const fallback = roster.find((c) => !config.squadIds.includes(c.id));
      if (!fallback) return;
      const replaced = config.squadIds.map((id) => (id === charId ? fallback.id : id));
      onChange({ ...config, squadIds: replaced });
    } else {
      const nextSquad = [
        config.captainId,
        charId,
        config.squadIds[1] === config.captainId ? config.squadIds[2] : config.squadIds[1],
      ];
      onChange({ ...config, squadIds: nextSquad });
    }
  };

  const commitCharacterRename = (charId: string) => {
    const trimmed = charNameDraft.trim();
    const nextMap = { ...(config.customCharacterNames ?? {}) };
    if (trimmed) {
      nextMap[charId] = trimmed;
    } else {
      delete nextMap[charId];
    }
    onChange({ ...config, customCharacterNames: nextMap });
    setEditingCharId(null);
  };

  const commitStadiumRename = (stadiumId: StadiumId) => {
    const trimmed = stadiumNameDraft.trim();
    const nextMap = { ...(config.customStadiumNames ?? {}) };
    if (trimmed) {
      nextMap[stadiumId] = trimmed;
    } else {
      delete nextMap[stadiumId];
    }
    onChange({ ...config, customStadiumNames: nextMap });
    setEditingStadiumId(null);
  };

  return (
    <div className="space-y-10">
      {/* Hero Match Spotlight */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111328]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          {/* Left Copy & Launch CTA */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
            <div>
              <p className="text-xs font-medium text-pink-300">
                Magia Goal · Un videogioco sviluppato da Emma
              </p>
              <h1
                className="font-display mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Calcio 3D tra {fairiesLabel} e {witchesLabel}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
                Scegli partite a 3 o 6 giocatori per squadra, personalizza nomi, divise e sfere
                magiche e gioca su un grande campo con scorrimento orizzontale.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={onStartMatch}
                className="flex h-12 items-center gap-2.5 rounded-xl bg-pink-600 px-6 text-sm font-bold text-white shadow-lg shadow-pink-600/25 transition-colors hover:bg-pink-500"
              >
                <Play className="h-4 w-4 fill-current" />
                Scendi in Campo
              </button>

              <PWAInstallButton />

              <div className="text-xs text-slate-300">
                <span className="font-semibold text-white">{activeCaptainName}</span>
                <span className="mx-1.5 text-slate-500">·</span>
                <span>
                  {config.teamSize} vs {config.teamSize}
                </span>
                <span className="mx-1.5 text-slate-500">·</span>
                <span>{activeStadiumName}</span>
              </div>
            </div>
          </div>

          {/* Right Active Stadium Artwork */}
          <div className="relative min-h-[220px] bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 lg:col-span-6">
            {!failedImages[activeStadium.id] ? (
              <img
                src={activeStadium.previewImage}
                alt={activeStadiumName}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [activeStadium.id]: true }))
                }
                className="h-full w-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="flex h-full min-h-[220px] items-center justify-center p-6 text-center">
                <div>
                  <Sparkles className="mx-auto h-8 w-8 text-pink-400" />
                  <p className="mt-2 font-display text-lg font-bold text-white">
                    {activeStadiumName}
                  </p>
                </div>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111328] via-transparent to-transparent lg:bg-gradient-to-r" />
          </div>
        </div>
      </section>

      {/* Step 1: Faction & Captain / Squad Selection */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              01. Squadra e Capitano ({config.teamSize} contro {config.teamSize})
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {config.teamSize === 6
                ? 'Formazione completa a 6 giocatrici: tocca la matita su una carta per rinominare qualsiasi personaggio.'
                : 'Seleziona il capitano titolare, due compagne e rinomina liberamente i personaggi con la matita.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#111328] p-1">
              <button
                type="button"
                onClick={() => handleTeamSizeChange(3)}
                className={`h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  config.teamSize === 3
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                3 vs 3
              </button>
              <button
                type="button"
                onClick={() => handleTeamSizeChange(6)}
                className={`h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  config.teamSize === 6
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                6 vs 6
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#111328] p-1">
              <button
                type="button"
                onClick={() => handleFactionSwitch('fairies')}
                className={`h-10 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  config.faction === 'fairies'
                    ? 'bg-pink-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {fairiesLabel}
              </button>
              <button
                type="button"
                onClick={() => handleFactionSwitch('witches')}
                className={`h-10 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  config.faction === 'witches'
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {witchesLabel}
              </button>
            </div>
          </div>
        </div>

        {/* Editable Team Faction Names Bar */}
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-[#111328] p-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span>Nome Squadra Fate</span>
            <input
              type="text"
              maxLength={24}
              value={config.customFactionNames?.fairies ?? ''}
              placeholder={DEFAULT_FACTION_NAMES.fairies}
              onChange={(e) =>
                onChange({
                  ...config,
                  customFactionNames: {
                    ...(config.customFactionNames ?? {}),
                    fairies: e.target.value,
                  },
                })
              }
              className="h-10 rounded-lg border border-white/15 bg-[#080914] px-3 text-sm text-white outline-none focus:border-pink-500"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span>Nome Squadra Streghe</span>
            <input
              type="text"
              maxLength={24}
              value={config.customFactionNames?.witches ?? ''}
              placeholder={DEFAULT_FACTION_NAMES.witches}
              onChange={(e) =>
                onChange({
                  ...config,
                  customFactionNames: {
                    ...(config.customFactionNames ?? {}),
                    witches: e.target.value,
                  },
                })
              }
              className="h-10 rounded-lg border border-white/15 bg-[#080914] px-3 text-sm text-white outline-none focus:border-purple-500"
            />
          </label>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roster.map((char) => {
            const isCaptain = config.captainId === char.id;
            const inSquad = config.squadIds.includes(char.id);
            const displayName = getCharacterDisplayName(char.id, config.customCharacterNames);
            const isEditing = editingCharId === char.id;
            return (
              <div
                key={char.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                  isCaptain
                    ? 'border-pink-400 bg-[#171936]'
                    : inSquad
                    ? 'border-cyan-400/50 bg-[#131630]'
                    : 'border-white/10 bg-[#111328] hover:border-white/25'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="shrink-0 rounded-xl border border-white/10 bg-[#080914] p-1">
                    <CharacterSpriteCanvas
                      character={char}
                      kitPrimary={config.kitPrimary}
                      kitSecondary={config.kitSecondary}
                      wingStyle={config.wingStyle}
                      frameIdx={isCaptain ? 4 : 0}
                      size={76}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      {isEditing ? (
                        <div className="flex flex-1 items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={20}
                            autoFocus
                            value={charNameDraft}
                            onChange={(e) => setCharNameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitCharacterRename(char.id);
                              if (e.key === 'Escape') setEditingCharId(null);
                            }}
                            placeholder={char.name}
                            className="h-9 min-w-0 flex-1 rounded-lg border border-pink-400 bg-[#080914] px-2.5 text-sm font-semibold text-white outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => commitCharacterRename(char.id)}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pink-600 text-white hover:bg-pink-500"
                            aria-label="Salva nome"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex min-w-0 items-center gap-1.5">
                            <h3 className="font-display truncate text-lg font-bold text-white">
                              {displayName}
                            </h3>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCharId(char.id);
                                setCharNameDraft(displayName);
                              }}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                              aria-label={`Rinomina ${displayName}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="shrink-0 text-xs font-medium text-slate-400">
                            {char.role}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-pink-300">{char.powerName}</p>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {char.powerDesc}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <div className="font-mono-nums text-xs text-slate-300">
                    VEL {char.stats.speed} · TIR {char.stats.shot} · MAG {char.stats.magic}
                  </div>

                  <div className="flex items-center gap-2">
                    {!isCaptain && config.teamSize === 3 && (
                      <button
                        type="button"
                        onClick={() => handleToggleTeammate(char.id)}
                        className={`h-9 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                          inSquad
                            ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                            : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
                        }`}
                      >
                        {inSquad ? 'In Squadra' : 'Aggiungi'}
                      </button>
                    )}
                    {!isCaptain && config.teamSize === 6 && (
                      <span className="text-[11px] font-medium text-cyan-300">Titolare</span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSelectCharacter(char.id)}
                      className={`h-9 rounded-lg px-3 text-xs font-semibold transition-colors ${
                        isCaptain
                          ? 'bg-pink-600 text-white'
                          : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {isCaptain ? 'Capitano' : 'Scegli'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 2: Floating Stadium Scenarios */}
      <section>
        <div className="border-b border-white/10 pb-4">
          <h2 className="font-display text-xl font-bold text-white">
            02. Scenari e Stadi Fluttuanti
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Ogni arena fluttuante trasforma illuminazione, gravità della sfera e atmosfera 3D. Puoi anche rinominare gli stadi.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STADIUMS.map((stadium) => {
            const selected = config.stadiumId === stadium.id;
            const displayStadiumName = getStadiumDisplayName(
              stadium.id,
              config.customStadiumNames,
            );
            const isEditingStadium = editingStadiumId === stadium.id;
            return (
              <div
                key={stadium.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition-colors ${
                  selected
                    ? 'border-pink-400 bg-[#171936]'
                    : 'border-white/10 bg-[#111328] hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChange({ ...config, stadiumId: stadium.id })}
                  className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-indigo-950 to-slate-900 text-left"
                >
                  {!failedImages[stadium.id] ? (
                    <img
                      src={stadium.previewImage}
                      alt={displayStadiumName}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [stadium.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : null}
                  {selected && (
                    <div className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-pink-600 text-white shadow">
                      <Check className="h-4 w-4" />
                    </div>
                  )}
                </button>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-xs font-medium text-pink-300">{stadium.subtitle}</p>
                    {isEditingStadium ? (
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={28}
                          autoFocus
                          value={stadiumNameDraft}
                          onChange={(e) => setStadiumNameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitStadiumRename(stadium.id);
                            if (e.key === 'Escape') setEditingStadiumId(null);
                          }}
                          placeholder={stadium.name}
                          className="h-9 min-w-0 flex-1 rounded-lg border border-pink-400 bg-[#080914] px-2.5 text-sm font-semibold text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitStadiumRename(stadium.id)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pink-600 text-white hover:bg-pink-500"
                          aria-label="Salva nome stadio"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onChange({ ...config, stadiumId: stadium.id })}
                          className="font-display truncate text-left text-base font-bold text-white"
                        >
                          {displayStadiumName}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStadiumId(stadium.id);
                            setStadiumNameDraft(displayStadiumName);
                          }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                          aria-label={`Rinomina ${displayStadiumName}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {stadium.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onChange({ ...config, stadiumId: stadium.id })}
                    className="font-mono-nums mt-3 flex w-full items-center justify-between border-t border-white/10 pt-2.5 text-left text-[11px] text-slate-300"
                  >
                    <span>
                      Gravità {Math.round(stadium.gravityScale * 100)}% · Sfera{' '}
                      {Math.round(stadium.ballSpeedBonus * 100)}%
                    </span>
                    <span className={selected ? 'font-semibold text-pink-300' : 'text-slate-400'}>
                      {selected ? 'Selezionato' : 'Scegli'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 3: Match Rules & Difficulty */}
      <section className="rounded-2xl border border-white/10 bg-[#111328] p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-display text-base font-bold text-white">Livello IA Avversaria</h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => onChange({ ...config, difficulty: diff.id })}
                  className={`flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                    config.difficulty === diff.id
                      ? 'border-pink-400 bg-pink-500/15 text-white'
                      : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <span className="text-xs font-semibold">{diff.label}</span>
                  <span className="font-mono-nums text-[11px] text-amber-300">
                    x{diff.multiplier} pt
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-white">Durata Partita</h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {([90, 120, 180] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onChange({ ...config, durationSec: sec })}
                  className={`flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                    config.durationSec === sec
                      ? 'border-pink-400 bg-pink-500/15 text-white'
                      : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <span className="font-mono-nums">
                    {Math.floor(sec / 60)}:{(sec % 60).toString().padStart(2, '0')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#080914] p-4">
            <p className="text-xs font-semibold text-pink-300">In Attacco &amp; Volo delle Fate</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Muoviti con WASD / Frecce o joystick · Passa (J) · Tieni premuto{' '}
              <span className="font-semibold text-white">Tira (K)</span> per vedere e orientare la
              traiettoria · Con le Fate usa <span className="font-semibold text-sky-300">Salta/Volo (Spazio o V)</span> per superare le scivolate o volare · Magia (E).
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080914] p-4">
            <p className="text-xs font-semibold text-emerald-300">
              In Difesa · Come rubare palla (Scivolata)
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Premi <span className="font-semibold text-white">Scivolata (K o F)</span> vicino
              all’avversaria per eseguire un contrasto in scivolata e rubare palla, usa Scatto (Shift)
              o intercetta i palloni alti in volo.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
