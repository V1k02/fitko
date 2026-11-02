import React, { useState, useEffect } from 'react';
import { WorkoutGroup } from '../types';
import { X, Save, Layers } from 'lucide-react';

interface GroupModalProps {
  group?: WorkoutGroup | null; // undefined/null indicates creating a new split group
  onSave: (name: string) => void;
  onClose: () => void;
}

export const GroupModal: React.FC<GroupModalProps> = ({
  group,
  onSave,
  onClose,
}) => {
  const isEdit = !!group && !!group.id;
  const [name, setName] = useState('');

  useEffect(() => {
    if (group) {
      setName(group.name);
    } else {
      setName('');
    }
  }, [group]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim());
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div 
        id="modal-group"
        className="w-full max-w-sm glass-primary border border-white/15 rounded-3xl overflow-hidden shadow-2xl flex flex-col select-none"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-white/10 bg-white/[0.03]">
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-500/15 p-2 rounded-xl text-emerald-400 border border-emerald-500/20">
              <Layers size={18} />
            </div>
            <h3 className="text-sm font-bold text-white uppercase tracking-tight font-mono">
              {isEdit ? 'Rename Split' : 'Add Split'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white p-1.5 rounded-xl hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50 block">
              Split Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Push Day, Leg Day, Pull Day"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white/[0.06] hover:bg-white/[0.09] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-2xl py-3 px-4 text-base sm:text-xs font-semibold text-white placeholder-white/30 transition focus:outline-none"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-4 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 rounded-2xl text-xs font-bold transition cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-2xl text-xs font-bold transition cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20"
            >
              <Save size={13} strokeWidth={2.5} />
              Save Split
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
