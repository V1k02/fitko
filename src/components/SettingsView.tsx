import React, { useState } from 'react';
import { UserPreferences } from '../types';
import { NATURE_BACKGROUNDS } from '../utils/natureBackgrounds';
import { Sliders, Image, Sparkles, Download, Upload, RotateCcw, Check, Scale, Ruler, ShieldAlert, Trash2 } from 'lucide-react';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (updated: UserPreferences) => void;
  onExportData: () => void;
  onImportData: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearAllData: () => void;
  onRestoreSampleData?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  onUpdatePreferences,
  onExportData,
  onImportData,
  onClearAllData,
  onRestoreSampleData,
}) => {
  const [pendingResetAlert, setPendingResetAlert] = useState<boolean>(false);

  const selectedBgId = preferences.selectedBackgroundId || 'alpine-lake';
  const glassIntensity = preferences.glassIntensity || 'balanced';

  const handleSelectBackground = (id: string) => {
    onUpdatePreferences({
      ...preferences,
      selectedBackgroundId: id,
    });
  };

  const handleToggleAutoRotate = () => {
    onUpdatePreferences({
      ...preferences,
      autoRotateBackground: !preferences.autoRotateBackground,
    });
  };

  const handleSelectIntensity = (intensity: 'subtle' | 'balanced' | 'deep') => {
    onUpdatePreferences({
      ...preferences,
      glassIntensity: intensity,
    });
  };

  const handleToggleReduceMotion = () => {
    onUpdatePreferences({
      ...preferences,
      reduceMotion: !preferences.reduceMotion,
    });
  };

  const handleToggleWeightUnit = () => {
    onUpdatePreferences({
      ...preferences,
      weightUnit: preferences.weightUnit === 'kg' ? 'lbs' : 'kg',
    });
  };

  const handleToggleSizeUnit = () => {
    onUpdatePreferences({
      ...preferences,
      sizeUnit: preferences.sizeUnit === 'cm' ? 'in' : 'cm',
    });
  };

  const handleTargetWeightChange = (val: string) => {
    const num = parseFloat(val);
    onUpdatePreferences({
      ...preferences,
      targetWeight: isNaN(num) || num <= 0 ? undefined : num,
    });
  };

  const handleTargetRateChange = (val: string) => {
    const num = parseFloat(val);
    onUpdatePreferences({
      ...preferences,
      targetWeeklyRate: isNaN(num) || num <= 0 ? undefined : num,
    });
  };

  return (
    <div className="space-y-6 select-none pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-2">
        <div>
          <span className="text-xs font-semibold tracking-wider uppercase text-emerald-400 font-mono block">
            System Preferences
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-0.5">
            Settings
          </h1>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. Appearance & Nature Photography                                       */}
      {/* ========================================================================= */}
      <div className="glass-primary rounded-3xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/[0.08] flex items-center justify-center text-emerald-400 border border-white/[0.08]">
            <Image size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white leading-tight">
              Nature Photography Atmosphere
            </h3>
            <span className="text-[11px] text-white/50">
              Curated landscapes that dynamically blend behind the Liquid Glass layer.
            </span>
          </div>
        </div>

        {/* Thumbnail Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
          {NATURE_BACKGROUNDS.map((photo) => {
            const isSelected = selectedBgId === photo.id;
            return (
              <button
                key={photo.id}
                onClick={() => handleSelectBackground(photo.id)}
                className={`relative aspect-[16/10] rounded-2xl overflow-hidden border transition-all cursor-pointer group text-left ${
                  isSelected
                    ? 'border-emerald-400 ring-2 ring-emerald-400/30 shadow-lg'
                    : 'border-white/10 hover:border-white/30 opacity-80 hover:opacity-100'
                }`}
              >
                {photo.isSolidColor ? (
                  <div className="w-full h-full bg-[#060c18] relative group-hover:scale-105 transition-transform duration-500">
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(ellipse 90% 80% at 50% 0%, #152d52 0%, #0a172c 50%, #040812 100%)',
                      }}
                    />
                    <div className="absolute top-1 left-1/2 -translate-x-1/2 w-16 h-10 bg-blue-500/30 rounded-full blur-md" />
                  </div>
                ) : (
                  <img
                    src={photo.thumbnailUrl}
                    alt={photo.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-2.5 flex flex-col justify-end">
                  <span className="text-xs font-bold text-white truncate block">
                    {photo.title}
                  </span>
                  <span className="text-[9px] text-white/60 truncate block">
                    {photo.subtitle}
                  </span>
                </div>
                {isSelected && (
                  <div className="absolute top-2 right-2 bg-emerald-400 text-zinc-950 p-1 rounded-full shadow-md">
                    <Check size={11} strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Glass Scrim Contrast Intensity */}
        <div className="pt-3 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-white/90 block">
              Liquid Glass Clarity
            </span>
            <span className="text-[11px] text-white/50 block">
              Controls how much of the unblurred nature scenery shines through the frosted glass panels.
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-black/30 p-1 rounded-xl border border-white/5 self-start sm:self-auto">
            {[
              { id: 'subtle', label: 'Ultra Clear' },
              { id: 'balanced', label: 'Balanced' },
              { id: 'deep', label: 'Deep Tint' },
            ].map((option) => (
              <button
                key={option.id}
                onClick={() => handleSelectIntensity(option.id as 'subtle' | 'balanced' | 'deep')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                  glassIntensity === option.id
                    ? 'bg-white/20 text-white font-semibold shadow-sm border border-white/20'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Auto Rotate Toggle */}
        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-white/90 block">
              Auto-Rotate Landscapes
            </span>
            <span className="text-[11px] text-white/50 block">
              Smoothly crossfades between scenes every 3 minutes.
            </span>
          </div>
          <button
            onClick={handleToggleAutoRotate}
            className={`w-12 h-6.5 rounded-full p-0.5 transition-colors cursor-pointer border ${
              preferences.autoRotateBackground
                ? 'bg-emerald-500 border-emerald-400'
                : 'bg-white/10 border-white/15'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                preferences.autoRotateBackground ? 'translate-x-5.5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Reduce Motion */}
        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-white/90 block">
              Reduce Motion
            </span>
            <span className="text-[11px] text-white/50 block">
              Disables background crossfades and non-essential animations.
            </span>
          </div>
          <button
            onClick={handleToggleReduceMotion}
            className={`w-12 h-6.5 rounded-full p-0.5 transition-colors cursor-pointer border ${
              preferences.reduceMotion
                ? 'bg-emerald-500 border-emerald-400'
                : 'bg-white/10 border-white/15'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                preferences.reduceMotion ? 'translate-x-5.5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. Fitness Tracking & Goals                                               */}
      {/* ========================================================================= */}
      <div className="glass-primary rounded-3xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/[0.08] flex items-center justify-center text-emerald-400 border border-white/[0.08]">
            <Sliders size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white leading-tight">
              Tracking & Goals
            </h3>
            <span className="text-[11px] text-white/50">
              Measurement units and target weight gain velocity.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          {/* Weight Unit */}
          <div className="bg-white/[0.04] p-3.5 rounded-2xl border border-white/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Scale size={16} className="text-emerald-400" />
              <div>
                <span className="text-xs font-semibold text-white block">Weight Unit</span>
                <span className="text-[10px] text-white/50">KG or LBS</span>
              </div>
            </div>
            <button
              onClick={handleToggleWeightUnit}
              className="bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-400 font-mono cursor-pointer transition-all"
            >
              {preferences.weightUnit.toUpperCase()}
            </button>
          </div>

          {/* Size Unit */}
          <div className="bg-white/[0.04] p-3.5 rounded-2xl border border-white/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Ruler size={16} className="text-emerald-400" />
              <div>
                <span className="text-xs font-semibold text-white block">Size Unit</span>
                <span className="text-[10px] text-white/50">CM or INCHES</span>
              </div>
            </div>
            <button
              onClick={handleToggleSizeUnit}
              className="bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-400 font-mono cursor-pointer transition-all"
            >
              {preferences.sizeUnit.toUpperCase()}
            </button>
          </div>
        </div>

        {/* Target Weight and Target Gain Rate */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/70 block">
              Target Weight ({preferences.weightUnit})
            </label>
            <input
              type="number"
              step="0.5"
              placeholder="e.g. 75"
              defaultValue={preferences.targetWeight || ''}
              onBlur={(e) => handleTargetWeightChange(e.target.value)}
              className="w-full bg-white/[0.06] border border-white/[0.12] rounded-xl px-3.5 py-2 text-base sm:text-sm text-white font-mono focus:outline-none focus:border-emerald-400/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/70 block">
              Desired Rate ({preferences.weightUnit}/week)
            </label>
            <input
              type="number"
              step="0.05"
              placeholder="e.g. 0.25"
              defaultValue={preferences.targetWeeklyRate || ''}
              onBlur={(e) => handleTargetRateChange(e.target.value)}
              className="w-full bg-white/[0.06] border border-white/[0.12] rounded-xl px-3.5 py-2 text-base sm:text-sm text-white font-mono focus:outline-none focus:border-emerald-400/50"
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. Data Management & Backups                                              */}
      {/* ========================================================================= */}
      <div className="glass-primary rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/[0.08] flex items-center justify-center text-emerald-400 border border-white/[0.08]">
            <Download size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white leading-tight">
              Data & Local Storage
            </h3>
            <span className="text-[11px] text-white/50">
              All logs and workouts are stored securely on this device.
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            onClick={onExportData}
            className="flex-1 glass-interactive text-white font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <Download size={14} className="text-emerald-400" />
            <span>Export Backup (JSON)</span>
          </button>

          <label className="flex-1 glass-interactive text-white font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm text-center">
            <Upload size={14} className="text-emerald-400" />
            <span>Import Backup (JSON)</span>
            <input
              type="file"
              accept=".json"
              onChange={onImportData}
              className="hidden"
            />
          </label>
        </div>

        {/* Clear All Data / Fresh Start Zone */}
        <div className="pt-4 border-t border-white/[0.08] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-white block">
                Clear All Preloaded Lifts & Data
              </span>
              <span className="text-[11px] text-white/50 block">
                Wipe all preloaded default exercises and splits to start fresh with your own custom routine.
              </span>
            </div>
            {!pendingResetAlert && (
              <button
                id="btn-clear-all-data"
                onClick={() => setPendingResetAlert(true)}
                className="self-start sm:self-auto bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 hover:border-red-500/50 text-red-300 hover:text-red-200 font-semibold text-xs py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-sm"
              >
                <Trash2 size={13} />
                <span>Clear All Data</span>
              </button>
            )}
          </div>

          {pendingResetAlert && (
            <div className="bg-red-950/50 border border-red-500/30 rounded-2xl p-4 sm:p-5 text-center space-y-3 animate-in fade-in zoom-in-95 duration-150 shadow-lg">
              <div className="flex items-center justify-center gap-2 text-red-300 text-xs sm:text-sm font-bold">
                <ShieldAlert size={17} className="text-red-400" />
                <span>Delete All Preloaded Lifts and Workout Data?</span>
              </div>
              <p className="text-[11px] text-white/70 max-w-sm mx-auto leading-relaxed">
                This will delete all exercises, splits, and workout logs stored on this device, giving you a completely clean slate to build your own routine from scratch.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-1 max-w-xs mx-auto">
                <button
                  id="btn-confirm-clear-all"
                  onClick={() => {
                    onClearAllData();
                    setPendingResetAlert(false);
                  }}
                  className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer transition-colors shadow-md shadow-red-500/20"
                >
                  Yes, Delete All Lifts
                </button>
                <button
                  id="btn-cancel-clear-all"
                  onClick={() => setPendingResetAlert(false)}
                  className="bg-white/10 hover:bg-white/15 text-white/90 text-xs py-2.5 px-4 rounded-xl cursor-pointer transition-colors border border-white/10"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Restore Sample Lifts option if user ever wants them back */}
          {onRestoreSampleData && !pendingResetAlert && (
            <div className="flex items-center justify-between pt-1 text-[11px] border-t border-white/[0.04]">
              <span className="text-white/40">Want the default sample exercises back?</span>
              <button
                id="btn-restore-sample-lifts"
                onClick={onRestoreSampleData}
                className="text-white/60 hover:text-emerald-400 font-mono text-[11px] hover:underline flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw size={11} />
                <span>Restore Sample Lifts</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
