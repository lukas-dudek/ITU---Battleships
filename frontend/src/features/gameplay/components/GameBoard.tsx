import type { BoardCell } from '@/types/match';

interface GameBoardProps {
  label: string;
  board?: BoardCell[][];
  disabled?: boolean;
  isMyTurn?: boolean;
  onSelect?: (cell: BoardCell) => void;
}

const defaultBoard: BoardCell[][] = Array.from({ length: 10 }).map((_, y) =>
  Array.from({ length: 10 }).map((__, x) => ({
    x,
    y,
    state: 'unknown' as const,
  })),
);

function getCellStyle(cell: BoardCell, disabled: boolean, isMyTurn: boolean): string {
  const base = 'h-8 w-8 rounded-lg border text-xs font-semibold transition-all duration-150';

  switch (cell.state) {
    case 'hit':
      return `${base} border-rose-400/50 bg-rose-500/60 text-rose-100`;
    case 'sunk':
      return `${base} border-rose-600 bg-rose-600/80 text-white ring-2 ring-rose-400/50`;
    case 'miss':
      return `${base} border-slate-600/50 bg-slate-700/80 text-slate-400`;
    case 'ship':
      return `${base} border-emerald-400/50 bg-emerald-500/30 text-emerald-300`;
    default:
      if (disabled) {
        return `${base} border-white/5 bg-white/5 cursor-not-allowed`;
      }
      return `${base} border-white/5 bg-white/5 ${isMyTurn ? 'hover:bg-brand-mint/20 hover:border-brand-mint/50 cursor-crosshair' : 'cursor-not-allowed opacity-50'}`;
  }
}

export function GameBoard({
  label,
  board = defaultBoard,
  disabled = false,
  isMyTurn = true,
  onSelect,
  onDropCell,
}: GameBoardProps & { onDropCell?: (cell: BoardCell, shipId: string) => void }) {
  const handleCellClick = (cell: BoardCell) => {
    if (disabled || !isMyTurn) return;
    // Don't allow clicking on already-shot cells
    if (cell.state !== 'unknown') return;
    onSelect?.(cell);
  };

  const handleDragOver = (e: React.DragEvent, cell: BoardCell) => {
    if (disabled || !isMyTurn || !onDropCell) return;
    e.preventDefault(); // Necessary to allow dropping
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, cell: BoardCell) => {
    if (disabled || !isMyTurn || !onDropCell) return;
    e.preventDefault();
    const shipId = e.dataTransfer.getData('text/plain');
    if (shipId) {
      onDropCell(cell, shipId);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
          {label}
        </p>
        {!disabled && (
          <span className={`text-xs ${isMyTurn ? 'text-brand-mint' : 'text-slate-500'}`}>
            {isMyTurn ? '🎯 Your turn - click to fire!' : 'Waiting for opponent...'}
          </span>
        )}
      </div>
      <div className="grid gap-1 rounded-2xl border border-white/10 bg-slate-900/70 p-3">
        {board.map((row, rowIndex) => (
          <div key={rowIndex} className="flex gap-1">
            {row.map((cell) => (
              <button
                key={`${cell.x}-${cell.y}`}
                type="button"
                disabled={disabled || !isMyTurn || cell.state !== 'unknown'}
                onClick={() => handleCellClick(cell)}
                onDragOver={(e) => handleDragOver(e, cell)}
                onDrop={(e) => handleDrop(e, cell)}
                className={getCellStyle(cell, disabled, isMyTurn)}
              >
                {cell.state === 'hit' && '💥'}
                {cell.state === 'sunk' && '🔥'}
                {cell.state === 'miss' && '•'}
                {cell.lastPlayed && cell.state === 'unknown' && '?'}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
