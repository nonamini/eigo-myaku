export interface RecordCardData {
  title: string;
  subtitle: string;
  unlockedCount: number;
  islandCount: number;
  largestContinent: number;
  goldCount: number;
  silverCount: number;
  exCount: number;
  labels: {
    unlocked: string;
    islands: string;
    continent: string;
    gold: string;
    silver: string;
    ex: string;
  };
}

/** Render a mineral-atlas frontier record card on Canvas and trigger PNG download. */
export function downloadRecordCard(data: RecordCardData): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background parchment
  ctx.fillStyle = '#f7f4ec';
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle dot grid
  ctx.fillStyle = '#d8d0c0';
  for (let y = 30; y < 630; y += 30) {
    for (let x = 30; x < 1200; x += 30) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Outer card frame
  ctx.fillStyle = '#fffdf8';
  ctx.strokeStyle = '#1b2a41';
  ctx.lineWidth = 4;
  ctx.fillRect(48, 48, 1104, 534);
  ctx.strokeRect(48, 48, 1104, 534);

  // Header band
  ctx.fillStyle = '#1b2a41';
  ctx.fillRect(48, 48, 1104, 128);

  // Accent stripe
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(48, 176, 1104, 8);

  // Title & subtitle
  ctx.fillStyle = '#f7f4ec';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(data.title, 92, 112);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '22px sans-serif';
  ctx.fillText(data.subtitle, 92, 150);

  // Date
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px sans-serif';
  ctx.fillText(new Date().toISOString().slice(0, 10), 1108, 112);
  ctx.textAlign = 'left';

  // Primary 3 stats
  const mainStats = [
    { label: data.labels.unlocked, value: String(data.unlockedCount), color: '#1b2a41' },
    { label: data.labels.islands, value: String(data.islandCount), color: '#d97706' },
    { label: data.labels.continent, value: String(data.largestContinent), color: '#0d9488' },
  ];
  mainStats.forEach((s, i) => {
    const x = 92 + i * 350;
    ctx.fillStyle = '#f1ece1';
    ctx.fillRect(x, 224, 316, 150);
    ctx.fillStyle = '#475569';
    ctx.font = '22px sans-serif';
    ctx.fillText(s.label, x + 24, 268);
    ctx.fillStyle = s.color;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(s.value, x + 24, 344);
  });

  // Secondary 3 badges (Gold / Silver / EX)
  const subStats = [
    { label: data.labels.gold, value: String(data.goldCount), color: '#b45309' },
    { label: data.labels.silver, value: String(data.silverCount), color: '#475569' },
    { label: data.labels.ex, value: String(data.exCount), color: '#0f766e' },
  ];
  subStats.forEach((s, i) => {
    const x = 92 + i * 350;
    ctx.strokeStyle = '#ddd5c7';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 412, 316, 110);
    ctx.fillStyle = '#64748b';
    ctx.font = '20px sans-serif';
    ctx.fillText(s.label, x + 24, 452);
    ctx.fillStyle = s.color;
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(s.value, x + 24, 500);
  });

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `eigo-myaku-record-${new Date().toISOString().slice(0, 10)}.png`;
  a.click();
}
