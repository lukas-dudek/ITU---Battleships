import lod1x1 from '@/assets/lod_1x1.svg';
import lod2x1 from '@/assets/lod_2x1.svg';
import lod3x1 from '@/assets/lod_3x1.svg';

interface ShipSpriteProps {
  /** Ship size (number of grid cells) */
  size: number;
  /** Ship orientation */
  orientation?: 'horizontal' | 'vertical';
  /** Whether ship is selected for placement */
  isSelected?: boolean;
  /** Whether ship has been placed */
  isPlaced?: boolean;
  /** Whether ship is sunk */
  isSunk?: boolean;
  /** Scale multiplier (1 = grid size, 2 = double) */
  scale?: number;
  /** Fill parent container instead of using calculated sizing */
  fillContainer?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Whether to enable drag behavior */
  draggable?: boolean;
  /** Drag start handler */
  onDragStart?: (e: React.DragEvent) => void;
}

// Map ship size to SVG asset
function getShipSvg(size: number): string {
  if (size <= 1) return lod1x1;
  if (size === 2) return lod2x1;
  return lod3x1;
}

export function ShipSprite({
  size,
  orientation = 'horizontal',
  isSelected = false,
  isPlaced = false,
  isSunk = false,
  scale = 1,
  fillContainer = false,
  className = '',
  draggable = false,
  onDragStart,
}: ShipSpriteProps) {
  const svg = getShipSvg(size);
  
  // Visual state classes
  const stateClasses = [
    'transition-all duration-150',
    isSunk ? 'opacity-40 grayscale' : '',
    isSelected ? 'ring-2 ring-brand-mint ring-offset-1 ring-offset-slate-900 rounded' : '',
    isPlaced && !isSunk ? 'drop-shadow-lg' : '',
    draggable && !isSunk ? 'cursor-grab active:cursor-grabbing hover:scale-105' : '',
  ].join(' ');

  // Base cell size multiplied by scale
  // If fillContainer is true, we assume the parent container sets the bounds,
  // but we still need a base size for width/height ratio calculations.
  const baseSize = 40;
  const cellSize = baseSize * scale;
  
  // Ships span 'size' cells in their length direction
  const length = size * cellSize;
  // Width is 60% of a cell (thin ship) unless filling container
  // If filling container, we want it to look "fuller" so we use 80% or 100%
  const width = cellSize * (fillContainer ? 0.9 : 0.6);
  
  // Container dimensions depend on orientation
  // If fillContainer is true, we let the parent control dimensions (100%)
  const containerWidth = fillContainer ? '100%' : (orientation === 'horizontal' ? length : width);
  const containerHeight = fillContainer ? '100%' : (orientation === 'horizontal' ? width : length);

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      className={`${stateClasses} ${className} flex items-center justify-center`}
      style={{
        width: containerWidth,
        height: containerHeight,
      }}
    >
      <img
        src={svg}
        alt={`Ship (${size} cells)`}
        draggable={false}
        style={{
          // The SVG is vertical (tall). We always render it with vertical dimensions.
          // When orientation is horizontal, we just rotate it.
          // Using explicit pixel sizes is safest for rotation stability.
          // The image is always rendered vertically (its natural aspect ratio)
          // and then rotated if needed.
          width: width,
          height: length,
          
          objectFit: 'contain',
          transform: orientation === 'horizontal' ? 'rotate(-90deg)' : 'none',
        }}
      />
    </div>
  );
}



