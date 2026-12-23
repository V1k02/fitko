import React, { useState } from 'react';
import { UserPreferences } from '../types';
import { NATURE_BACKGROUNDS } from '../utils/natureBackgrounds';
import { Check, Download, ImageOff, RotateCcw, Trash2, Upload } from 'lucide-react';
import { PageHeader } from './PageHeader';
import { Button, Field, Segmented, Switch, buttonClass } from './ui/controls';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (updated: UserPreferences) => void;
  onExportData: () => void;
  onImportData: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearAllData: () => void;
  onRestoreSampleData?: () => void;
}

const Section: React.FC<{ title: string; description?: string; children: React.ReactNode }> = ({
  title,
  description,
  children,
}) => (
  <section className="grid gap-3 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
    <div className="lg:pt-1">
      <h2 className="display text-xl">{title}</h2>
      {description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>}
    </div>
    <div className="min-w-0 divide-y divide-line rounded-panel bg-panel">{children}</div>
  </section>
);

const Row: React.FC<{ id?: string; title: string; hint?: string; children: React.ReactNode }> = ({
  id,
  title,
  hint,
  children,
}) => (
  <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-3.5">
    <div className="min-w-0 flex-1 basis-40">
      <span id={id} className="block font-semibold">
        {title}
      </span>
      {hint && <span className="mt-0.5 block text-sm leading-snug text-muted">{hint}</span>}
    </div>
    {children}
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  onUpdatePreferences,
  onExportData,
  onImportData,
  onClearAllData,
  onRestoreSampleData,
}) => {
  const [pendingResetAlert, setPendingResetAlert] = useState<boolean>(false);
  const [pendingRestore, setPendingRestore] = useState<boolean>(false);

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
    <div>
      <PageHeader
        title={<h1 className="display text-[1.875rem] md:text-[2.5rem]">Settings</h1>}
        meta="Everything is stored on this device."
      />

      <div className="mt-8 space-y-10 lg:space-y-12">
        <Section title="Units and goals">
          <Row title="Weight">
            <Segmented<'kg' | 'lbs'>
              label="Weight unit"
              value={preferences.weightUnit}
              onChange={(weightUnit) => onUpdatePreferences({ ...preferences, weightUnit })}
              options={[
                { value: 'kg', label: 'kg' },
                { value: 'lbs', label: 'lbs' },
              ]}
            />
          </Row>
          <Row title="Size">
            <Segmented<'cm' | 'in'>
              label="Size unit"
              value={preferences.sizeUnit}
              onChange={(sizeUnit) => onUpdatePreferences({ ...preferences, sizeUnit })}
              options={[
                { value: 'cm', label: 'cm' },
                { value: 'in', label: 'in' },
              ]}
            />
          </Row>
          <div className="grid grid-cols-2 gap-3 px-5 py-5">
            <Field label={`Goal weight (${preferences.weightUnit})`} htmlFor="settings-target-weight">
              <input
                id="settings-target-weight"
                type="number"
                inputMode="decimal"
                step="0.5"
                placeholder="80"
                defaultValue={preferences.targetWeight || ''}
                onBlur={(e) => handleTargetWeightChange(e.target.value)}
                className="field"
              />
            </Field>
            <Field label={`Gain per week (${preferences.weightUnit})`} htmlFor="settings-target-rate">
              <input
                id="settings-target-rate"
                type="number"
                inputMode="decimal"
                step="0.05"
                placeholder="0.25"
                defaultValue={preferences.targetWeeklyRate || ''}
                onBlur={(e) => handleTargetRateChange(e.target.value)}
                className="field"
              />
            </Field>
          </div>
        </Section>

        <Section title="Scene" description="The landscape behind the top of each screen.">
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3" role="group" aria-label="Scene">
            {NATURE_BACKGROUNDS.map((photo) => {
              const isSelected = selectedBgId === photo.id;
              return (
                <button
                  key={photo.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectBackground(photo.id)}
                  className="group flex flex-col text-left"
                >
                  <span
                    className={`relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-raised transition-shadow ${
                      isSelected ? 'ring-2 ring-ivory ring-offset-3 ring-offset-panel' : ''
                    }`}
                  >
                    {photo.isSolidColor ? (
                      <span className="flex size-full items-center justify-center bg-ground text-faint">
                        <ImageOff size={24} strokeWidth={1.6} aria-hidden="true" />
                      </span>
                    ) : (
                      <img
                        src={photo.thumbnailUrl}
                        alt=""
                        className="size-full object-cover transition-transform duration-500 ease-out-expo group-hover:scale-105"
                        loading="lazy"
                      />
                    )}
                    {isSelected && (
                      <span className="absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-ivory text-ink">
                        <Check size={16} strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <span className={`mt-2.5 block text-sm leading-snug font-medium ${isSelected ? 'text-ivory' : 'text-muted'}`}>
                    {photo.title}
                  </span>
                </button>
              );
            })}
          </div>
          <Row title="Photo strength">
            <Segmented<'subtle' | 'balanced' | 'deep'>
              label="Photo strength"
              value={glassIntensity}
              onChange={handleSelectIntensity}
              options={[
                { value: 'deep', label: 'Dim' },
                { value: 'balanced', label: 'Balanced' },
                { value: 'subtle', label: 'Vivid' },
              ]}
            />
          </Row>
          <Row id="auto-rotate-label" title="Rotate scenes" hint="A new landscape every 3 minutes">
            <Switch
              checked={Boolean(preferences.autoRotateBackground)}
              onChange={handleToggleAutoRotate}
              labelledBy="auto-rotate-label"
            />
          </Row>
          <Row id="reduce-motion-label" title="Reduce motion" hint="Turns off slides, fades and crossfades">
            <Switch
              checked={Boolean(preferences.reduceMotion)}
              onChange={handleToggleReduceMotion}
              labelledBy="reduce-motion-label"
            />
          </Row>
        </Section>

        <Section title="Your data" description="Nothing is uploaded, so export a backup before you switch phones.">
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            <Button size="lg" onClick={onExportData}>
              <Download size={18} aria-hidden="true" />
              Export backup
            </Button>
            <label
              className={`${buttonClass('quiet', 'lg')} has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ivory`}
            >
              <Upload size={18} aria-hidden="true" />
              Import backup
              <input type="file" accept=".json" onChange={onImportData} className="sr-only" />
            </label>
          </div>

          {onRestoreSampleData && (
            <Row title="Sample lifts" hint="Replaces your current data with the example routine">
              <Button
                id="btn-restore-sample-lifts"
                size="sm"
                variant={pendingRestore ? 'danger' : 'quiet'}
                onBlur={() => setPendingRestore(false)}
                onClick={() => {
                  if (pendingRestore) onRestoreSampleData();
                  setPendingRestore(!pendingRestore);
                }}
              >
                <RotateCcw size={16} aria-hidden="true" />
                {pendingRestore ? 'Replace my data' : 'Restore'}
              </Button>
            </Row>
          )}

          {!pendingResetAlert ? (
            <Row title="Clear everything" hint="Deletes all lifts, splits, sessions and measurements">
              <Button id="btn-clear-all-data" size="sm" className="text-danger!" onClick={() => setPendingResetAlert(true)}>
                <Trash2 size={16} aria-hidden="true" />
                Clear
              </Button>
            </Row>
          ) : (
            <div className="px-5 py-5" role="alert">
              <p className="font-semibold">Delete all your data?</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Lifts, splits, sessions and body measurements are removed from this device. Without a backup there is no
                way to get them back.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Button
                  id="btn-confirm-clear-all"
                  variant="danger"
                  onClick={() => {
                    onClearAllData();
                    setPendingResetAlert(false);
                  }}
                >
                  Delete everything
                </Button>
                <Button id="btn-cancel-clear-all" onClick={() => setPendingResetAlert(false)}>
                  Keep my data
                </Button>
              </div>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
};
