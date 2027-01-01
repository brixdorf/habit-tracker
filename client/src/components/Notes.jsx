import { useState } from 'react';
import { rectSortingStrategy } from '@dnd-kit/sortable';
import { SortableGroup, useSortableItem } from './SortableGroup.jsx';
import { Icon } from './Icon.jsx';

export function Notes({ notes, onCreate, onSave, onDelete, onPin, onReorder }) {
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);

  async function handleAdd(e) {
    e.preventDefault();
    setAdding(true);
    // A failed save keeps the draft, so the typed note isn't lost.
    if (await onCreate(draft)) setDraft('');
    setAdding(false);
  }

  return (
    <section className="mx-auto w-full max-w-2xl text-center">
      <h2 className="mb-3 text-lg font-bold">Notes</h2>

      <form onSubmit={handleAdd} className="mb-4 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a note for this month…"
          aria-label="Add a note for this month…"
          className="field"
        />
        <button type="submit" disabled={adding || !draft.trim()} className="btn btn-primary md:min-h-11">
          Add
        </button>
      </form>

      {notes.length === 0 && (
        <p className="text-muted">No notes for this month yet. Add one above to get started.</p>
      )}
      {[true, false].map((pinned) => {
        const group = notes.filter((n) => n.pinned === pinned);
        if (group.length === 0) return null;
        return (
          <div key={pinned} className="mb-4">
            {pinned && <h3 className="mb-2 text-sm font-semibold text-muted">Pinned</h3>}
            <SortableGroup
              ids={group.map((n) => n.id)}
              strategy={rectSortingStrategy}
              onReorder={(ids) => onReorder(pinned, ids)}
            >
              <ul className="flex flex-wrap items-start justify-center gap-2">
                {group.map((note) => (
                  <NoteCard key={note.id} note={note} onSave={onSave} onDelete={onDelete} onPin={onPin} />
                ))}
              </ul>
            </SortableGroup>
          </div>
        );
      })}
    </section>
  );
}

function NoteCard({ note, onSave, onDelete, onPin }) {
  // The text while it is edited, or null.
  const [draft, setDraft] = useState(null);
  const { itemProps, handle } = useSortableItem(note.id);
  const editing = draft !== null;

  async function handleSave() {
    if (draft.trim() === note.content || (await onSave(note, draft))) setDraft(null);
  }

  return (
    <li
      {...itemProps}
      className="w-full rounded-surface border border-line bg-surface p-2 text-left md:w-[calc(50%-0.25rem)] data-dragging:relative data-dragging:z-10 data-dragging:opacity-90"
    >
      {editing ? (
        <textarea
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={4}
          aria-label="Note"
          className="field py-2"
        />
      ) : (
        <p className="px-2 pt-1 whitespace-pre-wrap wrap-anywhere">{note.content}</p>
      )}
      <div className="mt-1 flex items-center justify-end gap-1">
        {editing ? (
          <>
            <button type="button" onClick={() => setDraft(null)} className="btn">
              Cancel
            </button>
            <button type="button" onClick={handleSave} disabled={!draft.trim()} className="btn btn-primary">
              Save
            </button>
          </>
        ) : (
          <>
            <span className="mr-auto">{handle}</span>
            <button
              type="button"
              onClick={() => onPin(note)}
              aria-label={note.pinned ? 'Unpin' : 'Pin'}
              className="btn-icon"
            >
              <Icon name="pin" className="size-4" filled={note.pinned} />
            </button>
            <button
              type="button"
              onClick={() => setDraft(note.content)}
              aria-label="Edit"
              className="btn-icon"
            >
              <Icon name="edit" className="size-4" />
            </button>
            <button type="button" onClick={() => onDelete(note)} aria-label="Delete" className="btn-icon">
              <Icon name="trash" className="size-4" />
            </button>
          </>
        )}
      </div>
    </li>
  );
}
