import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus as MinusIcon } from 'lucide-react';

export default function Sparkline({ data: dataMentah, color = '#0d9488', width = 120, height = 32, threshold = null, thresholdColor = '#ef4444' }) {
  // Titik tanpa pengukuran (null) dilewati agar garis tidak jatuh ke nol.
  const data = (dataMentah || []).map(Number).filter((nilai) => Number.isFinite(nilai) && nilai > 0);
  if (data.length < 2) return <div className="text-xs text-slate-400">Tidak ada data</div>;
  const min = Math.min(...data) * 0.95;
  const max = Math.max(...data) * 1.05;
  const range = max - min || 1;
  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  const lastVal = data[data.length - 1];
  const prevVal = data[data.length - 2];
  const trend = lastVal > prevVal ? 'up' : lastVal < prevVal ? 'down' : 'flat';

  return (
    <div className="flex items-center gap-1.5">
      <svg width={width} height={height} className="overflow-visible">
        {threshold && (
          <line x1="0" y1={height - ((threshold - min) / range) * height} x2={width} y2={height - ((threshold - min) / range) * height} stroke={thresholdColor} strokeWidth="0.5" strokeDasharray="3,3" opacity="0.5" />
        )}
        <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={points} />
        <circle cx={(data.length - 1) / (data.length - 1) * width} cy={height - ((lastVal - min) / range) * height} r="3" fill={color} />
      </svg>
      <div className="flex flex-col items-center">
        {trend === 'up' && <ArrowUpRight className="w-3 h-3 text-red-500" />}
        {trend === 'down' && <ArrowDownRight className="w-3 h-3 text-green-500" />}
        {trend === 'flat' && <MinusIcon className="w-3 h-3 text-slate-400" />}
      </div>
    </div>
  );
}