import { useState, type FormEvent } from 'react';
import type { EventItem } from '../api/types';
import { ErrorAlert } from './ErrorAlert';
import { Modal } from './Modal';

interface AddSeatsDialogProps {
  event: EventItem;
  onAdd: (seats: number) => Promise<unknown>;
  onClose: () => void;
}

export function AddSeatsDialog({ event, onAdd, onClose }: AddSeatsDialogProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const valid = /^\d+$/.test(text) && Number(text) >= 1;
  const showHint = text !== '' && !valid;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await onAdd(Number(text));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add seats.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Add seats"
      description={event.name}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="add-seats-form" className="btn-primary" disabled={!valid || busy}>
            {busy ? 'Adding…' : 'Add seats'}
          </button>
        </>
      }
    >
      <form id="add-seats-form" onSubmit={submit} noValidate className="space-y-3">
        {error && <ErrorAlert message={error} />}
        <label htmlFor="seats-to-add" className="field-label">
          Seats to add
        </label>
        <input
          id="seats-to-add"
          className="field-input"
          inputMode="numeric"
          value={text}
          onChange={(e) => setText(e.target.value.trim())}
          placeholder="50"
          aria-invalid={showHint}
          aria-describedby="seats-to-add-help"
        />
        <p id="seats-to-add-help" className={`text-sm ${showHint ? 'text-rose-600' : 'text-slate-500'}`}>
          {showHint
            ? 'Enter a whole number of at least 1.'
            : `Currently ${event.seatsAvailable} available${valid ? `, which becomes ${event.seatsAvailable + Number(text)}` : ''}.`}
        </p>
      </form>
    </Modal>
  );
}
