import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, RefreshCw, RotateCcw, Search, X } from 'lucide-react';
import {
  LanguageItem,
  POPULAR_LANGUAGE_CODES,
  applyGoogleTranslateLanguage,
  filterLanguages,
  getDefaultLanguageList,
  getLanguageMeta,
  getSavedPreferredLanguage,
  loadGoogleTranslateElement,
  mergeWithGoogleOptions,
  normalizeLanguageCode,
} from '../lib/googleTranslate';

function FlagBadge({
  flagCode,
  label,
  size = 'sm',
}: {
  flagCode: string | null;
  label: string;
  size?: 'sm' | 'md';
}) {
  const sizeClass =
    size === 'md'
      ? 'h-4 w-5 text-[11px]'
      : 'h-3.5 w-[18px] text-[10px]';

  if (!flagCode) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-[2px] border border-[#cbd5e1] bg-[#eef2f6] text-[#475569] ${sizeClass}`}
      >
        <Globe className="h-3 w-3" />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={`Bandera de ${label}`}
      className={`fi fi-${flagCode} shrink-0 overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgba(6,20,61,0.14)] ${sizeClass}`}
      style={{ backgroundSize: 'cover', backgroundPosition: 'center' }}
    />
  );
}

export function LanguageSwitcher() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState<string>(() =>
    getSavedPreferredLanguage()
  );
  const [languages, setLanguages] = useState<LanguageItem[]>(() =>
    getDefaultLanguageList()
  );
  const [engineState, setEngineState] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const [retryToken, setRetryToken] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Load Google Translate hidden widget and discover all available world languages
  useEffect(() => {
    setEngineState('loading');
    const cleanup = loadGoogleTranslateElement(
      (domOptions) => {
        const merged = mergeWithGoogleOptions(domOptions);
        setLanguages(merged);
        setEngineState('ready');
      },
      () => {
        setEngineState('error');
      }
    );
    return cleanup;
  }, [retryToken]);

  // Close on outside click or Escape key
  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    const focusTimer = window.setTimeout(() => {
      searchRef.current?.focus();
    }, 30);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  const activeItem = useMemo(() => {
    const normalized = normalizeLanguageCode(selectedCode);
    return (
      languages.find((l) => normalizeLanguageCode(l.code) === normalized) ||
      getLanguageMeta(normalized)
    );
  }, [languages, selectedCode]);

  const popularItems = useMemo(() => {
    const result: LanguageItem[] = [];
    for (const code of POPULAR_LANGUAGE_CODES) {
      const match = languages.find(
        (l) => normalizeLanguageCode(l.code) === code
      );
      if (match) result.push(match);
    }
    return result;
  }, [languages]);

  const filteredLanguages = useMemo(
    () => filterLanguages(languages, query),
    [languages, query]
  );

  const handleSelectLanguage = (item: LanguageItem) => {
    const normalized = normalizeLanguageCode(item.code);
    setSelectedCode(normalized);
    setFeedback(null);
    const result = applyGoogleTranslateLanguage(item.code);
    setOpen(false);
    setQuery('');

    if (result === 'queued') {
      setFeedback('Aplicando traducción en cuanto cargue Google...');
      window.setTimeout(() => setFeedback(null), 3000);
    }
  };

  const isTranslated = normalizeLanguageCode(selectedCode) !== 'es';

  return (
    <div
      ref={wrapperRef}
      translate="no"
      className="notranslate relative shrink-0"
    >
      <button
        type="button"
        data-testid="language-switcher-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Cambiar idioma de la web (actual: ${activeItem.label})`}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 text-[11px] font-bold shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
          isTranslated
            ? 'border-[#7dd3fc] bg-[#e0f2fe] text-[#0c4a6e] hover:bg-[#bae6fd]'
            : 'border-white/25 bg-white text-[#0f2342] hover:border-[#ff4d36]'
        }`}
      >
        <FlagBadge flagCode={activeItem.flagCode} label={activeItem.label} />
        <span className="max-w-[92px] truncate sm:max-w-[120px]">
          {isTranslated ? activeItem.label : 'Idioma'}
        </span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 text-[#475569] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {feedback && !open && (
        <div
          role="status"
          className="absolute right-0 top-9 z-50 whitespace-nowrap rounded-md border border-[#bae6fd] bg-[#f0f9ff] px-2.5 py-1 text-[11px] font-semibold text-[#0369a1] shadow-md"
        >
          {feedback}
        </div>
      )}

      {open && (
        <>
          {/* Mobile dimmed backdrop */}
          <div
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-[#06143d]/45 sm:hidden"
            onClick={() => setOpen(false)}
          />

          <div
            role="dialog"
            aria-label="Seleccionar idioma de la web"
            data-testid="language-switcher-panel"
            className="fixed inset-x-3 top-14 z-50 flex max-h-[82vh] flex-col overflow-hidden rounded-xl border border-[#cbd5e1] bg-white text-[#0f2342] shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-9 sm:max-h-[76vh] sm:w-[min(94vw,860px)]"
          >
            {/* Panel header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] bg-[#06143d] px-3.5 py-2.5 text-white">
              <div className="flex min-w-0 items-center gap-2">
                <Globe className="h-4 w-4 shrink-0 text-[#38bdf8]" aria-hidden="true" />
                <span className="truncate text-xs font-extrabold sm:text-sm">
                  Seleccionar idioma
                </span>
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-[#e2e8f0] tabular-nums">
                  {languages.length} idiomas
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {isTranslated && (
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage(getLanguageMeta('es'))}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 text-[11px] font-bold text-white transition-colors hover:bg-white/20"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Español (original)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar selector de idiomas"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#cbd5e1] transition-colors hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Search bar + engine status */}
            <div className="space-y-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  type="text"
                  role="searchbox"
                  data-testid="language-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar idioma (ej. inglés, árabe, catalán, chino, ruso, japonés...)"
                  className="h-9 w-full rounded-lg border border-[#cbd5e1] bg-white pl-8 pr-8 text-xs font-semibold text-[#06143d] placeholder:font-normal placeholder:text-[#64748b] focus:border-[#0073b7] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#64748b] hover:text-[#06143d]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {engineState === 'error' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#fcd34d] bg-[#fffbeb] px-2.5 py-1.5 text-[11px] font-semibold text-[#92400e]">
                  <span>
                    No se pudo cargar el traductor de Google en este momento (puede haber un bloqueador o corte de red).
                  </span>
                  <button
                    type="button"
                    onClick={() => setRetryToken((t) => t + 1)}
                    className="inline-flex h-6 items-center gap-1 rounded bg-[#d97706] px-2 text-[10px] font-bold text-white hover:bg-[#b45309]"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>Reintentar</span>
                  </button>
                </div>
              )}

              {engineState === 'loading' && (
                <p className="text-[11px] font-medium text-[#64748b]">
                  Conectando con el traductor de Google para sincronizar todos los idiomas disponibles...
                </p>
              )}

              {/* Popular quick-select strip when not searching */}
              {!query.trim() && popularItems.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-extrabold tracking-wide text-[#64748b] uppercase">
                    Idiomas más usados
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {popularItems.map((item) => {
                      const active =
                        normalizeLanguageCode(item.code) ===
                        normalizeLanguageCode(selectedCode);
                      return (
                        <button
                          key={`pop-${item.code}`}
                          type="button"
                          onClick={() => handleSelectLanguage(item)}
                          className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-bold transition-colors ${
                            active
                              ? 'border-[#0073b7] bg-[#e0f2fe] text-[#0c4a6e]'
                              : 'border-[#cbd5e1] bg-white text-[#0f2342] hover:border-[#0073b7] hover:bg-[#f0f9ff]'
                          }`}
                        >
                          <FlagBadge flagCode={item.flagCode} label={item.label} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Full world languages multi-column grid with flags */}
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2.5">
              {filteredLanguages.length === 0 ? (
                <div className="py-8 text-center text-xs font-semibold text-[#64748b]">
                  No se encontraron idiomas para «{query}».
                </div>
              ) : (
                <>
                  <p className="mb-2 px-1 text-[10px] font-extrabold tracking-wide text-[#64748b] uppercase">
                    {query.trim()
                      ? `Resultados (${filteredLanguages.length})`
                      : `Todos los idiomas (${filteredLanguages.length})`}
                  </p>
                  <div
                    role="listbox"
                    aria-label="Lista de todos los idiomas con bandera"
                    className="grid grid-cols-2 gap-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
                  >
                    {filteredLanguages.map((item) => {
                      const active =
                        normalizeLanguageCode(item.code) ===
                        normalizeLanguageCode(selectedCode);
                      return (
                        <button
                          key={item.code}
                          role="option"
                          aria-selected={active}
                          type="button"
                          data-lang-code={item.code}
                          onClick={() => handleSelectLanguage(item)}
                          className={`flex min-h-[32px] w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[12px] transition-colors ${
                            active
                              ? 'bg-[#e0f2fe] font-extrabold text-[#0c4a6e] ring-1 ring-[#0073b7]/40'
                              : 'font-medium text-[#0f2342] hover:bg-[#f1f5f9] hover:text-[#005a91]'
                          }`}
                        >
                          <FlagBadge flagCode={item.flagCode} label={item.label} />
                          <span className="min-w-0 flex-1 truncate">
                            {item.label}
                          </span>
                          {active && (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-[#0073b7]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2 text-[10px] font-medium text-[#64748b]">
              <span>
                Traducción automática de toda la web mediante Google Translate.
              </span>
              <span className="font-semibold text-[#475569]">
                Actual: {activeItem.label}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
