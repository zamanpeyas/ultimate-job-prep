import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Flame,
  Check,
  CalendarCheck2,
  Calendar,
  Sparkles,
  Trophy,
  Zap,
  TrendingUp
} from 'lucide-react';
import api from '../api';
import { CheckinStatus } from '../types';

interface StudyStreakModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshStreak: (newStreak?: number) => void;
  showToast?: (message: string, type: 'success' | 'error' | 'warning') => void;
}

export default function StudyStreakModal({
  isOpen,
  onClose,
  onRefreshStreak,
  showToast
}: StudyStreakModalProps) {
  const [streakStatus, setStreakStatus] = useState<CheckinStatus | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchStreakData = async () => {
    try {
      setLoading(true);
      const res = await api.getStreakStatus().catch(() => null);
      if (res) {
        setStreakStatus(res);
      }
    } catch (err) {
      console.error('Error fetching streak status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStreakData();
    }
  }, [isOpen]);

  const handleCheckin = async () => {
    if (checkingIn) return;
    try {
      setCheckingIn(true);
      const res = await api.checkinToday();
      setStreakStatus({
        streak: res.streak,
        todayCheckedIn: res.todayCheckedIn,
        totalCheckins: res.totalCheckins,
        checkinDates: res.checkinDates,
        lastCheckinDate: new Date().toISOString().split('T')[0]
      });

      onRefreshStreak(res.streak);
      if (showToast) {
        showToast(res.todayCheckedIn ? 'Checked in for today! 🔥' : 'Check-in recorded!', 'success');
      }
    } catch (err) {
      console.error('Check-in failed:', err);
      if (showToast) showToast('Check-in failed. Please try again.', 'error');
    } finally {
      setCheckingIn(false);
    }
  };

  // Last 7 days status
  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      const isToday = i === 6;
      const dayName = d.toLocaleDateString('en-US', { weekday: 'narrow' });
      const fullDay = d.toLocaleDateString('en-US', { weekday: 'short' });
      const isCheckedIn = streakStatus?.checkinDates?.includes(dateStr) || false;
      return { dateStr, dayName, fullDay, isToday, isCheckedIn };
    });
  }, [streakStatus]);

  if (!isOpen) return null;

  const currentStreak = streakStatus?.streak || 0;
  const isTodayCheckedIn = streakStatus?.todayCheckedIn || false;
  const totalCheckins = streakStatus?.totalCheckins || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in bg-[#0B1310]/60 backdrop-blur-xs">
      <div className="relative w-full max-w-md max-h-[92dvh] bg-white dark:bg-[#131E19] rounded-3xl shadow-2xl border border-border dark:border-[#25372F] overflow-hidden flex flex-col">
        
        {/* ==================== CLEAN LIGHT MODAL HEADER ==================== */}
        <div className="bg-white dark:bg-[#131E19] border-b border-border/80 dark:border-[#25372F] p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 flex items-center justify-center text-amber-500 shadow-2xs">
              <Flame className="w-6 h-6 fill-amber-500 text-amber-500" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-text-primary dark:text-[#ECF3EE]">
                Daily Study Streak
              </h2>
              <p className="text-xs text-text-secondary">
                Track your study consistency
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-[#192721] hover:bg-slate-200 dark:hover:bg-[#24352E] text-slate-500 hover:text-slate-800 dark:text-[#95AA9E] dark:hover:text-[#ECF3EE] transition-all cursor-pointer shadow-2xs"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ==================== MODAL CONTENT ==================== */}
        <div className="p-4 sm:p-5 space-y-4 sm:space-y-5 bg-white dark:bg-[#131E19] overflow-y-auto flex-1">
          
          {/* Main Streak Counter Card */}
          <div className="bg-gradient-to-b from-amber-50/60 to-orange-50/20 dark:from-[#192721] dark:to-[#192721] border border-amber-200/80 dark:border-[#25372F] rounded-2xl p-5 text-center space-y-3 shadow-2xs">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
              <Flame className="w-8 h-8 fill-white text-white" />
            </div>

            <div>
              <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                Current Active Streak
              </span>
              <div className="flex items-center justify-center gap-2 mt-1">
                <span className="text-4xl sm:text-5xl font-black text-text-primary dark:text-[#ECF3EE] tracking-tight tabular-nums">
                  {currentStreak}
                </span>
                <span className="text-base font-bold text-amber-600 dark:text-amber-400">
                  {currentStreak === 1 ? 'Day' : 'Days'} 🔥
                </span>
              </div>
            </div>

            {/* Check-in Action Button */}
            <button
              onClick={handleCheckin}
              disabled={checkingIn || isTodayCheckedIn}
              className={`w-full btn-pill py-3 px-4 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer ${
                isTodayCheckedIn
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-default shadow-emerald-600/20'
                  : 'bg-amber-500 hover:bg-amber-600 text-white hover:scale-[1.02] shadow-amber-500/25 active:scale-98'
              }`}
            >
              {isTodayCheckedIn ? (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Checked In Today</span>
                </>
              ) : (
                <>
                  <CalendarCheck2 className="w-4 h-4" />
                  <span>{checkingIn ? 'Recording check-in...' : 'Check In Today'}</span>
                </>
              )}
            </button>
          </div>

          {/* 7-Day History Card */}
          <div className="bg-slate-50/80 dark:bg-[#192721] border border-border/80 dark:border-[#25372F] rounded-2xl p-3 sm:p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>Last 7 Days</span>
              </span>
              <span className="text-slate-500 dark:text-slate-400 text-[11px] tabular-nums">
                Total: <strong className="text-slate-700 dark:text-slate-200">{totalCheckins} Days</strong>
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {last7Days.map(day => (
                <div
                  key={day.dateStr}
                  className={`flex flex-col items-center p-1 sm:p-1.5 rounded-xl border transition-all text-center min-w-0 ${
                    day.isCheckedIn
                      ? 'bg-amber-100/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 shadow-2xs'
                      : day.isToday
                      ? 'bg-white dark:bg-[#131E19] border-2 border-dashed border-amber-400 text-amber-700 dark:text-amber-300'
                      : 'bg-white dark:bg-[#131E19] border-slate-200/70 dark:border-[#25372F] text-slate-400'
                  }`}
                >
                  <span className="text-[9px] sm:text-[10px] font-bold">{day.fullDay}</span>
                  <div
                    className={`w-5 h-5 sm:w-6 sm:h-6 my-1 rounded-lg flex items-center justify-center text-[9px] sm:text-[10px] font-black transition-all ${
                      day.isCheckedIn
                        ? 'bg-amber-500 text-white shadow-2xs'
                        : day.isToday
                        ? 'bg-amber-50 dark:bg-[#24352E] text-amber-600 dark:text-amber-300 font-black'
                        : 'bg-slate-100 dark:bg-[#24352E] text-slate-400'
                    }`}
                  >
                    {day.isCheckedIn ? <Check className="w-3 h-3 stroke-[3]" /> : day.dayName}
                  </div>
                  <span className="text-[8px] font-medium text-slate-400 truncate max-w-full tabular-nums">
                    {day.dateStr.split('-').slice(1).join('/')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Motivational Tip */}
          <div className="p-3 bg-slate-50 dark:bg-[#192721] border border-border/60 dark:border-[#25372F] rounded-xl text-center">
            <p className="text-[11px] text-text-secondary leading-relaxed">
              &ldquo;Small daily efforts lead to monumental long-term mastery.&rdquo; Complete at least one study session every day to preserve your streak.
            </p>
          </div>

        </div>

        {/* ==================== CLEAN FOOTER ==================== */}
        <div className="bg-slate-50 dark:bg-[#192721] px-5 py-3 border-t border-border/60 dark:border-[#25372F] flex items-center justify-end">
          <button
            onClick={onClose}
            className="btn-pill bg-slate-200 hover:bg-slate-300 dark:bg-[#24352E] dark:hover:bg-[#2E4239] text-slate-800 dark:text-[#ECF3EE] font-bold text-xs px-5 py-2 transition-all cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
