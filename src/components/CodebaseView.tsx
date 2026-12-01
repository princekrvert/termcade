import { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, Download, FileCode2, Play, Search } from 'lucide-react';
import { GO_PROJECT_FILES, LAYER_ORDER } from '../data/goProjectFiles';
import { tokenizeGoLine } from '../lib/goHighlight';
import type { GoProjectFile } from '../lib/scaffoldGenerator';
import { MarkdownRenderer } from './MarkdownRenderer';

interface CodebaseViewProps {
  onOpenTerminal: () => void;
  onDownloadBash: () => void;
  onDownloadPowerShell: () => void;
}

export function CodebaseView({
  onOpenTerminal,
  onDownloadBash,
  onDownloadPowerShell,
}: CodebaseViewProps) {
  const [selectedPath, setSelectedPath] = useState<string>('README.md');
  const [readmeMode, setReadmeMode] = useState<'rendered' | 'raw'>('rendered');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GO_PROJECT_FILES;
    return GO_PROJECT_FILES.filter(
      (f) =>
        f.path.toLowerCase().includes(q) ||
        f.layer.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const activeFile: GoProjectFile = useMemo(() => {
    return (
      GO_PROJECT_FILES.find((f) => f.path === selectedPath) ??
      filteredFiles[0] ??
      GO_PROJECT_FILES[0]
    );
  }, [selectedPath, filteredFiles]);

  const isMarkdown = activeFile.language === 'markdown';
  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <section aria-labelledby="codebase-heading" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
        <div className="space-y-1.5">
          <h1
            id="codebase-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] text-balance"
          >
            Complete Go Source Code for TermCade
          </h1>
          <p className="text-sm text-[#4B5563]">
            github.com/princekrvert/termcade · {GO_PROJECT_FILES.length} files · Go 1.23 · Cobra · Bubble Tea · Lipgloss · Pure-Go SQLite
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenTerminal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Launch Live Terminal</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedPath('README.md');
              setReadmeMode('rendered');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#111827] bg-white hover:bg-[#F1F3F6] border border-[#D1D5DB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>README.md</span>
          </button>
          <button
            type="button"
            onClick={onDownloadBash}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#111827] bg-white hover:bg-[#F1F3F6] border border-[#D1D5DB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Bash (.sh)</span>
          </button>
          <button
            type="button"
            onClick={onDownloadPowerShell}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#111827] bg-white hover:bg-[#F1F3F6] border border-[#D1D5DB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>PowerShell (.ps1)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-6 items-start">
        <aside
          aria-label="Project files"
          className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden"
        >
          <div className="p-3 border-b border-[#E2E6EC]">
            <label htmlFor="file-search" className="sr-only">
              Filter project files
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="file-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter files (e.g. readme, snake)..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8F9FA] border border-[#E2E6EC] rounded-lg text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          <div className="max-h-[640px] overflow-y-auto term-scroll p-2 space-y-4">
            {filteredFiles.length === 0 ? (
              <div className="px-3 py-8 text-center text-sm text-[#6B7280]">
                No files match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              LAYER_ORDER.map((layer) => {
                const group = filteredFiles.filter((f) => f.layer === layer);
                if (group.length === 0) return null;
                return (
                  <div key={layer}>
                    <div className="px-2.5 pb-1.5 text-xs font-semibold text-[#6B7280]">
                      {layer}
                    </div>
                    <ul className="space-y-0.5">
                      {group.map((file) => {
                        const isSelected = file.path === activeFile.path;
                        const Icon = file.language === 'markdown' ? BookOpen : FileCode2;
                        return (
                          <li key={file.path}>
                            <button
                              type="button"
                              onClick={() => setSelectedPath(file.path)}
                              aria-current={isSelected ? 'true' : undefined}
                              className={`w-full text-left flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#0F766E]/10 text-[#0F766E] font-semibold'
                                  : 'text-[#374151] hover:bg-[#F3F4F6]'
                              }`}
                            >
                              <Icon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isSelected ? 'text-[#0F766E]' : 'text-[#9CA3AF]'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{file.path}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        <div className="border border-[#E2E6EC] rounded-xl overflow-hidden bg-white">
          <div className="px-4 sm:px-5 py-3.5 bg-[#161A22] border-b border-[#232833] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <span>{activeFile.layer}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{lines.length} lines</span>
              </div>
              <h2 className="font-mono text-sm sm:text-base font-semibold text-white truncate mt-0.5">
                {activeFile.path}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isMarkdown && (
                <div
                  className="flex items-center gap-0.5 p-0.5 bg-[#232833] rounded-lg"
                  role="tablist"
                  aria-label="README view mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={readmeMode === 'rendered'}
                    onClick={() => setReadmeMode('rendered')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      readmeMode === 'rendered'
                        ? 'bg-[#0F766E] text-white'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    Rendered
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={readmeMode === 'raw'}
                    onClick={() => setReadmeMode('raw')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      readmeMode === 'raw'
                        ? 'bg-[#0F766E] text-white'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    Raw
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#E5E7EB] bg-[#232833] hover:bg-[#2F3645] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy File</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="px-4 sm:px-5 py-2.5 bg-[#14171F] border-b border-[#232833] text-xs sm:text-sm text-[#CBD5E1]">
            {activeFile.summary}
          </div>

          {isMarkdown && readmeMode === 'rendered' ? (
            <div
              data-testid="readme-rendered"
              className="max-h-[600px] overflow-y-auto term-scroll bg-white"
            >
              <MarkdownRenderer markdown={activeFile.content} />
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto term-scroll bg-[#111318] text-[#E5E7EB]">
              <pre className="p-4 sm:p-5 text-xs sm:text-[13px] leading-6 font-mono">
                <code>
                  {lines.map((line, index) => (
                    <div key={index} className="flex">
                      <span
                        aria-hidden="true"
                        className="select-none w-10 pr-4 text-right text-[#4B5563] tabular-nums shrink-0"
                      >
                        {index + 1}
                      </span>
                      <span className="whitespace-pre">
                        {tokenizeGoLine(line, activeFile.language).map((tok, tokIdx) => (
                          <span key={tokIdx} className={tok.className}>
                            {tok.text}
                          </span>
                        ))}
                      </span>
                    </div>
                  ))}
                </code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
