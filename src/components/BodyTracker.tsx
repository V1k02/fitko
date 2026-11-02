import React, { useState, useEffect } from 'react';
import { BodyMeasurementLog, UserPreferences } from '../types';
import { WeightAnalyticsSection } from './WeightAnalyticsSection';
import {
  Scale,
  Ruler,
  Trash2,
  Calendar,
  Plus,
  Save,
  TrendingUp,
  History,
  MessageSquare,
  X,
  Info,
  Edit2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BodyTrackerProps {
  logs: BodyMeasurementLog[];
  preferences: UserPreferences;
  onSaveLog: (log: BodyMeasurementLog) => void;
  onDeleteLog: (id: string) => void;
  onUpdatePreferences: (prefs: UserPreferences) => void;
  isLoggingBodyStats?: boolean;
  setIsLoggingBodyStats?: (isLogging: boolean) => void;
}

export const BodyTracker: React.FC<BodyTrackerProps> = ({
  logs,
  preferences,
  onSaveLog,
  onDeleteLog,
  onUpdatePreferences,
  isLoggingBodyStats,
  setIsLoggingBodyStats,
}) => {
  const [internalLoggingExpanded, setInternalLoggingExpanded] = useState(false);
  const isLoggingExpanded = isLoggingBodyStats !== undefined ? isLoggingBodyStats : internalLoggingExpanded;

  const setIsLoggingExpanded = (val: boolean) => {
    setInternalLoggingExpanded(val);
    if (setIsLoggingBodyStats) {
      setIsLoggingBodyStats(val);
    }
  };

  useEffect(() => {
    return () => {
      if (setIsLoggingBodyStats) {
        setIsLoggingBodyStats(false);
      }
    };
  }, [setIsLoggingBodyStats]);

  const [selectedLogForDetail, setSelectedLogForDetail] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);

  // Toggle for revealing circumference / other measurements on scroll down
  const [showOtherMeasurements, setShowOtherMeasurements] = useState(false);
  // Selected metric for other measurements chart
  const [otherChartMetric, setOtherChartMetric] = useState<keyof Omit<BodyMeasurementLog, 'id' | 'date' | 'note' | 'weight'>>('arms');

  // Form states
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [weight, setWeight] = useState('');
  const [arms, setArms] = useState('');
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [back, setBack] = useState('');
  const [thighs, setThighs] = useState('');
  const [calves, setCalves] = useState('');
  const [note, setNote] = useState('');
  const [isFormCircumferenceExpanded, setIsFormCircumferenceExpanded] = useState(false);

  const resetFormState = () => {
    setIsLoggingExpanded(false);
    setEditingLogId(null);
    setDate(new Date().toISOString().split('T')[0]);
    setWeight('');
    setArms('');
    setChest('');
    setWaist('');
    setBack('');
    setThighs('');
    setCalves('');
    setNote('');
    setIsFormCircumferenceExpanded(false);
  };

  const handleStartEdit = (log: BodyMeasurementLog) => {
    setEditingLogId(log.id);
    setDate(new Date(log.date).toISOString().split('T')[0]);
    setWeight(log.weight !== undefined ? log.weight.toString() : '');
    setArms(log.arms !== undefined ? log.arms.toString() : '');
    setChest(log.chest !== undefined ? log.chest.toString() : '');
    setWaist(log.waist !== undefined ? log.waist.toString() : '');
    setBack(log.back !== undefined ? log.back.toString() : '');
    setThighs(log.thighs !== undefined ? log.thighs.toString() : '');
    setCalves(log.calves !== undefined ? log.calves.toString() : '');
    setNote(log.note || '');
    const hasCircumference = Boolean(
      log.arms !== undefined ||
      log.chest !== undefined ||
      log.waist !== undefined ||
      log.back !== undefined ||
      log.thighs !== undefined ||
      log.calves !== undefined
    );
    setIsFormCircumferenceExpanded(hasCircumference);
    setIsLoggingExpanded(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const metricLabelMap: Record<string, string> = {
    weight: `Weight (${preferences.weightUnit})`,
    arms: `Arms Size (${preferences.sizeUnit})`,
    chest: `Chest Size (${preferences.sizeUnit})`,
    waist: `Waist Size (${preferences.sizeUnit})`,
    back: `Back/Shoulders (${preferences.sizeUnit})`,
    thighs: `Thighs Size (${preferences.sizeUnit})`,
    calves: `Calves Size (${preferences.sizeUnit})`,
  };

  const handleToggleWeightUnit = () => {
    const newUnit = preferences.weightUnit === 'kg' ? 'lbs' : 'kg';
    onUpdatePreferences({ ...preferences, weightUnit: newUnit });
  };

  const handleToggleSizeUnit = () => {
    const newUnit = preferences.sizeUnit === 'cm' ? 'in' : 'cm';
    onUpdatePreferences({ ...preferences, sizeUnit: newUnit });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newLog: BodyMeasurementLog = {
      id: editingLogId || `body-log-${Date.now()}`,
      date: new Date(date).toISOString(),
      weight: weight ? parseFloat(weight) : undefined,
      arms: arms ? parseFloat(arms) : undefined,
      chest: chest ? parseFloat(chest) : undefined,
      waist: waist ? parseFloat(waist) : undefined,
      back: back ? parseFloat(back) : undefined,
      thighs: thighs ? parseFloat(thighs) : undefined,
      calves: calves ? parseFloat(calves) : undefined,
      note: note.trim() || undefined,
    };

    onSaveLog(newLog);
    resetFormState();
  };

  // Sort logs by date ascending to map progression sequences and graphs
  const sortedForSeq = [...logs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  // Sort logs by date descending for lists
  const sortedLogs = [...logs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Quick stats extraction helper
  const getMeasurementPoints = (key: keyof Omit<BodyMeasurementLog, 'id' | 'date' | 'note'>) => {
    return sortedForSeq
      .map((log) => ({
        val: log[key] as number | undefined,
        dateStr: new Date(log.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        rawDate: log.date,
      }))
      .filter((p) => p.val !== undefined) as { val: number; dateStr: string; rawDate: string }[];
  };

  // SVG Chart rendering math parameterized by metric
  const renderSVGChart = (targetMetric: keyof Omit<BodyMeasurementLog, 'id' | 'date' | 'note'>) => {
    const points = getMeasurementPoints(targetMetric);
    const unit = targetMetric === 'weight' ? preferences.weightUnit : preferences.sizeUnit;
    const label = metricLabelMap[targetMetric] || targetMetric;

    if (points.length < 1) {
      return (
        <div className="h-28 flex flex-col items-center justify-center border border-dashed border-zinc-800 rounded-2xl bg-zinc-950/20 text-center p-4 select-none">
          <Info size={15} className="text-zinc-500 mb-1" />
          <p className="text-[11px] text-zinc-500 font-medium">Log {targetMetric === 'weight' ? 'weight' : label.toLowerCase()} to generate progression trend.</p>
        </div>
      );
    }

    const width = 450;
    const height = 120;
    const paddingX = 40;
    const paddingY = 20;

    const values = points.map((p) => p.val);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const valRange = maxVal - minVal === 0 ? 1 : maxVal - minVal;
    
    const isSinglePoint = points.length === 1;

    const scaleX = (index: number) => {
      if (isSinglePoint) return width / 2;
      const step = (width - paddingX * 2) / (points.length - 1);
      return paddingX + index * step;
    };

    const scaleY = (val: number) => {
      if (isSinglePoint) return height / 2;
      const ratio = (val - minVal) / valRange;
      return height - paddingY - ratio * (height - paddingY * 2);
    };

    // Construct path segments
    let linePath = '';
    let areaPath = '';

    if (!isSinglePoint) {
      areaPath = `M ${scaleX(0)} ${height - paddingY}`;
      points.forEach((p, idx) => {
        const x = scaleX(idx);
        const y = scaleY(p.val);
        if (idx === 0) {
          linePath += `M ${x} ${y}`;
        } else {
          linePath += ` L ${x} ${y}`;
        }
        areaPath += ` L ${x} ${y}`;
      });
      areaPath += ` L ${scaleX(points.length - 1)} ${height - paddingY} Z`;
    }

    const gradientId = `body-chart-gradient-${targetMetric}`;

    return (
      <div className="glass-secondary border border-white/10 p-4 sm:p-5 rounded-3xl space-y-3">
        <div className="flex justify-between items-center px-1">
          <span className="text-[10px] font-mono font-bold uppercase text-white/50 tracking-wider">
            {isSinglePoint ? 'Baseline Record' : 'Progression Trend'}: {label}
          </span>
          <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-md border border-emerald-500/30">
            {isSinglePoint ? `Value: ${minVal} ${unit}` : `Min: ${minVal} | Max: ${maxVal} ${unit}`}
          </span>
        </div>

        <div className="relative w-full aspect-[4/1] select-none">
          <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            <line x1={paddingX} y1={paddingY} x2={width - paddingX} y2={paddingY} stroke="rgba(255,255,255,0.07)" strokeWidth="1" strokeDasharray="3" />
            <line x1={paddingX} y1={height / 2} x2={width - paddingX} y2={height / 2} stroke="rgba(255,255,255,0.07)" strokeWidth="1" strokeDasharray="3" />
            <line x1={paddingX} y1={height - paddingY} x2={width - paddingX} y2={height - paddingY} stroke="rgba(255,255,255,0.07)" strokeWidth="1" strokeDasharray="3" />

            {/* Baseline guideline for single records */}
            {isSinglePoint && (
              <line x1={paddingX} y1={height / 2} x2={width - paddingX} y2={height / 2} stroke="#10b981" strokeWidth="1" strokeDasharray="4" opacity="0.4" />
            )}

            {/* Area under curve */}
            {!isSinglePoint && areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

            {/* Connection string */}
            {!isSinglePoint && linePath && <path d={linePath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}

            {/* Data nodes */}
            {points.map((p, idx) => (
              <g key={idx} className="group cursor-pointer">
                <circle
                  cx={scaleX(idx)}
                  cy={scaleY(p.val)}
                  r={isSinglePoint ? "5" : "4"}
                  fill="#10b981"
                  stroke="#0a0e14"
                  strokeWidth="1.5"
                  className={isSinglePoint ? "animate-pulse" : ""}
                />
                
                {/* Tooltip value */}
                <text
                  x={scaleX(idx)}
                  y={scaleY(p.val) - 8}
                  fill="#ffffff"
                  fontSize="8"
                  fontFamily="monospace"
                  fontWeight="bold"
                  textAnchor="middle"
                  className="opacity-95 fill-white"
                >
                  {p.val}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Date Labels under nodes */}
        <div className="flex justify-between text-[8px] font-mono text-white/40 px-8">
          <span>{points[0].dateStr}</span>
          {!isSinglePoint && points.length > 2 && <span>{points[Math.floor(points.length / 2)].dateStr}</span>}
          {!isSinglePoint && <span>{points[points.length - 1].dateStr}</span>}
        </div>
      </div>
    );
  };

  // Extract delta comparison statistics for lists and widgets
  const getMeasurementDelta = (indexInSorted: number, key: keyof Omit<BodyMeasurementLog, 'id' | 'date' | 'note'>) => {
    const currentVal = sortedLogs[indexInSorted][key];
    if (currentVal === undefined) return null;

    // Search for the next older log that has this metric logged
    let priorVal: number | undefined;
    for (let i = indexInSorted + 1; i < sortedLogs.length; i++) {
      if (sortedLogs[i][key] !== undefined) {
        priorVal = sortedLogs[i][key];
        break;
      }
    }

    if (priorVal === undefined) return null;

    const diff = currentVal - priorVal;
    return {
      diff: parseFloat(diff.toFixed(2)),
      formatted: diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1),
    };
  };

  // Get total historical progress metrics
  const getOverallProgress = (key: keyof Omit<BodyMeasurementLog, 'id' | 'date' | 'note'>) => {
    const items = sortedForSeq.filter((l) => l[key] !== undefined);
    if (items.length < 1) return null;

    const start = items[0][key] as number;
    const current = items[items.length - 1][key] as number;
    const diff = current - start;

    return {
      start,
      current,
      diff: parseFloat(diff.toFixed(2)),
      formatted: diff > 0 ? `+${diff.toFixed(1)}` : (diff < 0 ? `${diff.toFixed(1)}` : '0.0'),
      isSingle: items.length === 1,
    };
  };

  // Weight stats
  const weightOverall = getOverallProgress('weight');
  const weightPoints = getMeasurementPoints('weight');
  const weightValues = weightPoints.map((p) => p.val);
  const weightStatsSummary = weightValues.length > 0 ? {
    start: weightValues[0],
    current: weightValues[weightValues.length - 1],
    min: Math.min(...weightValues),
    max: Math.max(...weightValues),
    total: weightValues.length,
  } : null;

  // Other circumference measurements definitions
  const otherMeasurementKeys: Array<{ key: keyof Omit<BodyMeasurementLog, 'id' | 'date' | 'note' | 'weight'>; label: string }> = [
    { key: 'arms', label: 'Arms / Biceps' },
    { key: 'chest', label: 'Chest' },
    { key: 'back', label: 'Back & Shoulders' },
    { key: 'waist', label: 'Waist' },
    { key: 'thighs', label: 'Thighs' },
    { key: 'calves', label: 'Calves' },
  ];

  return (
    <div className="space-y-6 select-none animate-in fade-in duration-200">
      
      {/* Title Header Block */}
      <header className="flex justify-between items-center glass-primary border border-white/10 p-4 sm:p-5 rounded-3xl shadow-lg">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/20 border border-emerald-500/30 p-2.5 rounded-2xl text-emerald-400 flex items-center justify-center">
            <Ruler size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-none">BODY METRICS</h1>
            <span className="text-[10px] font-bold font-mono uppercase tracking-widest text-emerald-400">Measurements & Analytics</span>
          </div>
        </div>

        <button
          onClick={() => {
            if (isLoggingExpanded) {
              resetFormState();
            } else {
              setIsLoggingExpanded(true);
            }
          }}
          className="bg-white/10 hover:bg-white/15 text-white py-2.5 px-4 rounded-2xl flex items-center gap-1.5 cursor-pointer transition active:scale-95 text-xs font-bold border border-white/15"
        >
          {isLoggingExpanded ? <X size={14} /> : <Plus size={14} className="text-emerald-400" />}
          {isLoggingExpanded ? (editingLogId ? 'Cancel Edit' : 'Close Form') : 'Log Stats'}
        </button>
      </header>

      {/* Add New Measurements Panel */}
      <AnimatePresence>
        {isLoggingExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleSubmit} className="glass-primary border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 select-text">
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
                <span className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                  {editingLogId ? 'Edit Measurements' : "Log Today's Measurements"}
                </span>
                <span className="text-[10px] text-white/50 font-mono">Any details can be skipped</span>
              </div>

              {/* Date Input */}
              <div className="space-y-1">
                <label className="text-[9px] font-mono font-bold uppercase tracking-wider text-white/60 block">Measurement Date</label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-white/[0.06] hover:bg-white/[0.09] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-2xl py-2.5 pl-4 pr-10 text-base sm:text-xs font-bold text-white transition focus:outline-none cursor-pointer [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-y-0 [&::-webkit-calendar-picker-indicator]:right-4 [&::-webkit-calendar-picker-indicator]:w-6 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                  />
                  <Calendar size={14} className="text-white/40 absolute right-4 top-3.5 pointer-events-none" />
                </div>
              </div>

              {/* Primary Weight Input - Separated from the rest */}
              <div className="space-y-1.5 glass-secondary p-3.5 rounded-2xl border border-white/10">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Scale size={13} /> Body Weight ({preferences.weightUnit})
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleWeightUnit}
                    className="text-[9px] font-mono font-bold text-white/60 hover:text-white bg-white/10 px-2 py-0.5 rounded-lg border border-white/10 transition-colors cursor-pointer"
                  >
                    Switch to {preferences.weightUnit === 'kg' ? 'LBS' : 'KG'}
                  </button>
                </div>
                <input
                  type="number"
                  step="0.05"
                  placeholder="e.g. 78.4"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full bg-white/[0.08] focus:bg-white/[0.14] border border-white/15 focus:border-emerald-400/50 rounded-xl py-2.5 px-3.5 text-base font-bold font-mono text-white placeholder-white/30 transition focus:outline-none mt-1"
                />
              </div>

              {/* Collapsible Circumference Inputs inside form */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setIsFormCircumferenceExpanded(!isFormCircumferenceExpanded)}
                  className="w-full py-2.5 px-3.5 rounded-2xl glass-interactive border border-white/10 text-[11px] font-mono font-bold text-white/80 hover:text-emerald-400 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Ruler size={13} className="text-emerald-400" />
                    {isFormCircumferenceExpanded ? 'Hide Circumference Details' : '+ Add Circumference Measurements (Optional)'}
                  </span>
                  {isFormCircumferenceExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                <AnimatePresence>
                  {isFormCircumferenceExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden space-y-3 pt-1"
                    >
                      <div className="flex justify-between items-center px-1">
                        <span className="text-[9px] font-mono uppercase text-white/50 font-bold">Body Circumference ({preferences.sizeUnit})</span>
                        <button
                          type="button"
                          onClick={handleToggleSizeUnit}
                          className="text-[9px] font-mono font-bold text-white/60 hover:text-white bg-white/10 px-2 py-0.5 rounded-lg border border-white/10 transition-colors cursor-pointer"
                        >
                          Switch to {preferences.sizeUnit === 'cm' ? 'IN' : 'CM'}
                        </button>
                      </div>

                      {/* Upper Body Grid */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[8px] font-mono font-bold uppercase tracking-wider text-white/50 block">
                            Arms ({preferences.sizeUnit})
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            placeholder="e.g. 36.5"
                            value={arms}
                            onChange={(e) => setArms(e.target.value)}
                            className="w-full bg-white/[0.06] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-xl py-2 px-3 text-base sm:text-xs font-bold font-mono text-white placeholder-white/30 transition focus:outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[8px] font-mono font-bold uppercase tracking-wider text-white/50 block">
                            Chest ({preferences.sizeUnit})
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            placeholder="e.g. 102"
                            value={chest}
                            onChange={(e) => setChest(e.target.value)}
                            className="w-full bg-white/[0.06] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-xl py-2 px-3 text-base sm:text-xs font-bold font-mono text-white placeholder-white/30 transition focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Mid & Lower Body Tri-grid */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[8px] font-mono font-bold uppercase tracking-wide text-white/50 block">
                            Back / Shoulders ({preferences.sizeUnit})
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            placeholder="e.g. 114"
                            value={back}
                            onChange={(e) => setBack(e.target.value)}
                            className="w-full bg-white/[0.06] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-xl py-2 px-3 text-base sm:text-xs font-bold font-mono text-white placeholder-white/30 transition focus:outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[8px] font-mono font-bold uppercase tracking-wide text-white/50 block">
                            Waist ({preferences.sizeUnit})
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            placeholder="e.g. 84"
                            value={waist}
                            onChange={(e) => setWaist(e.target.value)}
                            className="w-full bg-white/[0.06] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-xl py-2 px-3 text-base sm:text-xs font-bold font-mono text-white placeholder-white/30 transition focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Legs grid */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[8px] font-mono font-bold uppercase tracking-wider text-white/50 block">
                            Thighs ({preferences.sizeUnit})
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            placeholder="e.g. 58"
                            value={thighs}
                            onChange={(e) => setThighs(e.target.value)}
                            className="w-full bg-white/[0.06] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-xl py-2 px-3 text-base sm:text-xs font-bold font-mono text-white placeholder-white/30 transition focus:outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[8px] font-mono font-bold uppercase tracking-wider text-white/50 block">
                            Calves ({preferences.sizeUnit})
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            placeholder="e.g. 38"
                            value={calves}
                            onChange={(e) => setCalves(e.target.value)}
                            className="w-full bg-white/[0.06] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-xl py-2 px-3 text-base sm:text-xs font-bold font-mono text-white placeholder-white/30 transition focus:outline-none"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Note input */}
              <div className="flex gap-2 p-3 bg-white/[0.04] rounded-2xl border border-white/10 focus-within:border-emerald-400/50 transition-colors">
                <MessageSquare size={16} className="text-white/40 shrink-0 mt-1" />
                <textarea
                  placeholder="Body notes, diet phase (bulk/cut), bodyfat estimate, general feelings..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  className="bg-transparent border-0 text-base sm:text-xs w-full text-white placeholder-white/30 focus:outline-none focus:ring-0 resize-none font-sans select-text [scrollbar-width:thin]"
                />
              </div>

              {/* Form Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetFormState}
                  className="py-3 px-4 glass-secondary border border-white/15 hover:bg-white/10 text-white/70 hover:text-white rounded-2xl text-xs font-bold transition active:scale-95 cursor-pointer text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-3 px-4 bg-emerald-500 hover:bg-emerald-450 text-zinc-950 rounded-2xl text-xs font-bold transition active:scale-95 cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20"
                >
                  <Save size={14} strokeWidth={2.5} />
                  {editingLogId ? 'Update Measurements' : 'Save Measurements'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 1. SEPARATED WEIGHT MEASUREMENT SECTION (Always visible on opening menu) */}
      {/* ========================================================================= */}
      <section className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <div className="flex items-center gap-2">
            <Scale size={16} className="text-emerald-400" />
            <h3 className="text-xs font-black font-mono text-zinc-300 uppercase tracking-wider">
              Weight Statistics & Analytics
            </h3>
          </div>
        </div>

        <WeightAnalyticsSection
          logs={logs}
          preferences={preferences}
          onUpdatePreferences={onUpdatePreferences}
        />
      </section>

      {/* ========================================================================= */}
      {/* 2. EXPAND BUTTON TO REVEAL OTHER MEASUREMENTS (Arms, Chest, Waist, etc.)  */}
      {/* ========================================================================= */}
      <section className="pt-1">
        <button
          type="button"
          onClick={() => setShowOtherMeasurements((prev) => !prev)}
          className={`w-full p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer flex items-center justify-between shadow-lg ${
            showOtherMeasurements
              ? 'glass-interactive border-emerald-500/40 text-white'
              : 'glass-secondary border-white/10 hover:border-white/20 text-white/80'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className={`p-2.5 rounded-2xl flex items-center justify-center transition-colors ${
              showOtherMeasurements ? 'bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/20' : 'bg-white/10 text-emerald-400'
            }`}>
              <Ruler size={18} strokeWidth={2.5} />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-white font-mono">
                  Other Body Measurements
                </span>
                <span className="text-[9px] font-bold font-mono px-2 py-0.5 rounded-full bg-white/10 text-emerald-400 border border-white/10">
                  6 Tracked
                </span>
              </div>
              <span className="text-[11px] text-white/50 font-medium block mt-0.5">
                {showOtherMeasurements
                  ? 'Click to collapse arms, chest, waist, back, thighs & calves'
                  : 'Click to expand arms, chest, waist, back, thighs & calves'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1.5 rounded-xl text-[11px] font-bold font-mono text-white">
            <span>{showOtherMeasurements ? 'Collapse' : 'Expand'}</span>
            {showOtherMeasurements ? <ChevronUp size={14} className="text-emerald-400" /> : <ChevronDown size={14} className="text-emerald-400" />}
          </div>
        </button>
      </section>

      {/* ========================================================================= */}
      {/* 3. REVEALED OTHER MEASUREMENTS (Visible only after clicking expand button) */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showOtherMeasurements && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden space-y-4 pt-1"
          >
            {/* Other measurements header + size unit toggle */}
            <div className="flex justify-between items-center px-1">
              <div className="flex items-center gap-2">
                <Ruler size={15} className="text-emerald-400" />
                <h3 className="text-xs font-bold font-mono text-white/70 uppercase tracking-wider">
                  Circumference Progression
                </h3>
              </div>

              <button
                onClick={handleToggleSizeUnit}
                className="glass-secondary hover:bg-white/10 border border-white/10 hover:border-white/20 text-[10px] font-mono font-bold py-1.5 px-3 rounded-xl text-white/80 hover:text-emerald-400 transition-all cursor-pointer flex items-center gap-1.5"
                title="Toggle size unit"
              >
                <span className="text-white/50">Size Unit:</span>
                <span className="text-emerald-400 font-bold">{preferences.sizeUnit.toUpperCase()}</span>
              </button>
            </div>

            {/* Circumference measurements grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {otherMeasurementKeys.map(({ key, label }) => {
                const overall = getOverallProgress(key);
                const isChartActive = otherChartMetric === key;

                return (
                  <div
                    key={key}
                    onClick={() => setOtherChartMetric(key)}
                    className={`p-3.5 rounded-2xl border cursor-pointer text-left transition-all relative overflow-hidden ${
                      isChartActive
                        ? 'glass-interactive border-emerald-500/50 shadow-lg shadow-emerald-500/10'
                        : 'glass-secondary border-white/10 hover:border-white/20'
                    }`}
                  >
                    {isChartActive && (
                      <div className="absolute top-0 right-0 h-2 w-2 bg-emerald-400 rounded-bl-lg" />
                    )}
                    
                    <span className="text-[9px] font-mono font-bold text-white/50 block uppercase tracking-wider">{label}</span>
                    {overall ? (
                      <div className="mt-1.5 flex items-baseline justify-between select-none">
                        <div>
                          <span className="text-base font-bold text-white font-mono">{overall.current}</span>
                          <span className="text-[10px] text-white/50 font-medium font-mono ml-0.5">{preferences.sizeUnit}</span>
                        </div>

                        {overall.isSingle ? (
                          <span className="text-[9px] font-bold font-mono text-white/40 bg-white/10 px-1.5 py-0.5 rounded-md border border-white/10">
                            Base
                          </span>
                        ) : (
                          <div className="flex items-center gap-0.5 ml-1">
                            <TrendingUp size={11} className={overall.diff > 0 ? 'text-emerald-400' : overall.diff < 0 ? 'text-red-400' : 'text-white/40'} />
                            <span className={`text-[11px] font-bold font-mono ${
                              overall.diff > 0 ? 'text-emerald-400' : overall.diff < 0 ? 'text-red-400' : 'text-white/40'
                            }`}>
                              {overall.formatted}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-[10px] text-white/40 font-bold font-mono mt-1 block">No records</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Selected Circumference Metric Chart */}
            <div className="space-y-2">
              <span className="text-[9px] font-mono font-bold text-white/50 uppercase tracking-wider block px-1">
                Selected Trend Line: {metricLabelMap[otherChartMetric]}
              </span>
              {renderSVGChart(otherChartMetric)}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 4. TIMELINE OF LOGS LISTING SECTION                                      */}
      {/* ========================================================================= */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <History size={14} className="text-emerald-400" />
          <h3 className="text-xs font-bold font-mono text-white/70 uppercase tracking-wider">
            Logs Timeline History ({logs.length})
          </h3>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="glass-secondary border border-white/10 p-8 rounded-3xl text-center space-y-2">
            <Scale size={32} className="mx-auto text-white/30" />
            <p className="text-xs text-white/70 font-medium">No body stats logged in database yet.</p>
            <p className="text-[10px] text-white/40 font-mono">Use "Log Stats" above to insert your first record!</p>
          </div>
        ) : (
          <div className="space-y-3 select-text">
            {sortedLogs.map((log, idx) => {
              const dateObj = new Date(log.date);
              const dateStr = dateObj.toLocaleDateString(undefined, {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });

              // Check if currently showing full detail view
              const isDetailOpen = selectedLogForDetail === log.id;

              // Count how many circumference measurements exist
              const circCount = [log.arms, log.chest, log.back, log.waist, log.thighs, log.calves].filter(
                (v) => v !== undefined
              ).length;

              return (
                <div
                  key={log.id}
                  className="glass-secondary border border-white/10 rounded-3xl p-4 sm:p-5 space-y-3 shadow-lg hover:border-white/20 transition-all"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-xs font-bold text-white font-mono">{dateStr}</span>
                      {log.note && (
                        <p className="text-[11px] text-white/60 italic mt-0.5 leading-snug line-clamp-1 max-w-[250px]">
                          "{log.note}"
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {pendingDeleteId === log.id ? (
                        <div className="flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-150">
                          <button
                            onClick={() => {
                              onDeleteLog(log.id);
                              setPendingDeleteId(null);
                            }}
                            className="bg-red-500 hover:bg-red-600 text-white font-mono font-bold text-[9px] px-2.5 py-1 rounded-xl shadow-sm transition-colors cursor-pointer"
                          >
                            Delete?
                          </button>
                          <button
                            onClick={() => setPendingDeleteId(null)}
                            className="bg-white/10 hover:bg-white/15 text-white/70 hover:text-white font-mono font-bold text-[9px] px-2.5 py-1 rounded-xl transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => setSelectedLogForDetail(isDetailOpen ? null : log.id)}
                            className="text-[9px] font-mono font-bold text-white/70 hover:text-white px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/15 transition-colors cursor-pointer border border-white/10"
                          >
                            {isDetailOpen ? 'Collapse' : 'Details'}
                          </button>
                          <button
                            onClick={() => handleStartEdit(log)}
                            className="text-white/40 hover:text-emerald-400 p-1.5 rounded-xl hover:bg-white/10 cursor-pointer active:scale-95 transition-all"
                            title="Edit entry"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => setPendingDeleteId(log.id)}
                            className="text-white/40 hover:text-red-400 p-1.5 rounded-xl hover:bg-white/10 cursor-pointer active:scale-95 transition-all"
                            title="Delete entry"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Highlights Row - Separated Primary Weight Measurement */}
                  <div className="flex items-center justify-between bg-white/[0.04] p-3 rounded-2xl border border-white/10">
                    <div>
                      <span className="text-[8px] font-mono font-bold uppercase text-white/40 block">Weight</span>
                      {log.weight !== undefined ? (
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="text-base font-bold text-white font-mono">{log.weight}</span>
                          <span className="text-[10px] text-white/50 font-mono">{preferences.weightUnit}</span>
                          {(() => {
                            const delta = getMeasurementDelta(idx, 'weight');
                            if (!delta) return null;
                            return (
                              <span className={`text-[10px] font-mono font-bold ${delta.diff > 0 ? 'text-emerald-400' : delta.diff < 0 ? 'text-red-400' : 'text-white/40'}`}>
                                ({delta.formatted})
                              </span>
                            );
                          })()}
                        </div>
                      ) : (
                        <span className="text-[10px] font-mono text-white/40">—</span>
                      )}
                    </div>

                    <div className="text-right flex items-center gap-2">
                      {circCount > 0 ? (
                        <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/20">
                          +{circCount} circumference {circCount === 1 ? 'part' : 'parts'}
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono text-white/40">Weight only</span>
                      )}
                    </div>
                  </div>

                  {/* Detail expansion representing chest, waist, back, thighs, calves etc. */}
                  {isDetailOpen && (
                    <div className="pt-3 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 animate-in fade-in duration-150">
                      {[
                        { key: 'arms', label: 'Arms / Biceps' },
                        { key: 'chest', label: 'Chest' },
                        { key: 'back', label: 'Back / Shoulders' },
                        { key: 'waist', label: 'Waist' },
                        { key: 'thighs', label: 'Thighs' },
                        { key: 'calves', label: 'Calves' },
                      ].map(({ key, label }) => {
                        const val = log[key as keyof BodyMeasurementLog] as number | undefined;
                        const delta = getMeasurementDelta(idx, key as keyof Omit<BodyMeasurementLog, 'id' | 'date' | 'note'>);
                        return (
                          <div key={key}>
                            <span className="text-[8px] font-mono font-bold uppercase text-white/50 block">{label}</span>
                            {val !== undefined ? (
                              <div className="flex items-baseline gap-1">
                                <span className="text-xs font-bold text-white font-mono">{val}</span>
                                <span className="text-[9px] text-white/50 font-mono">{preferences.sizeUnit}</span>
                                {delta && (
                                  <span className={`text-[9px] font-mono font-bold ${delta.diff > 0 ? 'text-emerald-400' : delta.diff < 0 ? 'text-red-400' : 'text-white/40'}`}>
                                    ({delta.formatted})
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[9px] font-mono text-white/40">—</span>
                            )}
                          </div>
                        );
                      })}

                      {log.note && (
                        <div className="col-span-2 sm:col-span-3 bg-white/[0.04] p-3 rounded-xl border border-white/10 mt-1">
                          <span className="text-[8px] font-mono font-bold uppercase text-white/40 block mb-0.5">Notes</span>
                          <p className="text-[11px] text-white/80 leading-relaxed font-sans">{log.note}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
