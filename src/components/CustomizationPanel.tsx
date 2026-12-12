import { ArrowLeft, ArrowRight, Check, RotateCcw, Save } from 'lucide-react';
import { useState } from 'react';
import {
  BALL_SKINS,
  DEFAULT_FACTION_NAMES,
  FAIRIES_ROSTER,
  KIT_PALETTES,
  STADIUMS,
  WING_STYLES,
  WITCHES_ROSTER,
  getCharacterById,
  getCharacterDisplayName,
  getFactionDisplayName,
} from '../data/gameData';
import type { TeamCustomization } from '../types/game';
import { CharacterSpriteCanvas } from './CharacterSpriteCanvas';

interface CustomizationPanelProps {
  config: TeamCustomization;
  onChange: (next: TeamCustomization) => void;
}

type CustomizeStep = 'kit' | 'gear' | 'names' | 'stadiums';
type NameGroup = 'factions' | 'fairies' | 'witches';

const STEPS: Array<{ id: CustomizeStep; num: string; label: string }> = [
  { id: 'kit', num: '01', label: 'Divisa' },
  { id: 'gear', num: '02', label: 'Ali e Sfera' },
  { id: 'names', num: '03', label: 'Squadre' },
  { id: 'stadiums', num: '04', label: 'Stadi' },
];

export function CustomizationPanel({ config, onChange }: CustomizationPanelProps) {
  const [step, setStep] = useState<CustomizeStep>('kit');
  const [nameGroup, setNameGroup] = useState<NameGroup>('factions');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [previewFrame, setPreviewFrame] = useState(0);

  const captain = getCharacterById(config.captainId);
  const captainName = getCharacterDisplayName(captain.id, config.customCharacterNames);
  const factionName = getFactionDisplayName(config.faction, config.customFactionNames);
  const stepIdx = STEPS.findIndex((s) => s.id === step);

  const handleSave = () => {
    onChange({ ...config });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1600);
  };

  const handleResetAllNames = () => {
    onChange({
      ...config,
      customFactionNames: {},
      customCharacterNames: {},
      customStadiumNames: {},
    });
  };

  return (
    <div className="mx-auto grid h-full w-full max-w-7xl grid-cols-12 gap-3 overflow-hidden px-4 py-3 sm:gap-5 sm:px-6 sm:py-4">
      {/* Left Fixed Live Preview Column (Zero Scroll) */}
      <div className="col-span-4 flex min-h-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#111328] p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display truncate text-sm font-bold text-white sm:text-base">
              {captainName}
            </h2>
            <p className="truncate text-[11px] text-slate-400">{factionName}</p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-white/5 p-0.5">
            {[
              { idx: 0, label: 'P' },
              { idx: 1, label: 'C' },
              { idx: 3, label: 'T' },
              { idx: 4, label: 'M' },
            ].map((pose) => (
              <button
                key={pose.idx}
                type="button"
                onClick={() => setPreviewFrame(pose.idx)}
                className={`h-7 w-7 rounded-md text-[11px] font-semibold transition-colors ${
                  previewFrame === pose.idx
                    ? 'bg-pink-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
                title={
                  pose.idx === 0
                    ? 'Posa'
                    : pose.idx === 1
                    ? 'Corsa'
                    : pose.idx === 3
                    ? 'Tiro'
                    : 'Magia'
                }
              >
                {pose.label}
              </button>
            ))}
          </div>
        </div>

        <div className="my-2 flex flex-1 min-h-0 flex-col items-center justify-center rounded-xl border border-white/10 bg-[#080914] p-2">
          <CharacterSpriteCanvas
            character={captain}
            kitPrimary={config.kitPrimary}
            kitSecondary={config.kitSecondary}
            wingStyle={config.wingStyle}
            frameIdx={previewFrame}
            size={128}
          />
          <p className="mt-1 truncate text-xs font-semibold text-white">{config.playerName}</p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-pink-600 text-xs font-bold text-white transition-colors hover:bg-pink-500"
        >
          {savedFeedback ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          <span>{savedFeedback ? 'Salvato' : 'Salva Preferenze'}</span>
        </button>
      </div>

      {/* Right Sequential Step Panel (Zero Scroll) */}
      <div className="col-span-8 flex min-h-0 flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#111328] p-3 sm:p-4">
        {/* Step Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-1">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`h-8 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  step === s.id
                    ? 'bg-pink-600 text-white'
                    : 'bg-white/5 text-slate-300 hover:text-white'
                }`}
              >
                <span className="font-mono-nums mr-1 text-[10px] opacity-75">{s.num}.</span>
                {s.label}
              </button>
            ))}
          </div>

          {(step === 'names' || step === 'stadiums') && (
            <button
              type="button"
              onClick={handleResetAllNames}
              className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Predefiniti</span>
            </button>
          )}
        </div>

        {/* Active Step Content */}
        <div className="flex flex-1 min-h-0 flex-col justify-center py-2.5">
          {/* STEP 1: DIVISA & COLORI */}
          {step === 'kit' && (
            <div className="flex flex-col gap-2.5 sm:gap-3.5">
              <div className="grid grid-cols-12 items-end gap-2.5">
                <label className="col-span-6 flex flex-col gap-1 text-[11px] font-medium text-slate-300">
                  <span>Nome Profilo Giocatore</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={config.playerName}
                    onChange={(e) => onChange({ ...config, playerName: e.target.value })}
                    placeholder="Es. Squadra Solare"
                    className="h-9 rounded-xl border border-white/15 bg-[#080914] px-3 text-xs text-white outline-none focus:border-pink-500 sm:h-10 sm:text-sm"
                  />
                </label>

                <label className="col-span-3 flex h-9 items-center justify-between rounded-xl border border-white/10 bg-[#080914] px-2.5 text-[11px] text-slate-300 sm:h-10">
                  <span className="truncate">Maglia</span>
                  <input
                    type="color"
                    value={config.kitPrimary}
                    onChange={(e) => onChange({ ...config, kitPrimary: e.target.value })}
                    className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>

                <label className="col-span-3 flex h-9 items-center justify-between rounded-xl border border-white/10 bg-[#080914] px-2.5 text-[11px] text-slate-300 sm:h-10">
                  <span className="truncate">Dettagli</span>
                  <input
                    type="color"
                    value={config.kitSecondary}
                    onChange={(e) => onChange({ ...config, kitSecondary: e.target.value })}
                    className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                  Palette Maglia Predefinite
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {KIT_PALETTES.map((pal) => {
                    const selected =
                      config.kitPrimary.toLowerCase() === pal.primary.toLowerCase() &&
                      config.kitSecondary.toLowerCase() === pal.secondary.toLowerCase();
                    return (
                      <button
                        key={pal.label}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...config,
                            kitPrimary: pal.primary,
                            kitSecondary: pal.secondary,
                          })
                        }
                        className={`flex h-10 items-center gap-2 rounded-xl border px-2.5 text-left text-xs font-medium transition-colors ${
                          selected
                            ? 'border-pink-400 bg-pink-500/18 text-white'
                            : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="flex shrink-0 items-center">
                          <span
                            className="h-3.5 w-3.5 rounded-l-xs"
                            style={{ backgroundColor: pal.primary }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-r-xs"
                            style={{ backgroundColor: pal.secondary }}
                          />
                        </span>
                        <span className="truncate">{pal.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: ALI & SFERA */}
          {step === 'gear' && (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-300">Stile Ali e Aura</p>
                <div className="grid grid-rows-4 gap-2">
                  {WING_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => onChange({ ...config, wingStyle: style.id })}
                      className={`flex h-10 items-center justify-between rounded-xl border px-3 text-xs font-medium transition-colors ${
                        config.wingStyle === style.id
                          ? 'border-pink-400 bg-pink-500/18 text-white'
                          : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span className="truncate">{style.label}</span>
                      {config.wingStyle === style.id && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-pink-400" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-300">Sfera Magica</p>
                <div className="grid grid-rows-4 gap-2">
                  {BALL_SKINS.map((ball) => (
                    <button
                      key={ball.id}
                      type="button"
                      onClick={() => onChange({ ...config, ballSkin: ball.id })}
                      className={`flex h-10 items-center gap-2.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                        config.ballSkin === ball.id
                          ? 'border-pink-400 bg-pink-500/18 text-white'
                          : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/40"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, ${ball.color}, ${ball.glow})`,
                        }}
                      />
                      <span className="truncate">{ball.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: NOMI FAZIONI & GIOCATRICI (Sub-Tabs -> Zero Scroll!) */}
          {step === 'names' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#080914] p-1 self-start">
                {(
                  [
                    { id: 'factions', label: 'Nomi Fazioni' },
                    { id: 'fairies', label: 'Giocatrici Fate' },
                    { id: 'witches', label: 'Giocatrici Streghe' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setNameGroup(g.id)}
                    className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                      nameGroup === g.id
                        ? 'bg-pink-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              {nameGroup === 'factions' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
                    <span>Nome Fazione Fate</span>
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
                      className="h-10 rounded-xl border border-white/15 bg-[#080914] px-3 text-sm text-white outline-none focus:border-pink-500"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
                    <span>Nome Fazione Streghe</span>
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
                      className="h-10 rounded-xl border border-white/15 bg-[#080914] px-3 text-sm text-white outline-none focus:border-purple-500"
                    />
                  </label>
                </div>
              )}

              {nameGroup === 'fairies' && (
                <div className="grid grid-cols-3 gap-2.5">
                  {FAIRIES_ROSTER.map((char) => (
                    <label key={char.id} className="flex flex-col gap-1 text-[11px] text-slate-400">
                      <span className="truncate">{char.name} ({char.role})</span>
                      <input
                        type="text"
                        maxLength={20}
                        value={config.customCharacterNames?.[char.id] ?? ''}
                        placeholder={char.name}
                        onChange={(e) =>
                          onChange({
                            ...config,
                            customCharacterNames: {
                              ...(config.customCharacterNames ?? {}),
                              [char.id]: e.target.value,
                            },
                          })
                        }
                        className="h-9 rounded-xl border border-white/15 bg-[#080914] px-2.5 text-xs text-white outline-none focus:border-pink-500"
                      />
                    </label>
                  ))}
                </div>
              )}

              {nameGroup === 'witches' && (
                <div className="grid grid-cols-3 gap-2.5">
                  {WITCHES_ROSTER.map((char) => (
                    <label key={char.id} className="flex flex-col gap-1 text-[11px] text-slate-400">
                      <span className="truncate">{char.name} ({char.role})</span>
                      <input
                        type="text"
                        maxLength={20}
                        value={config.customCharacterNames?.[char.id] ?? ''}
                        placeholder={char.name}
                        onChange={(e) =>
                          onChange({
                            ...config,
                            customCharacterNames: {
                              ...(config.customCharacterNames ?? {}),
                              [char.id]: e.target.value,
                            },
                          })
                        }
                        className="h-9 rounded-xl border border-white/15 bg-[#080914] px-2.5 text-xs text-white outline-none focus:border-purple-500"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: NOMI STADI (4x2 Compact Grid -> Zero Scroll!) */}
          {step === 'stadiums' && (
            <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
              {STADIUMS.map((stadium) => (
                <label
                  key={stadium.id}
                  className="flex flex-col gap-1 text-[10px] text-slate-400 sm:text-[11px]"
                >
                  <span className="truncate">{stadium.name}</span>
                  <input
                    type="text"
                    maxLength={28}
                    value={config.customStadiumNames?.[stadium.id] ?? ''}
                    placeholder={stadium.name}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        customStadiumNames: {
                          ...(config.customStadiumNames ?? {}),
                          [stadium.id]: e.target.value,
                        },
                      })
                    }
                    className="h-9 rounded-xl border border-white/15 bg-[#080914] px-2.5 text-xs text-white outline-none focus:border-cyan-500"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Sequential Prev / Next Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-white/10 pt-2.5">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStep(STEPS[stepIdx - 1].id)}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Indietro</span>
          </button>

          <span className="font-mono-nums text-[11px] text-slate-400">
            Passo {stepIdx + 1} di {STEPS.length}
          </span>

          <button
            type="button"
            disabled={stepIdx === STEPS.length - 1}
            onClick={() => setStep(STEPS[stepIdx + 1].id)}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-white/12 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-35"
          >
            <span>Avanti</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
