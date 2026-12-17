import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { BarChart3, AlertTriangle, CheckCircle2 } from 'lucide-react';

export interface TopicStatItem {
  topic: string;
  fullTopic?: string;
  subtitle?: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracy: number;
}

interface TopicBreakdownChartProps {
  topics: TopicStatItem[];
  title?: string;
  subtitle?: string;
}

export default function TopicBreakdownChart({
  topics,
  title = 'Topic-Wise Performance (Correct vs Wrong)',
  subtitle = 'See which topics need more focus based on wrong answers and accuracy'
}: TopicBreakdownChartProps) {
  if (!topics || topics.length === 0) return null;

  const truncateLabel = (str: string, max = 18) =>
    str.length > max ? `${str.slice(0, max - 1)}…` : str;

  const chartData = topics.map((t) => ({
    ...t,
    shortTopic: truncateLabel(t.topic, topics.length > 4 ? 15 : 22),
    displayTopic: t.fullTopic || t.topic
  }));

  // Identify weak topics (prioritize topics with wrong answers, then lowest accuracy)
  const weakTopics = [...topics]
    .filter((t) => t.wrong > 0 || (t.total > 0 && t.accuracy < 75))
    .sort((a, b) => {
      if (b.wrong !== a.wrong) return b.wrong - a.wrong;
      return a.accuracy - b.accuracy;
    });

  const totalWrongAll = topics.reduce((s, t) => s + t.wrong, 0);
  const totalSkippedAll = topics.reduce((s, t) => s + t.skipped, 0);

  return (
    <div className="print-card print-avoid-break bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-xs space-y-3 min-w-0 overflow-hidden print:rounded-2xl print:p-4 print:overflow-visible">
      {/* Header & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-serif font-black text-text-primary dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary dark:text-emerald-400 print:text-slate-900 shrink-0" />
            <span className="break-words">{title}</span>
          </h3>
          <p className="print-subtext text-[11px] text-text-secondary dark:text-slate-400 mt-0.5">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-bold shrink-0">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
            Correct
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" />
            Wrong
          </span>
          {totalSkippedAll > 0 && (
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 dark:bg-slate-600 inline-block" />
              Skipped
            </span>
          )}
        </div>
      </div>

      {/* Focus Recommendation Banner */}
      {weakTopics.length > 0 ? (
        <div className="print-wrong-box p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 flex items-start gap-2 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 min-w-0 flex-1">
            <span className="font-extrabold text-amber-900 dark:text-amber-300 block">
              Topics Needing Focus:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {weakTopics.slice(0, 3).map((wt, idx) => (
                <span
                  key={`${wt.topic}-${idx}`}
                  className="inline-flex flex-wrap items-center gap-1 px-2 py-0.5 rounded-lg bg-white/90 dark:bg-[#28282c] border border-amber-200 dark:border-amber-800/60 text-[11px] font-bold text-slate-800 dark:text-slate-200 max-w-full"
                >
                  <span className="break-words">{wt.fullTopic || wt.topic}</span>
                  <span className="text-rose-600 dark:text-rose-400 shrink-0">
                    ({wt.wrong} wrong, {wt.accuracy}% correct)
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : totalWrongAll === 0 ? (
        <div className="print-correct-box p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {totalSkippedAll === 0
              ? 'Zero wrong answers! Every topic scored 100%.'
              : 'Zero wrong answers across attempted questions. Review skipped items to boost your score further.'}
          </span>
        </div>
      ) : null}

      {/* Recharts Bar Graph */}
      <div className="w-full min-w-0 h-48 sm:h-52 pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{
              top: 10,
              right: 12,
              left: -14,
              bottom: chartData.length > 2 ? 32 : 8
            }}
            barGap={6}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis
              dataKey="shortTopic"
              tick={{ fontSize: 10, fill: '#64748B', fontWeight: 600 }}
              tickLine={false}
              axisLine={{ stroke: '#CBD5E1' }}
              interval={0}
              angle={chartData.length > 2 ? -18 : 0}
              textAnchor={chartData.length > 2 ? 'end' : 'middle'}
              height={chartData.length > 2 ? 56 : 32}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: '#64748B', fontWeight: 600 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const item = payload[0].payload as TopicStatItem & { displayTopic: string };
                return (
                  <div className="bg-white dark:bg-[#242428] border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-lg text-xs space-y-1.5 min-w-[170px]">
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-white leading-snug">
                        {item.displayTopic}
                      </p>
                      {item.subtitle && item.subtitle !== item.displayTopic && (
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                    <div className="space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-700/70 font-semibold">
                      <div className="flex justify-between gap-4 text-emerald-600 dark:text-emerald-400">
                        <span>Correct:</span>
                        <span className="font-mono font-bold">{item.correct}</span>
                      </div>
                      <div className="flex justify-between gap-4 text-rose-600 dark:text-rose-400">
                        <span>Wrong:</span>
                        <span className="font-mono font-bold">{item.wrong}</span>
                      </div>
                      <div className="flex justify-between gap-4 text-slate-500 dark:text-slate-400">
                        <span>Skipped:</span>
                        <span className="font-mono font-bold">{item.skipped}</span>
                      </div>
                      <div className="flex justify-between gap-4 text-slate-800 dark:text-slate-200 pt-1 border-t border-slate-100 dark:border-slate-700/70">
                        <span>Accuracy:</span>
                        <span className="font-mono font-black">{item.accuracy}%</span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="correct"
              name="Correct"
              fill="#1B5E43"
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
            />
            <Bar
              dataKey="wrong"
              name="Wrong"
              fill="#F43F5E"
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Topic Summary Cards (Clean & Print-Friendly) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-0.5">
        {topics.map((t, idx) => {
          const correctPct = t.total > 0 ? (t.correct / t.total) * 100 : 0;
          const wrongPct = t.total > 0 ? (t.wrong / t.total) * 100 : 0;
          const needsFocus = t.wrong > 0 && t.accuracy < 75;

          return (
            <div
              key={`${t.topic}-${idx}`}
              className={`print-muted-box p-2.5 rounded-xl border space-y-1.5 min-w-0 ${
                needsFocus
                  ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200/80 dark:border-rose-900/50'
                  : 'bg-slate-50/80 dark:bg-[#28282c] border-slate-200/70 dark:border-slate-700/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-text-primary dark:text-white truncate">
                    {t.fullTopic || t.topic}
                  </p>
                  {t.subtitle && t.subtitle !== (t.fullTopic || t.topic) && (
                    <p className="text-[10px] text-text-secondary dark:text-slate-400 truncate">
                      {t.subtitle}
                    </p>
                  )}
                </div>

                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black font-mono ${
                    t.accuracy >= 80
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : t.accuracy >= 50
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                  }`}
                >
                  {t.accuracy}%
                </span>
              </div>

              {/* Mini Stacked Bar */}
              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${correctPct}%` }}
                />
                <div
                  className="bg-rose-500 h-full"
                  style={{ width: `${wrongPct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-semibold">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Correct: <strong>{t.correct}</strong>
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    Wrong: <strong>{t.wrong}</strong>
                  </span>
                  {t.skipped > 0 && (
                    <span className="text-slate-500 dark:text-slate-400">
                      Skip: <strong>{t.skipped}</strong>
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-text-secondary dark:text-slate-400 font-mono">
                  {t.total} Qs
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
