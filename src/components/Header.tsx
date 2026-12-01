import { Download } from 'lucide-react';

export type ActiveTab = 'codebase' | 'terminal' | 'setup' | 'roadmap';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onDownloadProject: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'codebase', label: 'Codebase' },
  { id: 'terminal', label: 'Live Terminal' },
  { id: 'setup', label: 'Setup & CLI' },
  { id: 'roadmap', label: 'Game Ideas' },
];

export function Header({ activeTab, onSelectTab, onDownloadProject }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 border-b border-[#E2E6EC]">
      <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3 sm:gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('codebase')}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-[#111827] hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] cursor-pointer"
        >
          termcade
        </button>

        <nav
          aria-label="Primary"
          className="flex items-center gap-3.5 sm:gap-7 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative py-4 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                  isActive
                    ? 'text-[#0F766E]'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0F766E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadProject}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-[#111827] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Download Project</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>
      </div>
    </header>
  );
}
