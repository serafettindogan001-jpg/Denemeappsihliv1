import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Megaphone,
  MessageSquareText,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import type {
  AnnouncementItem,
  CommunityPost,
  StoreProduct,
} from '../../types/sihli';
import { SafeImage } from '../ui/BrandMark';

type SearchScope = 'all' | 'announcements' | 'posts' | 'products';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  announcements: AnnouncementItem[];
  posts: CommunityPost[];
  blockedUsers?: string[];
  products: StoreProduct[];
  onSelectAnnouncement: (item: AnnouncementItem) => void;
  onSelectPost: () => void;
  onSelectProduct: () => void;
  onAddToCart: (product: StoreProduct) => void;
}

const QUICK_TERMS = ['Düğün', 'Cenaze', 'Kupa', 'Tişört', 'Muhasebe', 'Yayla'];

export function GlobalSearchModal({
  open,
  onClose,
  announcements,
  posts,
  blockedUsers = [],
  products,
  onSelectAnnouncement,
  onSelectPost,
  onSelectProduct,
  onAddToCart,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const normalizedQuery = query.trim().toLowerCase();

  const matchedAnnouncements = useMemo(() => {
    const published = announcements.filter((a) => a.published);
    if (!normalizedQuery) return published.slice(0, 3);
    return published.filter(
      (a) =>
        a.title.toLowerCase().includes(normalizedQuery) ||
        a.summary.toLowerCase().includes(normalizedQuery) ||
        a.location.toLowerCase().includes(normalizedQuery) ||
        (a.companyName?.toLowerCase().includes(normalizedQuery) ?? false)
    );
  }, [announcements, normalizedQuery]);

  const matchedPosts = useMemo(() => {
    const approved = posts.filter(
      (p) =>
        (!p.approvalStatus || p.approvalStatus === 'approved') &&
        !blockedUsers.includes(p.authorName)
    );
    if (!normalizedQuery) return approved.slice(0, 2);
    return approved.filter(
      (p) =>
        p.content.toLowerCase().includes(normalizedQuery) ||
        p.authorName.toLowerCase().includes(normalizedQuery) ||
        p.authorLocation.toLowerCase().includes(normalizedQuery)
    );
  }, [posts, blockedUsers, normalizedQuery]);

  const matchedProducts = useMemo(() => {
    if (!normalizedQuery) return products.slice(0, 3);
    return products.filter(
      (pr) =>
        pr.name.toLowerCase().includes(normalizedQuery) ||
        pr.category.toLowerCase().includes(normalizedQuery) ||
        pr.description.toLowerCase().includes(normalizedQuery)
    );
  }, [products, normalizedQuery]);

  if (!open) return null;

  const showAnnouncements = scope === 'all' || scope === 'announcements';
  const showPosts = scope === 'all' || scope === 'posts';
  const showProducts = scope === 'all' || scope === 'products';

  const totalCount =
    (showAnnouncements ? matchedAnnouncements.length : 0) +
    (showPosts ? matchedPosts.length : 0) +
    (showProducts ? matchedProducts.length : 0);

  const scopeTabs: { id: SearchScope; label: string; count: number }[] = [
    {
      id: 'all',
      label: 'Tümü',
      count: matchedAnnouncements.length + matchedPosts.length + matchedProducts.length,
    },
    { id: 'announcements', label: 'Duyurular', count: matchedAnnouncements.length },
    { id: 'posts', label: 'Paylaşımlar', count: matchedPosts.length },
    { id: 'products', label: 'Ürünler', count: matchedProducts.length },
  ];

  const categoryLabelMap: Record<AnnouncementItem['category'], string> = {
    cenaze: 'Cenaze & Taziye',
    dugun: 'Düğün & Nişan',
    etkinlik: 'Etkinlik',
    is: 'İş İlanı',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/50 backdrop-blur-xs px-2 py-4 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global Arama"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl h-[85vh] sm:h-auto sm:max-h-[84vh] bg-white dark:bg-[#191B20] rounded-3xl shadow-2xl border border-transparent dark:border-[#2A2D36] flex flex-col overflow-hidden">
        {/* Search Input Header */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-[#ECECEF] dark:border-[#2A2D36] space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Duyuru, topluluk paylaşımı veya ürün ara..."
                className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] text-sm text-[#202124] dark:text-[#F3F4F6] placeholder:text-[#85858B] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Aramayı temizle"
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer whitespace-nowrap shrink-0"
            >
              Vazgeç
            </button>
          </div>

          {/* Interactive Scope Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {scopeTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  scope === tab.id
                    ? 'bg-[#981F35] text-white'
                    : 'bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#ECECEF] dark:hover:bg-[#23262E]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    scope === tab.id ? 'text-white/80' : 'text-[#85858B] dark:text-[#A1A5B0]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {!normalizedQuery && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5">
              <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] shrink-0">Önerilen:</span>
              {QUICK_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="min-h-[30px] px-2.5 rounded-lg bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#ECECEF] dark:hover:bg-[#23262E] text-xs font-medium text-[#202124] dark:text-[#F3F4F6] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live Filtered Results */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] sm:pb-5">
          {totalCount === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                “{query}” için sonuç bulunamadı
              </p>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                Farklı bir anahtar kelime deneyin veya tüm kategorileri seçin.
              </p>
            </div>
          ) : (
            <>
              {/* Announcements Results */}
              {showAnnouncements && matchedAnnouncements.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-bold text-[#85858B] dark:text-[#A1A5B0] uppercase tracking-wider">
                      Duyurular
                    </h3>
                    <span className="font-mono text-[11px] text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                      {matchedAnnouncements.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36] border border-[#ECECEF] dark:border-[#2A2D36] rounded-2xl overflow-hidden">
                    {matchedAnnouncements.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectAnnouncement(item);
                        }}
                        className="w-full min-h-[56px] text-left px-3.5 py-3 bg-white dark:bg-[#191B20] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F] flex items-center justify-center shrink-0 mt-0.5">
                            <Megaphone className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] truncate mt-0.5">
                              {categoryLabelMap[item.category]} · {item.dateLabel} · {item.location}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Community Posts Results */}
              {showPosts && matchedPosts.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-bold text-[#85858B] dark:text-[#A1A5B0] uppercase tracking-wider">
                      Topluluk Paylaşımları
                    </h3>
                    <span className="font-mono text-[11px] text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                      {matchedPosts.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36] border border-[#ECECEF] dark:border-[#2A2D36] rounded-2xl overflow-hidden">
                    {matchedPosts.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectPost();
                        }}
                        className="w-full min-h-[56px] text-left px-3.5 py-3 bg-white dark:bg-[#191B20] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-[#25865B]/10 dark:bg-[#25865B]/20 text-[#25865B] dark:text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
                            <MessageSquareText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#202124] dark:text-[#F3F4F6] line-clamp-1">
                              {post.content}
                            </p>
                            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] truncate mt-0.5">
                              {post.authorName} · {post.authorLocation} · {post.createdAt}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Store Products Results */}
              {showProducts && matchedProducts.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-bold text-[#85858B] dark:text-[#A1A5B0] uppercase tracking-wider">
                      Mağaza Ürünleri
                    </h3>
                    <span className="font-mono text-[11px] text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                      {matchedProducts.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36] border border-[#ECECEF] dark:border-[#2A2D36] rounded-2xl overflow-hidden">
                    {matchedProducts.map((product) => (
                      <div
                        key={product.id}
                        className="px-3.5 py-3 bg-white dark:bg-[#191B20] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] transition-colors flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct();
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] shrink-0 flex items-center justify-center">
                            {product.image ? (
                              <SafeImage
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover"
                                fallbackTitle={product.name[0]}
                              />
                            ) : (
                              <ShoppingBag className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] truncate">
                              {product.name}
                            </p>
                            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] truncate mt-0.5">
                              {product.category} ·{' '}
                              <span className="font-mono font-semibold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                                {product.price} TL
                              </span>
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onAddToCart(product)}
                          className="min-h-[36px] px-3 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          Sepete Ekle
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
