import { Check, RotateCcw, Save } from 'lucide-react';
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

export function CustomizationPanel({
  config,
  onChange,
}: CustomizationPanelProps) {
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [previewFrame, setPreviewFrame] = useState(0);

  const captain = getCharacterById(config.captainId);
  const captainName = getCharacterDisplayName(captain.id, config.customCharacterNames);
  const factionName = getFactionDisplayName(config.faction, config.customFactionNames);

  const handleSave = () => {
    onChange({ ...config });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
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
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Live Sprite Preview Column */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#111328] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-white">Anteprima Divisa</h2>
                <p className="text-xs text-slate-400">
                  {captainName} · {factionName}
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                {[
                  { idx: 0, label: 'Posa' },
                  { idx: 1, label: 'Corsa' },
                  { idx: 3, label: 'Tiro' },
                  { idx: 4, label: 'Magia' },
                ].map((pose) => (
                  <button
                    key={pose.idx}
                    type="button"
                    onClick={() => setPreviewFrame(pose.idx)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      previewFrame === pose.idx
                        ? 'bg-pink-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {pose.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#080914] py-8">
              <CharacterSpriteCanvas
                character={captain}
                kitPrimary={config.kitPrimary}
                kitSecondary={config.kitSecondary}
                wingStyle={config.wingStyle}
                frameIdx={previewFrame}
                size={200}
              />
              <p className="mt-2 text-sm font-semibold text-white">{config.playerName}</p>
              <p className="text-xs text-slate-400">
                {captain.powerName} · {WING_STYLES.find((w) => w.id === config.wingStyle)?.label}
              </p>
            </div>
          </div>
        </div>

        {/* Customization Controls Column */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-white/10 bg-[#111328] p-6">
            <h3 className="font-display text-lg font-bold text-white">Nome Squadra in Campo</h3>

            <div className="mt-4">
              <label
                htmlFor="playerNameInput"
                className="block text-xs font-medium text-slate-300"
              >
                Nome visualizzato nelle statistiche locali (2–24 caratteri)
              </label>
              <input
                id="playerNameInput"
                type="text"
                maxLength={24}
                value={config.playerName}
                onChange={(e) => onChange({ ...config, playerName: e.target.value })}
                placeholder="Es. Squadra Solare"
                className="mt-2 h-11 w-full rounded-xl border border-white/15 bg-[#080914] px-4 text-sm text-white outline-none focus:border-pink-500"
              />
            </div>

            {/* Uniform Color Presets */}
            <div className="mt-6">
              <p className="text-xs font-medium text-slate-300">Colori Maglia e Scarpini</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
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
                      className={`flex h-11 items-center gap-2.5 rounded-xl border px-3 text-left text-xs font-medium transition-colors ${
                        selected
                          ? 'border-pink-400 bg-pink-500/15 text-white'
                          : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span className="flex shrink-0 items-center">
                        <span
                          className="h-4 w-4 rounded-l-sm"
                          style={{ backgroundColor: pal.primary }}
                        />
                        <span
                          className="h-4 w-4 rounded-r-sm"
                          style={{ backgroundColor: pal.secondary }}
                        />
                      </span>
                      <span className="truncate">{pal.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="flex h-11 items-center justify-between rounded-xl border border-white/10 bg-[#080914] px-3 text-xs text-slate-300">
                  <span>Colore Principale</span>
                  <input
                    type="color"
                    value={config.kitPrimary}
                    onChange={(e) => onChange({ ...config, kitPrimary: e.target.value })}
                    className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>
                <label className="flex h-11 items-center justify-between rounded-xl border border-white/10 bg-[#080914] px-3 text-xs text-slate-300">
                  <span>Colore Secondario</span>
                  <input
                    type="color"
                    value={config.kitSecondary}
                    onChange={(e) => onChange({ ...config, kitSecondary: e.target.value })}
                    className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>
              </div>
            </div>

            {/* Wing / Aura Style */}
            <div className="mt-6">
              <p className="text-xs font-medium text-slate-300">Stile Ali e Aura</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                {WING_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => onChange({ ...config, wingStyle: style.id })}
                    className={`flex h-11 items-center justify-between rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                      config.wingStyle === style.id
                        ? 'border-pink-400 bg-pink-500/15 text-white'
                        : 'border-white/10 bg-[#080914] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span>{style.label}</span>
                    {config.wingStyle === style.id && <Check className="h-4 w-4 text-pink-400" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Ball Skin */}
            <div className="mt-6">
              <p className="text-xs font-medium text-slate-300">Sfera Magica (Pallone)</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                {BALL_SKINS.map((ball) => (
                  <button
                    key={ball.id}
                    type="button"
                    onClick={() => onChange({ ...config, ballSkin: ball.id })}
                    className={`flex h-11 items-center gap-2.5 rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                      config.ballSkin === ball.id
                        ? 'border-pink-400 bg-pink-500/15 text-white'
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

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <p className="text-xs text-slate-400">
                Le preferenze restano salvate automaticamente su questo dispositivo.
              </p>
              <button
                type="button"
                onClick={handleSave}
                className="flex h-11 items-center gap-2 rounded-xl bg-pink-600 px-5 text-sm font-semibold text-white hover:bg-pink-500"
              >
                {savedFeedback ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                {savedFeedback ? 'Salvato' : 'Salva Preferenze'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full Custom Names Editor */}
      <section className="rounded-2xl border border-white/10 bg-[#111328] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Personalizza Nomi di Squadre, Giocatrici e Stadi
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Modifica liberamente qualsiasi nome mostrato in partita, nella scheda squadra e nei punteggi locali.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAllNames}
            className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Ripristina Predefiniti
          </button>
        </div>

        {/* Faction Names */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              className="h-11 rounded-xl border border-white/15 bg-[#080914] px-3.5 text-sm text-white outline-none focus:border-pink-500"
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
              className="h-11 rounded-xl border border-white/15 bg-[#080914] px-3.5 text-sm text-white outline-none focus:border-purple-500"
            />
          </label>
        </div>

        {/* Fairies & Witches Character Names */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold text-pink-300">
              Giocatrici — {getFactionDisplayName('fairies', config.customFactionNames)}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FAIRIES_ROSTER.map((char) => (
                <label key={char.id} className="flex flex-col gap-1 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: char.accentColor }}
                    />
                    {char.name} ({char.role})
                  </span>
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
                    className="h-10 rounded-xl border border-white/15 bg-[#080914] px-3 text-sm text-white outline-none focus:border-pink-500"
                  />
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-purple-300">
              Giocatrici — {getFactionDisplayName('witches', config.customFactionNames)}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {WITCHES_ROSTER.map((char) => (
                <label key={char.id} className="flex flex-col gap-1 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: char.accentColor }}
                    />
                    {char.name} ({char.role})
                  </span>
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
                    className="h-10 rounded-xl border border-white/15 bg-[#080914] px-3 text-sm text-white outline-none focus:border-purple-500"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Stadium Names */}
        <div className="mt-6 border-t border-white/10 pt-5">
          <p className="text-xs font-semibold text-cyan-300">Nomi degli Stadi Fluttuanti</p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STADIUMS.map((stadium) => (
              <label key={stadium.id} className="flex flex-col gap-1 text-xs text-slate-400">
                <span>{stadium.name}</span>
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
                  className="h-10 rounded-xl border border-white/15 bg-[#080914] px-3 text-sm text-white outline-none focus:border-cyan-500"
                />
              </label>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
