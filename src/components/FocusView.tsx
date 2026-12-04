import {
  ArrowRight,
  Clock,
  Headphones,
  Layers,
  Music,
  Pause,
  Play,
  Plus,
  Star,
  Timer,
  Trash2,
  VolumeX,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type {
  AppLang,
  FocusAudioPrefs,
  PomodoroPrefs,
  RoadmapModule,
} from '../content/types'
import { FOCUS_NOISES, focusAudio } from '../lib/audioEngine'

interface FocusViewProps {
  lang: AppLang
  currentModule?: RoadmapModule
  pomodoroCount: number
  audioPrefs: FocusAudioPrefs
  pomodoroPrefs: PomodoroPrefs
  onUpdateAudioPrefs: (patch: Partial<FocusAudioPrefs>) => void
  onUpdatePomodoroPrefs: (patch: Partial<PomodoroPrefs>) => void
  onOpenFloatingPomodoro: () => void
  onOpenModule: (moduleId: string) => void
}

function extractSpotifyPlaylistId(input: string): string | null {
  const clean = input.trim()
  const m = clean.match(/playlist\/([a-zA-Z0-9]+)/)
  if (m) return m[1]
  if (/^[a-zA-Z0-9]{20,26}$/.test(clean)) return clean
  return null
}

export function FocusView({
  lang,
  currentModule,
  pomodoroCount,
  audioPrefs,
  pomodoroPrefs,
  onUpdateAudioPrefs,
  onUpdatePomodoroPrefs,
  onOpenFloatingPomodoro,
  onOpenModule,
}: FocusViewProps) {
  const [engineState, setEngineState] = useState(() => focusAudio.getState())
  const [mixMode, setMixMode] = useState(false)
  const [sleepMin, setSleepMin] = useState<number | null>(null)
  const [playlistUrl, setPlaylistUrl] = useState('')
  const [playlistName, setPlaylistName] = useState('')
  const [playlistErr, setPlaylistErr] = useState<string | null>(null)

  useEffect(() => {
    return focusAudio.subscribe(() => setEngineState(focusAudio.getState()))
  }, [])

  const playNoise = (noiseId: string, slot: 'A' | 'B' = 'A') => {
    const activeId = slot === 'A' ? engineState.noiseA : engineState.noiseB
    if (activeId === noiseId) {
      focusAudio.stopChannel(slot)
      return
    }
    const vol = slot === 'A' ? audioPrefs.volumeA : audioPrefs.volumeB
    focusAudio.startChannel(slot, noiseId, vol)
    if (slot === 'A') onUpdateAudioPrefs({ lastNoiseA: noiseId })
    else onUpdateAudioPrefs({ lastNoiseB: noiseId })
  }

  const toggleFavorite = (noiseId: string) => {
    const exists = audioPrefs.favorites.includes(noiseId)
    const next = exists
      ? audioPrefs.favorites.filter((id) => id !== noiseId)
      : [...audioPrefs.favorites, noiseId]
    onUpdateAudioPrefs({ favorites: next })
  }

  const handleSavePlaylist = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedId = extractSpotifyPlaylistId(playlistUrl)
    if (!parsedId) {
      setPlaylistErr(
        lang === 'pt'
          ? 'Não encontrei um link de playlist do Spotify. Copie o link completo (ex.: https://open.spotify.com/playlist/...).'
          : 'Could not read a Spotify playlist link. Paste a full URL like https://open.spotify.com/playlist/...',
      )
      return
    }
    const label = playlistName.trim() || (lang === 'pt' ? 'Minha playlist' : 'My playlist')
    const next = [
      ...audioPrefs.savedPlaylists,
      { id: `custom-${Date.now()}`, name: label, playlistId: parsedId },
    ]
    onUpdateAudioPrefs({ savedPlaylists: next, activePlaylistId: parsedId })
    setPlaylistUrl('')
    setPlaylistName('')
    setPlaylistErr(null)
  }

  const removePlaylist = (id: string) => {
    const next = audioPrefs.savedPlaylists.filter((p) => p.id !== id)
    if (next.length === 0) return
    onUpdateAudioPrefs({
      savedPlaylists: next,
      activePlaylistId:
        next.some((p) => p.playlistId === audioPrefs.activePlaylistId)
          ? audioPrefs.activePlaylistId
          : next[0].playlistId,
    })
  }

  const sortedNoises = [...FOCUS_NOISES].sort((a, b) => {
    const af = audioPrefs.favorites.includes(a.id) ? 0 : 1
    const bf = audioPrefs.favorites.includes(b.id) ? 0 : 1
    return af - bf
  })

  const quickLastNoise = FOCUS_NOISES.find((n) => n.id === (audioPrefs.lastNoiseA ?? 'brown')) ?? FOCUS_NOISES[0]

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      {/* Header with ONE big primary button & always-visible Silence */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="meta-light text-xs text-[var(--accent-sage)]">
              {lang === 'pt'
                ? `Área de Foco · ${pomodoroCount} blocos concluídos · continua tocando ao mudar de tela`
                : `Focus Studio · ${pomodoroCount} blocks completed · keeps playing across screens`}
            </p>
            <h1 className="text-2xl sm:text-3xl mt-1">
              {lang === 'pt' ? 'Música e Ruídos para Focar' : 'Focus Music & Ambient Sounds'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* ONE primary big CTA */}
            <button
              type="button"
              onClick={onOpenFloatingPomodoro}
              className="btn-primary text-sm"
            >
              <Timer className="w-4 h-4" />
              <span>{lang === 'pt' ? 'Iniciar foco (Pomodoro)' : 'Start focus (Pomodoro)'}</span>
            </button>

            {/* Always-visible Silence button */}
            <button
              type="button"
              onClick={() => focusAudio.silenceAll()}
              className="btn-secondary text-sm"
            >
              <VolumeX className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>{lang === 'pt' ? 'Silêncio' : 'Silence'}</span>
            </button>
          </div>
        </div>

        {/* Quick 1-tap resume last sound + mix & sleep timer bar */}
        <div className="card-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl" aria-hidden="true">
              {quickLastNoise.icon}
            </span>
            <div>
              <p className="text-sm font-bold">
                {engineState.isPlaying
                  ? lang === 'pt'
                    ? 'Som tocando agora'
                    : 'Playing right now'
                  : lang === 'pt'
                    ? `Último som: ${quickLastNoise.namePt}`
                    : `Last sound: ${quickLastNoise.nameEn}`}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {engineState.noiseA
                  ? FOCUS_NOISES.find((n) => n.id === engineState.noiseA)?.[
                      lang === 'pt' ? 'namePt' : 'nameEn'
                    ]
                  : lang === 'pt'
                    ? 'Toque para ligar em 1 clique (funciona offline)'
                    : 'Tap to start in 1 click (works offline)'}
                {engineState.noiseB
                  ? ` + ${
                      FOCUS_NOISES.find((n) => n.id === engineState.noiseB)?.[
                        lang === 'pt' ? 'namePt' : 'nameEn'
                      ]
                    }`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => playNoise(quickLastNoise.id, 'A')}
              className={engineState.noiseA === quickLastNoise.id ? 'btn-sage text-xs' : 'btn-secondary text-xs'}
            >
              {engineState.noiseA === quickLastNoise.id ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>
                {engineState.noiseA === quickLastNoise.id
                  ? lang === 'pt'
                    ? 'Pausar'
                    : 'Pause'
                  : lang === 'pt'
                    ? 'Tocar agora'
                    : 'Play now'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMixMode((m) => !m)}
              className={mixMode ? 'btn-sage text-xs' : 'btn-secondary text-xs'}
              aria-pressed={mixMode}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{lang === 'pt' ? 'Misturar 2 sons' : 'Mix 2 sounds'}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Clock className="w-3.5 h-3.5" />
              <select
                aria-label={lang === 'pt' ? 'Desligar som sozinho' : 'Auto sleep timer'}
                value={sleepMin ?? ''}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : null
                  setSleepMin(val)
                  focusAudio.setSleepTimer(val)
                }}
                className="min-h-[38px] px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              >
                <option value="">{lang === 'pt' ? 'Timer: sem limite' : 'Timer: no limit'}</option>
                <option value="15">15 min</option>
                <option value="30">30 min</option>
                <option value="60">60 min</option>
              </select>
            </label>
          </div>
        </div>

        {/* Active channel volume sliders */}
        {(engineState.noiseA || engineState.noiseB) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {engineState.noiseA && (
              <div className="rounded-xl p-3 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-3">
                <span className="text-xs font-bold shrink-0">
                  {lang === 'pt' ? 'Som 1:' : 'Sound 1:'}{' '}
                  {FOCUS_NOISES.find((n) => n.id === engineState.noiseA)?.[
                    lang === 'pt' ? 'namePt' : 'nameEn'
                  ]}
                </span>
                <input
                  type="range"
                  aria-label="Volume do som 1"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={audioPrefs.volumeA}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    onUpdateAudioPrefs({ volumeA: v })
                    focusAudio.setVolume('A', v)
                  }}
                  className="flex-1 accent-[var(--accent-sage)]"
                />
              </div>
            )}
            {engineState.noiseB && (
              <div className="rounded-xl p-3 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-3">
                <span className="text-xs font-bold shrink-0">
                  {lang === 'pt' ? 'Som 2:' : 'Sound 2:'}{' '}
                  {FOCUS_NOISES.find((n) => n.id === engineState.noiseB)?.[
                    lang === 'pt' ? 'namePt' : 'nameEn'
                  ]}
                </span>
                <input
                  type="range"
                  aria-label="Volume do som 2"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={audioPrefs.volumeB}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    onUpdateAudioPrefs({ volumeB: v })
                    focusAudio.setVolume('B', v)
                  }}
                  className="flex-1 accent-[var(--accent-slate)]"
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* 11 Ready-Made Offline Noises Grid */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Headphones className="w-5 h-5 text-[var(--accent-sage)]" />
              <span>
                {lang === 'pt'
                  ? '11 Ruídos e Ambientes Prontos (Offline)'
                  : '11 Offline Focus Noises & Soundscapes'}
              </span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {mixMode
                ? lang === 'pt'
                  ? 'Modo mistura ligado: escolha 1 som principal e 1 segundo som (ex.: Chuva + Lareira ou Chuva + Spotify).'
                  : 'Mix mode active: pick a primary sound and a second layer (e.g. Rain + Fireplace or Rain + Spotify).'
                : lang === 'pt'
                  ? 'Todos sintetizados localmente via Web Audio API — funcionam sem internet e sem pausas.'
                  : 'All synthesized locally via Web Audio API — seamless offline playback.'}
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={pomodoroPrefs.autoStartNoise}
              onChange={(e) => onUpdatePomodoroPrefs({ autoStartNoise: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent-primary)]"
            />
            <span>
              {lang === 'pt'
                ? 'Começar som quando eu iniciar o foco'
                : 'Auto-start sound when focus begins'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sortedNoises.map((n) => {
            const isA = engineState.noiseA === n.id
            const isB = engineState.noiseB === n.id
            const isFav = audioPrefs.favorites.includes(n.id)
            return (
              <div
                key={n.id}
                className={`rounded-2xl p-4 border flex flex-col gap-2.5 transition-colors ${
                  isA || isB
                    ? 'bg-[var(--accent-sage-soft)]/70 border-[var(--accent-sage)]/50'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl" aria-hidden="true">
                      {n.icon}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {lang === 'pt' ? n.namePt : n.nameEn}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(n.id)}
                    className="px-2 py-1 rounded-lg text-xs inline-flex items-center gap-1 hover:bg-[var(--bg-surface)] cursor-pointer min-h-[32px]"
                    aria-pressed={isFav}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        isFav
                          ? 'fill-[var(--accent-ochre)] text-[var(--accent-ochre)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    />
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {isFav ? (lang === 'pt' ? 'Fav' : 'Fav') : lang === 'pt' ? 'Salvar' : 'Save'}
                    </span>
                  </button>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {lang === 'pt' ? n.whenPt : n.whenEn}
                </p>

                <p className="text-[10px] text-[var(--text-muted)]">
                  {lang === 'pt' ? n.licenseNotePt : n.licenseNoteEn}
                </p>

                <div className="flex flex-wrap gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    onClick={() => playNoise(n.id, 'A')}
                    className={isA ? 'btn-sage text-xs min-h-[38px] py-1.5 flex-1' : 'btn-secondary text-xs min-h-[38px] py-1.5 flex-1'}
                  >
                    {isA ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>
                      {isA
                        ? lang === 'pt'
                          ? 'Pausar'
                          : 'Pause'
                        : lang === 'pt'
                          ? 'Tocar'
                          : 'Play'}
                    </span>
                  </button>

                  {mixMode && (
                    <button
                      type="button"
                      onClick={() => playNoise(n.id, 'B')}
                      className={isB ? 'btn-sage text-xs min-h-[38px] py-1.5' : 'btn-ghost text-xs min-h-[38px] py-1.5'}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{isB ? (lang === 'pt' ? 'Tirar 2º' : 'Remove 2nd') : lang === 'pt' ? '+ Camada 2' : '+ Layer 2'}</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Spotify Embed Section (4 verified official playlists + custom saver) */}
      <section className="card p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Music className="w-5 h-5 text-[var(--accent-primary)]" />
            <span>{lang === 'pt' ? 'Playlists Lofi & Estudo (Spotify)' : 'Study & Lofi Playlists (Spotify)'}</span>
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {lang === 'pt'
              ? 'Para ouvir as músicas inteiras, entre na sua conta do Spotify neste navegador. (Todas as playlists abaixo foram verificadas em 2026-12-04.)'
              : 'To listen to full tracks, sign in to your Spotify account in this browser. (All preset playlists verified on 2026-12-04.)'}
          </p>
        </div>

        {/* Playlist chips */}
        <div className="flex flex-wrap gap-2">
          {audioPrefs.savedPlaylists.map((pl) => {
            const active = audioPrefs.activePlaylistId === pl.playlistId
            const isCustom = pl.id.startsWith('custom-')
            return (
              <div key={pl.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onUpdateAudioPrefs({ activePlaylistId: pl.playlistId })}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] cursor-pointer border transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {pl.name}
                </button>
                {isCustom && (
                  <button
                    type="button"
                    onClick={() => removePlaylist(pl.id)}
                    className="px-2 py-2 rounded-lg text-xs text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer min-h-[36px] inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'pt' ? 'Remover' : 'Remove'}</span>
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {/* Official Spotify Embed iframe (zero secret keys!) */}
        <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <iframe
            title="Player Spotify para estudos"
            src={`https://open.spotify.com/embed/playlist/${audioPrefs.activePlaylistId}?utm_source=generator`}
            width="100%"
            height="352"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            style={{ border: 0 }}
          />
        </div>

        {/* Paste your own Spotify playlist link */}
        <form onSubmit={handleSavePlaylist} className="card-subtle p-4 flex flex-col gap-3">
          <p className="text-xs font-bold text-[var(--text-primary)]">
            {lang === 'pt'
              ? 'Salvar uma playlist sua do Spotify'
              : 'Save your own Spotify playlist'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={playlistName}
              onChange={(e) => setPlaylistName(e.target.value)}
              placeholder={lang === 'pt' ? 'Apelido (ex.: Meu Lofi)' : 'Name (e.g. My Lofi)'}
              className="min-h-[42px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
            />
            <input
              type="url"
              required
              value={playlistUrl}
              onChange={(e) => {
                setPlaylistUrl(e.target.value)
                setPlaylistErr(null)
              }}
              placeholder="https://open.spotify.com/playlist/..."
              className="sm:col-span-2 min-h-[42px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
            />
          </div>
          {playlistErr && (
            <p className="text-xs font-medium text-[var(--accent-primary)]">{playlistErr}</p>
          )}
          <button type="submit" className="btn-secondary text-xs sm:text-sm self-start">
            <Plus className="w-4 h-4" />
            <span>{lang === 'pt' ? 'Salvar playlist favorita' : 'Save favorite playlist'}</span>
          </button>
        </form>
      </section>

      {/* Current mission quick bridge */}
      {currentModule && (
        <aside className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="meta-light text-[10px] text-[var(--text-muted)]">
              {lang === 'pt' ? 'Missão atual' : 'Current mission'}
            </span>
            <p className="text-sm font-bold mt-0.5">
              {currentModule.id}: {currentModule.titulo}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenModule(currentModule.id)}
            className="btn-secondary text-sm shrink-0"
          >
            <span>{lang === 'pt' ? 'Voltar para missão' : 'Open mission'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      )}
    </div>
  )
}
