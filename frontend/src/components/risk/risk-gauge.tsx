'use client';

import { motion } from 'framer-motion';

interface Props {
  score: number;
  level: string;
}

const LEVEL_COLORS = {
  low: { ring: '#22c55e', bg: 'bg-green-500/10', text: 'text-green-400' },
  medium: { ring: '#f59e0b', bg: 'bg-yellow-500/10', text: 'text-yellow-400' },
  high: { ring: '#f97316', bg: 'bg-orange-500/10', text: 'text-orange-400' },
  critical: { ring: '#ef4444', bg: 'bg-red-500/10', text: 'text-red-400' },
};

export function RiskGauge({ score, level }: Props) {
  const colors = LEVEL_COLORS[level as keyof typeof LEVEL_COLORS] || LEVEL_COLORS.medium;
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-40 h-40">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          {/* Background circle */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            className="text-muted"
          />
          {/* Progress circle */}
          <motion.circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={colors.ring}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className={`text-3xl font-bold ${colors.text}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {score.toFixed(0)}
          </motion.span>
          <span className="text-xs text-muted-foreground">/100</span>
        </div>
      </div>
      <span className={`mt-2 text-sm font-semibold uppercase tracking-wide ${colors.text}`}>
        {level} Risk
      </span>
    </div>
  );
}
