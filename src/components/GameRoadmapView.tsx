import { useMemo, useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';
import { CLASSIC_GAME_IDEAS, type GameIdea } from '../data/gameIdeas';

type GenreFilter = 'All' | GameIdea['genre'];

export function GameRoadmapView() {
  const [genre, setGenre] = useState<GenreFilter>('All');
  const [expandedId, setExpandedId] = useState<string>('2048');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleIdeas = useMemo(() => {
    if (genre === 'All') return CLASSIC_GAME_IDEAS;
    return CLASSIC_GAME_IDEAS.filter((g) => g.genre === genre);
  }, [genre]);

  const handleCopy = async (id: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section aria-labelledby="roadmap-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
        <div className="space-y-1.5">
          <h1
            id="roadmap-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] text-balance"
          >
            Classic Terminal Games to Add Next
          </h1>
          <p className="text-sm text-[#4B5563]">
            Pluggable registry architecture · Add a package under internal/games/ and register one factory in registry.go
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E9ECEF] rounded-lg w-fit shrink-0" role="tablist" aria-label="Filter game ideas by genre">
          {(['All', 'Arcade', 'Puzzle', 'RPG & Strategy'] as const).map((tab) => {
            const active = genre === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setGenre(tab)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleIdeas.map((idea) => {
          const isExpanded = expandedId === idea.id;
          return (
            <article
              key={idea.id}
              className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#111827]">
                      {idea.name}
                    </h2>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {idea.genre} · Termux fit: {idea.termuxFit} · {idea.complexity}
                    </p>
                  </div>
                  <code className="font-mono text-xs text-[#0F766E] whitespace-nowrap shrink-0">
                    {idea.cliCommand}
                  </code>
                </div>

                <p className="text-sm text-[#374151] leading-relaxed">{idea.summary}</p>

                <dl className="space-y-2 pt-1 text-xs sm:text-sm">
                  <div>
                    <dt className="font-semibold text-[#111827] inline">Core mechanics: </dt>
                    <dd className="text-[#4B5563] inline">{idea.mechanics}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#111827] inline">Bubble Tea / Lipgloss: </dt>
                    <dd className="text-[#4B5563] inline">{idea.bubbleTeaHooks}</dd>
                  </div>
                </dl>
              </div>

              <div className="pt-3 border-t border-[#E2E6EC] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedId(isExpanded ? '' : idea.id)}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F766E] hover:text-[#115E59] cursor-pointer"
                  >
                    <Code2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{isExpanded ? 'Hide Registry Snippet' : 'Preview Registry Snippet'}</span>
                  </button>

                  {isExpanded && (
                    <button
                      type="button"
                      onClick={() => handleCopy(idea.id, idea.registrySnippet)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer"
                    >
                      {copiedId === idea.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Go</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <pre className="p-3.5 rounded-lg bg-[#111318] text-[#E2E8F0] font-mono text-xs leading-relaxed overflow-x-auto term-scroll">
                    <code>{idea.registrySnippet}</code>
                  </pre>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
