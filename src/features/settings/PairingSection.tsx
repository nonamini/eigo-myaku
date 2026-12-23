import { useState } from 'react';
import { Copy, QrCode } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { gistStorage } from '../../storage/gistSync';
import { buildPairingUrl } from '../../storage/pairing';
import { settingsStorage } from '../../storage/settings';

export default function PairingSection() {
  const { t } = useTranslation();
  const hasAny = settingsStorage.getApiKey() !== '' || gistStorage.getToken() !== '';
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!hasAny) return null;

  const toggleQr = async () => {
    if (qrUrl) {
      setQrUrl(null);
      return;
    }
    const QRCode = await import('qrcode');
    const dataUrl = await QRCode.toDataURL(buildPairingUrl(), { width: 220, margin: 2 });
    setQrUrl(dataUrl);
  };

  const copyUrl = async () => {
    await navigator.clipboard.writeText(buildPairingUrl());
    setCopied(true);
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-700">{t('pairing.title')}</h3>
      <p className="text-xs text-slate-500">{t('pairing.note')}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void toggleQr()}
          className="inline-flex items-center gap-1 rounded bg-[#1b2a41] px-3 py-1 text-xs font-medium text-white"
        >
          <QrCode size={13} />
          {qrUrl ? t('pairing.hideQr') : t('pairing.showQr')}
        </button>
        <button
          type="button"
          onClick={() => void copyUrl()}
          className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1 text-xs text-slate-700"
        >
          <Copy size={13} />
          {t('pairing.copyUrl')}
        </button>
      </div>
      {copied && <p className="text-xs text-emerald-700">{t('pairing.copied')}</p>}
      {qrUrl && (
        <div className="pt-1">
          <img src={qrUrl} alt={t('pairing.qrAlt')} width={220} height={220} className="rounded border border-slate-200" />
        </div>
      )}
      <p className="text-[11px] text-amber-700">{t('pairing.warning')}</p>
    </div>
  );
}
