import { useEffect, useState, type FormEvent } from 'react';
import {
  Banknote,
  Bell,
  BellOff,
  Building2,
  Check,
  Copy,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppNotification,
  BankTransferConfig,
  CartItem,
  NavTab,
  PaymentMethod,
  ServicePanelTab,
} from '../../types/sihli';
import { ASSOCIATION_BANK_INFO } from '../../data/sihliData';

export function CartModal({
  open,
  items,
  bankTransferInfo,
  defaultVillageAddress,
  defaultAdanaAddress,
  onClose,
  onUpdateQty,
  onClearCart,
  onCheckout,
}: {
  open: boolean;
  items: CartItem[];
  bankTransferInfo?: BankTransferConfig;
  defaultVillageAddress?: string;
  defaultAdanaAddress?: string;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number, selectedSize?: string) => void;
  onClearCart: () => void;
  onCheckout: (payload: {
    paymentMethod: PaymentMethod;
    deliveryLocation: string;
    transferReference?: string;
  }) => void;
}) {
  const bankInfo = bankTransferInfo || ASSOCIATION_BANK_INFO;
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Havale / EFT');
  const [deliveryPreset, setDeliveryPreset] = useState<
    'adana' | 'village' | 'association' | 'custom'
  >('adana');
  const [deliveryLocation, setDeliveryLocation] = useState(
    defaultAdanaAddress || 'Seyhan / Adana'
  );
  const [transferReference, setTransferReference] = useState('');
  const [ibanCopied, setIbanCopied] = useState(false);
  const [confirmCancelCart, setConfirmCancelCart] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmCancelCart(false);
    if (deliveryPreset === 'adana' && defaultAdanaAddress) {
      setDeliveryLocation(defaultAdanaAddress);
    }
  }, [open, deliveryPreset, defaultAdanaAddress]);

  if (!open) return null;

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const selectPreset = (preset: 'adana' | 'village' | 'association' | 'custom') => {
    setDeliveryPreset(preset);
    setError('');
    if (preset === 'adana') {
      setDeliveryLocation(defaultAdanaAddress || 'Seyhan / Adana');
    } else if (preset === 'village') {
      setDeliveryLocation(defaultVillageAddress || 'Şıhlı Köyü Merkez');
    } else if (preset === 'association') {
      setDeliveryLocation('Dernek Merkezi Elden Teslim (Şıhlı Kültür Konağı)');
    } else {
      setDeliveryLocation('');
    }
  };

  const handleCopyIban = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(bankInfo.iban).catch(() => {});
    }
    setIbanCopied(true);
    window.setTimeout(() => setIbanCopied(false), 2000);
  };

  const handleSubmitOrder = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!deliveryLocation.trim()) {
      setError('Lütfen ürünlerin gönderileceği teslimat yerini belirtin.');
      return;
    }
    if (paymentMethod === 'Havale / EFT' && !transferReference.trim()) {
      setError('Havale / EFT işlemi için gönderen ad soyad veya dekont notu giriniz.');
      return;
    }
    onCheckout({
      paymentMethod,
      deliveryLocation: deliveryLocation.trim(),
      transferReference:
        paymentMethod === 'Havale / EFT' ? transferReference.trim() : undefined,
    });
    setTransferReference('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg max-h-[88vh] bg-white dark:bg-[#191B20] rounded-t-3xl sm:rounded-3xl shadow-xl border border-transparent dark:border-[#2A2D36] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#981F35] dark:text-[#E56B7F]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Sepetim & Ödeme
              </h3>
              {totalItems > 0 && (
                <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
                  {totalItems} ürün · Toplam {total} TL
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {items.length === 0 ? (
              <p className="text-sm text-[#85858B] dark:text-[#A1A5B0] text-center py-8">
                Sepetinizde henüz ürün bulunmuyor.
              </p>
            ) : (
              <>
                {/* Sepet Ürünleri */}
                <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
                  {items.map(({ product, quantity, selectedSize }) => (
                    <div
                      key={`${product.id}-${selectedSize || 'std'}`}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <p className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] break-words leading-snug">
                            {product.name}
                          </p>
                          {selectedSize && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#F7F7F5] dark:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] font-mono text-[10px] font-bold text-[#981F35] dark:text-[#E56B7F] shrink-0">
                              Beden: {selectedSize}
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-xs text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                          {product.price} TL × {quantity} = {product.price * quantity} TL
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1, selectedSize)}
                          aria-label="Azalt"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                        >
                          {quantity === 1 ? (
                            <Trash2 className="w-3.5 h-3.5 text-[#C9364B]" />
                          ) : (
                            <Minus className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1, selectedSize)}
                          aria-label="Artır"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 1. Ödeme Yöntemi Seçimi */}
                <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2.5">
                  <p className="font-display text-xs font-bold uppercase tracking-wider text-[#85858B] dark:text-[#A1A5B0]">
                    1. Ödeme Yöntemi
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('Havale / EFT');
                        setError('');
                      }}
                      className={`min-h-[48px] px-3 rounded-xl border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'Havale / EFT'
                          ? 'border-[#981F35] bg-[#981F35]/8 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#F3F4F6]'
                          : 'border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#23262E] text-[#202124] dark:text-[#D1D5DB]'
                      }`}
                    >
                      <Building2 className="w-4 h-4 shrink-0 text-[#981F35] dark:text-[#E56B7F]" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold">Havale / EFT</p>
                        <p className="text-[10px] opacity-75">Dernek IBAN’ına</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('Elden Nakit Ödeme');
                        setError('');
                      }}
                      className={`min-h-[48px] px-3 rounded-xl border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'Elden Nakit Ödeme'
                          ? 'border-[#25865B] bg-[#25865B]/8 dark:bg-[#25865B]/20 text-[#25865B] dark:text-[#F3F4F6]'
                          : 'border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#23262E] text-[#202124] dark:text-[#D1D5DB]'
                      }`}
                    >
                      <Banknote className="w-4 h-4 shrink-0 text-[#25865B] dark:text-[#4ADE80]" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold">Elden Nakit</p>
                        <p className="text-[10px] opacity-75">Teslimatta ödeme</p>
                      </div>
                    </button>
                  </div>

                  {paymentMethod === 'Havale / EFT' ? (
                    <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2.5">
                      <div className="space-y-2">
                        <div>
                          <p className="text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
                            {bankInfo.bankName}
                            {bankInfo.branch ? ` · ${bankInfo.branch}` : ''}
                          </p>
                          <p className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6] break-words leading-snug mt-0.5">
                            {bankInfo.accountHolder}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <p className="font-mono text-xs font-bold text-[#981F35] dark:text-[#E56B7F] tabular-nums break-all">
                            {bankInfo.iban}
                          </p>
                          <button
                            type="button"
                            onClick={handleCopyIban}
                            className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[11px] font-semibold text-[#202124] dark:text-[#F3F4F6] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            {ibanCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#25865B]" />
                                <span>Kopyalandı</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>IBAN Kopyala</span>
                              </>
                            )}
                          </button>
                        </div>
                        {bankInfo.note && (
                          <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0]">
                            {bankInfo.note}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                          Gönderen Ad Soyad / Dekont Notu
                        </label>
                        <input
                          type="text"
                          value={transferReference}
                          onChange={(e) => setTransferReference(e.target.value)}
                          placeholder="Örn: Mehmet Yılmaz · Ziraat FAST"
                          className="w-full min-h-[38px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 text-xs text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                        />
                      </div>

                      <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] leading-relaxed">
                        Havale / EFT ödemeniz yönetici tarafından onaylandıktan sonra siparişiniz hazırlanıp teslimata iletilecektir.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#25865B]/8 dark:bg-[#25865B]/15 border border-[#25865B]/20 px-3.5 py-2.5 text-xs text-[#25865B] dark:text-[#4ADE80]">
                      Ürünler teslimat sırasında elden nakit ödeme karşılığı teslim edilir.
                    </div>
                  )}
                </div>

                {/* 2. Teslimat Yeri */}
                <div className="pt-3 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
                    <p className="font-display text-xs font-bold uppercase tracking-wider text-[#85858B] dark:text-[#A1A5B0]">
                      2. Teslimat Yeri
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'adana', label: 'Adana İkametgahı' },
                        { id: 'village', label: 'Köy İkametgahı' },
                        { id: 'association', label: 'Dernek Merkezi' },
                        { id: 'custom', label: 'Farklı Adres' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectPreset(opt.id)}
                        className={`min-h-[34px] px-3 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                          deliveryPreset === opt.id
                            ? 'bg-[#981F35] border-[#981F35] text-white'
                            : 'bg-[#F7F7F5] dark:bg-[#23262E] border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#D1D5DB]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={2}
                    required
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    placeholder="Ürünlerin teslim edileceği açık adres veya teslim noktası..."
                    className="w-full rounded-xl bg-[#F7F7F5] dark:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] p-3 text-xs text-[#202124] dark:text-[#F3F4F6] resize-none focus:outline-none focus:border-[#981F35]"
                  />
                </div>

                {error && <p className="text-xs font-medium text-[#C9364B]">{error}</p>}
              </>
            )}
          </div>

          {items.length > 0 && (
            <div className="px-5 py-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:py-3.5 border-t border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#14161A] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-[#85858B] dark:text-[#A1A5B0] block">
                    Toplam Tutar ({totalItems} ürün)
                  </span>
                  <span className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
                    {paymentMethod}
                  </span>
                </div>
                <span className="font-mono text-lg font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                  {total} TL
                </span>
              </div>

              {confirmCancelCart ? (
                <div className="rounded-xl bg-[#C9364B]/8 dark:bg-[#C9364B]/15 border border-[#C9364B]/25 p-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#C9364B] dark:text-[#FB7185]">
                    Sepet tamamen iptal edilsin mi?
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmCancelCart(false)}
                      className="h-8 px-2.5 rounded-lg border border-[#ECECEF] dark:border-[#2A2D36] bg-white dark:bg-[#191B20] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmCancelCart(false);
                        onClearCart();
                      }}
                      className="h-8 px-3 rounded-lg bg-[#C9364B] hover:bg-[#A6283B] text-white text-xs font-semibold cursor-pointer"
                    >
                      Evet, İptal Et
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCancelCart(true)}
                    className="h-10 px-3 rounded-xl border border-[#C9364B]/35 bg-white dark:bg-[#191B20] hover:bg-[#C9364B]/10 text-[#C9364B] dark:text-[#FB7185] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Sepeti İptal Et</span>
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-10 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                  >
                    {paymentMethod === 'Havale / EFT'
                      ? 'Havale / EFT ile Gönder'
                      : 'Elden Nakit Onayla'}
                  </button>
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export function NotificationsModal({
  open,
  notifications,
  notificationsEnabled = true,
  onToggleNotificationsEnabled,
  onClose,
  onMarkAllRead,
  onSelectTarget,
}: {
  open: boolean;
  notifications: AppNotification[];
  notificationsEnabled?: boolean;
  onToggleNotificationsEnabled?: () => void;
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectTarget: (id: string, targetTab: NavTab, targetServiceTab?: ServicePanelTab) => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md max-h-[86vh] bg-white dark:bg-[#191B20] rounded-t-3xl sm:rounded-3xl shadow-xl border border-transparent dark:border-[#2A2D36] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
          <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
            Bildirimler
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer"
            >
              Tümünü Okundu İşaretle
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {onToggleNotificationsEnabled && (
          <div className="px-5 py-2.5 bg-[#F7F7F5] dark:bg-[#111215] border-b border-[#ECECEF] dark:border-[#2A2D36] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {notificationsEnabled ? (
                <Bell className="w-4 h-4 text-[#25865B] dark:text-[#4ADE80] shrink-0" />
              ) : (
                <BellOff className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0" />
              )}
              <span className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] truncate">
                {notificationsEnabled ? 'Telefon & Uygulama Bildirimleri Açık' : 'Bildirimler Kapalı'}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notificationsEnabled}
              onClick={onToggleNotificationsEnabled}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                notificationsEnabled
                  ? 'bg-[#25865B]'
                  : 'bg-[#D1D5DB] dark:bg-[#2A2D36]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-[#ECECEF] dark:divide-[#2A2D36] pb-[calc(env(safe-area-inset-bottom,0px)+16px)] sm:pb-4">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onSelectTarget(n.id, n.targetTab, n.targetServiceTab)}
              className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                n.read
                  ? 'bg-white dark:bg-[#191B20] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E]'
                  : 'bg-[#981F35]/5 dark:bg-[#981F35]/15 hover:bg-[#981F35]/8'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-sm font-semibold text-[#202124] dark:text-[#F3F4F6]">
                  {n.title}
                </p>
                <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] shrink-0">
                  {n.timeLabel}
                </span>
              </div>
              <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-1 leading-relaxed">
                {n.detail}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
