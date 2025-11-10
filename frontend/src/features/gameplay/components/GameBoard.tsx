import type { BoardCell } from '@/types/match';

interface GameBoardProps {
  label: string;
  board?: BoardCell[][];
  disabled?: boolean;
  onSelect?: (cell: BoardCell) => void;
}

const defaultBoard: BoardCell[][] = Array.from({ length: 10 }).map((_, y) =>
  Array.from({ length: 10 }).map((__, x) => ({
    x,
    y,
    state: 'unknown' as const,
  })),
);

export function GameBoard({
  label,
  board = defaultBoard,
  disabled,
  onSelect,
}: GameBoardProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
        {label}
      </p>
      <div className="grid gap-1 rounded-2xl border border-white/10 bg-slate-900/70 p-3">
        {board.map((row, rowIndex) => (
          <div key={rowIndex} className="flex gap-1">
            {row.map((cell) => (
              <button
                key={`${cell.x}-${cell.y}`}
                type="button"
                disabled={disabled}
                onClick={() => onSelect?.(cell)}
                className={`h-8 w-8 rounded-lg border border-white/5 text-xs font-semibold ${
                  cell.state === 'hit'
                    ? 'bg-rose-500/60'
                    : cell.state === 'miss'
                      ? 'bg-slate-700/80'
                      : cell.state === 'ship'
                        ? 'bg-emerald-500/30'
                        : 'bg-white/5 hover:bg-white/10'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
