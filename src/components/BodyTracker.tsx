import React, { useState, useEffect } from 'react';
import { BodyMeasurementLog, UserPreferences } from '../types';
import { WeightAnalyticsSection } from './WeightAnalyticsSection';
import { ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { longDate, plural, relativeDay, signed } from '../utils/display';
import { PageHeader } from './PageHeader';
import { Button, Field, Menu, Segmented } from './ui/controls';
import { Sheet } from './ui/Sheet';
import { Sparkline, TrendChart } from './ui/TrendChart';

type CircumferenceKey = 'arms' | 'chest' | 'back' | 'waist' | 'thighs' | 'calves';
type MetricKey = CircumferenceKey | 'weight';

const CIRCUMFERENCES: Array<{ key: CircumferenceKey; label: string; example: string }> = [
  { key: 'arms', label: 'Arms', example: '36.5' },
  { key: 'chest', label: 'Chest', example: '102' },
  { key: 'back', label: 'Back and shoulders', example: '114' },
  { key: 'waist', label: 'Waist', example: '84' },
  { key: 'thighs', label: 'Thighs', example: '58' },
  { key: 'calves', label: 'Calves', example: '38' },
];

const reveal = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const },
};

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
  const [editingLogId, setEditingLogId] = useState<string | null>(null);

  // Measurement whose chart is open
  const [openMetric, setOpenMetric] = useState<CircumferenceKey | null>(null);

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

  const sortedLogs = [...logs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  /** Recorded values of one metric, oldest first. */
  const getSeries = (key: MetricKey) =>
    [...sortedLogs]
      .reverse()
      .filter((l) => l[key] !== undefined)
      .map((l) => ({ id: l.id, date: new Date(l.date), value: l[key] as number }));

  /** Change against the previous log that recorded the same metric. */
  const getDelta = (index: number, key: MetricKey): number | null => {
    const current = sortedLogs[index][key];
    const prior = sortedLogs.slice(index + 1).find((l) => l[key] !== undefined)?.[key];
    if (current === undefined || prior === undefined) return null;
    return parseFloat((current - prior).toFixed(1));
  };

  const circumferenceInputs: Record<CircumferenceKey, [string, (v: string) => void]> = {
    arms: [arms, setArms],
    chest: [chest, setChest],
    back: [back, setBack],
    waist: [waist, setWaist],
    thighs: [thighs, setThighs],
    calves: [calves, setCalves],
  };

  const sizeUnitToggle = (
    <Segmented<'cm' | 'in'>
      label="Size unit"
      value={preferences.sizeUnit}
      onChange={(sizeUnit) => onUpdatePreferences({ ...preferences, sizeUnit })}
      options={[
        { value: 'cm', label: 'cm' },
        { value: 'in', label: 'in' },
      ]}
    />
  );

  return (
    <div>
      <PageHeader
        title={<h1 className="display text-[1.875rem] md:text-[2.5rem]">Body</h1>}
        meta={
          sortedLogs.length > 0
            ? `${plural(sortedLogs.length, 'entry', 'entries')}. Last measured ${relativeDay(new Date(sortedLogs[0].date))}.`
            : 'No measurements yet'
        }
        actions={
          <Button size="sm" variant="primary" onClick={() => setIsLoggingExpanded(true)}>
            <Plus size={18} aria-hidden="true" />
            Log body
          </Button>
        }
      />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start">
        <WeightAnalyticsSection logs={logs} preferences={preferences} onUpdatePreferences={onUpdatePreferences} />

        <section aria-labelledby="measurements-title">
          <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
            <h2 id="measurements-title" className="display text-xl">
              Measurements
            </h2>
            <div className="-my-1 [&>div]:bg-panel">{sizeUnitToggle}</div>
          </div>
          <ul className="divide-y divide-line rounded-panel bg-panel">
            {CIRCUMFERENCES.map(({ key, label }) => {
              const series = getSeries(key);
              const latest = series[series.length - 1];
              const change = series.length > 1 ? parseFloat((latest.value - series[0].value).toFixed(1)) : null;
              const isOpen = openMetric === key && series.length > 0;

              return (
                <li key={key}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    disabled={series.length === 0}
                    onClick={() => setOpenMetric(isOpen ? null : key)}
                    className="flex min-h-16 w-full items-center gap-4 px-5 py-2.5 text-left"
                  >
                    <span className="min-w-0 flex-1 font-semibold">{label}</span>
                    {latest ? (
                      <>
                        <Sparkline values={series.map((s) => s.value)} />
                        <span className="w-20 shrink-0 text-right">
                          <span className="block text-[1.0625rem] font-bold leading-tight">{latest.value}</span>
                          <span className="block text-sm text-muted">{change === null ? 'First' : signed(change)}</span>
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-faint">Not measured</span>
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div {...reveal} className="overflow-hidden">
                        <div className="px-5 pb-5">
                          <TrendChart
                            height={160}
                            ariaLabel={`${label} across ${plural(series.length, 'measurement')}`}
                            line={series.map((s) => ({
                              id: s.id,
                              t: s.date.getTime(),
                              v: s.value,
                              title: longDate(s.date),
                              value: `${s.value} ${preferences.sizeUnit}`,
                            }))}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="entries-title" className="lg:col-span-2">
          <h2 id="entries-title" className="display mb-3 text-xl">
            Entries
          </h2>
          {sortedLogs.length === 0 ? (
            <div className="rounded-panel bg-panel px-5 py-8">
              <p className="text-[0.9375rem] text-muted">Everything you log is listed here, newest first.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line rounded-panel bg-panel">
              {sortedLogs.map((log, idx) => {
                const isOpen = selectedLogForDetail === log.id;
                const recorded = CIRCUMFERENCES.filter(({ key }) => log[key] !== undefined);
                const weightDelta = getDelta(idx, 'weight');
                const hasDetail = recorded.length > 0 || Boolean(log.note);

                return (
                  <li key={log.id}>
                    <div className="flex items-center gap-1 pr-2 pl-5">
                      <button
                        type="button"
                        aria-expanded={hasDetail ? isOpen : undefined}
                        disabled={!hasDetail}
                        onClick={() => setSelectedLogForDetail(isOpen ? null : log.id)}
                        className="flex min-h-18 min-w-0 flex-1 cursor-pointer items-center gap-4 py-3 text-left disabled:cursor-default"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{longDate(new Date(log.date))}</span>
                          <span className="mt-0.5 block truncate text-sm text-muted">
                            {recorded.length > 0 ? plural(recorded.length, 'measurement') : 'Weight only'}
                          </span>
                        </span>
                        {log.weight !== undefined && (
                          <span className="text-right">
                            <span className="block text-[1.0625rem] font-bold leading-tight">
                              {log.weight} <span className="text-sm font-medium text-muted">{preferences.weightUnit}</span>
                            </span>
                            {weightDelta !== null && <span className="block text-sm text-muted">{signed(weightDelta)}</span>}
                          </span>
                        )}
                        {hasDetail && (
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={`shrink-0 text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                          />
                        )}
                      </button>
                      <Menu
                        label={`Options for ${longDate(new Date(log.date))}`}
                        items={[
                          { label: 'Edit entry', icon: <Pencil size={18} />, onSelect: () => handleStartEdit(log) },
                          {
                            label: 'Delete entry',
                            icon: <Trash2 size={18} />,
                            confirmLabel: 'Tap again to delete',
                            onSelect: () => onDeleteLog(log.id),
                          },
                        ]}
                      />
                    </div>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div {...reveal} className="overflow-hidden">
                          <div className="px-5 pb-5">
                            {recorded.length > 0 && (
                              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                                {recorded.map(({ key, label }) => {
                                  const delta = getDelta(idx, key);
                                  return (
                                    <div key={key}>
                                      <dt className="text-sm text-muted">{label}</dt>
                                      <dd className="mt-0.5 font-semibold">
                                        {log[key]} {preferences.sizeUnit}
                                        {delta !== null && (
                                          <span className="ml-2 text-sm font-medium text-muted">{signed(delta)}</span>
                                        )}
                                      </dd>
                                    </div>
                                  );
                                })}
                              </dl>
                            )}
                            {log.note && (
                              <p className="mt-4 max-w-prose text-[0.9375rem] leading-relaxed text-muted select-text">{log.note}</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <AnimatePresence>
        {isLoggingExpanded && (
          <Sheet
            key="body-form"
            title={editingLogId ? 'Edit entry' : 'Log body'}
            subtitle="Fill in what you measured. Skip the rest."
            onClose={resetFormState}
            footer={
              <>
                <Button size="lg" onClick={resetFormState}>
                  Cancel
                </Button>
                <Button type="submit" form="body-form" variant="primary" size="lg" className="flex-1">
                  {editingLogId ? 'Save changes' : 'Save entry'}
                </Button>
              </>
            }
          >
            <form id="body-form" onSubmit={handleSubmit} className="space-y-5">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <label htmlFor="body-weight" className="text-sm font-medium text-muted">
                    Body weight
                  </label>
                  <Segmented<'kg' | 'lbs'>
                    label="Weight unit"
                    value={preferences.weightUnit}
                    onChange={(weightUnit) => onUpdatePreferences({ ...preferences, weightUnit })}
                    options={[
                      { value: 'kg', label: 'kg' },
                      { value: 'lbs', label: 'lbs' },
                    ]}
                  />
                </div>
                <input
                  id="body-weight"
                  type="number"
                  inputMode="decimal"
                  step="0.05"
                  placeholder="78.4"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="field figure min-h-20! text-[2.5rem]!"
                />
              </div>

              <Field label="Date" htmlFor="body-date">
                <input
                  id="body-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="field"
                />
              </Field>

              <div className="border-y border-line">
                <button
                  type="button"
                  aria-expanded={isFormCircumferenceExpanded}
                  onClick={() => setIsFormCircumferenceExpanded(!isFormCircumferenceExpanded)}
                  className="flex min-h-14 w-full items-center justify-between gap-3 text-left font-semibold"
                >
                  Measurements
                  <ChevronDown
                    size={20}
                    aria-hidden="true"
                    className={`text-muted transition-transform duration-200 ${isFormCircumferenceExpanded ? 'rotate-180' : ''}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isFormCircumferenceExpanded && (
                    <motion.div {...reveal} className="overflow-hidden">
                      <div className="pb-5">
                        <div className="mb-4">{sizeUnitToggle}</div>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                          {CIRCUMFERENCES.map(({ key, label, example }) => {
                            const [value, setValue] = circumferenceInputs[key];
                            return (
                              <Field key={key} label={label} htmlFor={`body-${key}`}>
                                <input
                                  id={`body-${key}`}
                                  type="number"
                                  inputMode="decimal"
                                  step="0.1"
                                  placeholder={example}
                                  value={value}
                                  onChange={(e) => setValue(e.target.value)}
                                  className="field"
                                />
                              </Field>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Field label="Notes" htmlFor="body-note">
                <textarea
                  id="body-note"
                  placeholder="Diet phase, sleep, anything that matters"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  className="field resize-none"
                />
              </Field>
            </form>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
};
