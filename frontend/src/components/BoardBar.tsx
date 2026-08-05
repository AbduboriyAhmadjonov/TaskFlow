import { useState } from "react";
import { motion } from "motion/react";
import type { Board } from "../types/task";

type BoardBarProps = {
  boards: Board[];
  activeBoardId: string;
  onSelect: (id: string) => void;
  onCreate: (title: string) => Promise<void>;
  onDelete: (board: Board) => void;
};

const BoardBar = ({
  boards,
  activeBoardId,
  onSelect,
  onCreate,
  onDelete,
}: BoardBarProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeBoard = boards.find((board) => board._id === activeBoardId);

  const reset = () => {
    setIsCreating(false);
    setTitle("");
    setError("");
  };

  const handleCreate = async () => {
    const trimmed = title.trim();
    // Matches the MinLength(3) on CreateBoardDto so the error shows before the
    // request rather than after a 400.
    if (trimmed.length < 3) {
      setError("Board name must be at least 3 characters.");
      return;
    }
    try {
      setIsSubmitting(true);
      await onCreate(trimmed);
      reset();
    } catch {
      setError("Could not create that board.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {boards.map((board) => (
        <motion.button
          key={board._id}
          layout
          type="button"
          onClick={() => onSelect(board._id)}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            board._id === activeBoardId
              ? "bg-white text-sky-700 shadow-sm"
              : "bg-white/15 text-white hover:bg-white/25"
          }`}
        >
          {board.title}
        </motion.button>
      ))}

      {isCreating ? (
        <div className="flex items-center gap-2">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void handleCreate();
              if (event.key === "Escape") reset();
            }}
            placeholder="Board name"
            autoFocus
            className="rounded-full border border-white/30 bg-white/15 px-4 py-1.5 text-sm text-white placeholder-white/60 outline-none focus:border-white/60"
          />
          <button
            type="button"
            onClick={() => void handleCreate()}
            disabled={isSubmitting}
            className="rounded-full bg-emerald-500 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            {isSubmitting ? "Adding..." : "Add"}
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-full px-3 py-1.5 text-sm text-white/80 hover:text-white"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsCreating(true)}
          className="rounded-full border border-dashed border-white/40 px-4 py-1.5 text-sm font-medium text-white/80 transition hover:border-white/70 hover:text-white"
        >
          + New board
        </button>
      )}

      {/* Deleting the last board would leave the dashboard with nothing to show. */}
      {activeBoard && boards.length > 1 && !isCreating && (
        <button
          type="button"
          onClick={() => onDelete(activeBoard)}
          className="ml-auto rounded-full border border-white/20 px-3 py-1.5 text-xs font-medium text-white/70 transition hover:border-rose-300/60 hover:text-rose-200"
        >
          Delete “{activeBoard.title}”
        </button>
      )}

      {error ? (
        <p className="w-full text-xs text-rose-100">{error}</p>
      ) : null}
    </div>
  );
};

export default BoardBar;
