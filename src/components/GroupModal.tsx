import React, { useState, useEffect } from 'react';
import { WorkoutGroup } from '../types';
import { Button, Field } from './ui/controls';
import { Sheet } from './ui/Sheet';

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
    <Sheet
      id="modal-group"
      title={isEdit ? 'Rename split' : 'New split'}
      onClose={onClose}
      footer={
        <>
          <Button size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="group-form" variant="primary" size="lg" className="flex-1">
            {isEdit ? 'Save name' : 'Create split'}
          </Button>
        </>
      }
    >
      <form id="group-form" onSubmit={handleSubmit}>
        <Field label="Name" htmlFor="group-name">
          <input
            id="group-name"
            type="text"
            required
            autoFocus
            placeholder="Push day"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
          />
        </Field>
      </form>
    </Sheet>
  );
};
