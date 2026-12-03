import { useMemo, useState, type ReactNode } from 'react';
import { Layers, Search } from 'lucide-react';
import type {
  AnnouncementCategory,
  AnnouncementItem,
  EventApplication,
} from '../../types/sihli';
import { sortAnnouncementsNewestFirst } from '../../utils/text';
import { AnnouncementCard } from '../announcements/AnnouncementCard';
import {
  CommunityEventIcon,
  JobListingIcon,
  MourningRibbonIcon,
  WeddingRingsIcon,
} from '../ui/BrandMark';

interface AnnouncementsViewProps {
  announcements: AnnouncementItem[];
  eventApplications: EventApplication[];
  readAnnouncementIds?: string[];
  memberName: string;
  onSelectAnnouncement: (item: AnnouncementItem) => void;
}

type FilterOption = 'all' | AnnouncementCategory;

const FILTERS: { id: FilterOption; label: string; icon: ReactNode }[] = [
  { id: 'all', label: 'Tümü', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'cenaze', label: 'Cenaze', icon: <MourningRibbonIcon className="w-3.5 h-3.5" /> },
  { id: 'dugun', label: 'Düğün & Nişan', icon: <WeddingRingsIcon className="w-3.5 h-3.5" /> },
  { id: 'etkinlik', label: 'Etkinlikler', icon: <CommunityEventIcon className="w-3.5 h-3.5" /> },
  { id: 'is', label: 'İş İlanları', icon: <JobListingIcon className="w-3.5 h-3.5" /> },
];

export function AnnouncementsView({
  announcements,
  eventApplications,
  readAnnouncementIds = [],
  memberName,
  onSelectAnnouncement,
}: AnnouncementsViewProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortAnnouncementsNewestFirst(
      announcements
        .filter((item) => item.published && item.approvalStatus === 'approved')
        .filter((item) => (filter === 'all' ? true : item.category === filter))
        .filter((item) => {
          if (!q) return true;
          return (
            item.title.toLowerCase().includes(q) ||
            item.summary.toLowerCase().includes(q) ||
            (item.companyName?.toLowerCase().includes(q) ?? false) ||
            item.location.toLowerCase().includes(q)
          );
        })
    );
  }, [announcements, filter, query]);

  const totalPublished = useMemo(
    () => announcements.filter((item) => item.published && item.approvalStatus === 'approved'),
    [announcements]
  );
  const unreadPublishedCount = useMemo(
    () => totalPublished.filter((item) => !readAnnouncementIds.includes(item.id)).length,
    [totalPublished, readAnnouncementIds]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#202124] dark:text-[#F3F4F6]">Duyurular</h2>
            <span
              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold tabular-nums ${
                unreadPublishedCount > 0
                  ? 'bg-[#981F35]/10 text-[#981F35] dark:bg-[#981F35]/20 dark:text-[#E56B7F]'
                  : 'bg-[#25865B]/10 text-[#25865B] dark:text-[#4ADE80]'
              }`}
            >
              {unreadPublishedCount > 0 ? `${unreadPublishedCount} okunmamış` : 'Tümü okundu'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
            Cenaze, düğün, köy etkinlikleri ve güncel iş ilanları
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Duyuru veya şirket ara..."
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-xs sm:text-sm text-[#202124] dark:text-[#F3F4F6] placeholder:text-[#85858B] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
          />
        </div>
      </div>

      {/* Interactive Category Segmented Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {FILTERS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.id
                ? 'bg-[#981F35] text-white'
                : 'bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-10 text-center space-y-2">
          <p className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
            Eşleşen duyuru bulunamadı
          </p>
          <p className="text-sm text-[#85858B] dark:text-[#A1A5B0]">
            Arama terimini değiştirerek veya tüm kategorileri seçerek yeniden deneyin.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-2 min-h-[40px] px-4 rounded-xl bg-[#F7F7F5] dark:bg-[#23262E] text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] cursor-pointer"
          >
            Filtreleri Temizle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((item) => {
            const approvedCount = eventApplications.filter(
              (a) => a.eventId === item.id && a.status === 'approved'
            ).length;
            const myApp = eventApplications.find(
              (a) =>
                a.eventId === item.id &&
                a.applicantName.toLowerCase() === memberName.toLowerCase()
            );
            const isRead = readAnnouncementIds.includes(item.id);
            return (
              <AnnouncementCard
                key={item.id}
                item={item}
                approvedCount={approvedCount}
                myApplication={myApp}
                isRead={isRead}
                onSelect={onSelectAnnouncement}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
