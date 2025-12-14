import { useMemo } from 'react';
import type { MatchState } from '@/types/match';
import { Card } from '@/components/ui/Card';

interface MatchStatsPanelProps {
  match?: MatchState;
}

export function MatchStatsPanel({ match }: MatchStatsPanelProps) {
  const stats = useMemo(() => {
    if (!match) return null;

    // Calculate my performance (hits/misses on opponent board)
    let myHits = 0;
    let myMisses = 0;
    
    match.opponentBoard.forEach(row => {
      row.forEach(cell => {
        if (cell.state === 'hit' || cell.state === 'sunk') myHits++;
        if (cell.state === 'miss') myMisses++;
      });
    });

    // Calculate enemy performance (hits/misses on my board)
    let enemyHits = 0;
    let enemyMisses = 0;

    match.ownBoard.forEach(row => {
      row.forEach(cell => {
        if (cell.state === 'hit' || cell.state === 'sunk') enemyHits++;
        if (cell.state === 'miss') enemyMisses++;
      });
    });

    // Fleet status
    const myShipsSunk = match.fleet.filter(s => s.sunk).length;
    const myShipsTotal = match.fleet.length;
    
    // For opponent, we rely on fleet estimate or just what we've sunk
    // Depending on backend implementation, fleetEstimate might be populated
    const enemyShipsSunk = match.opponentFleetEstimate?.filter(s => s.sunk).length ?? 0;
    const enemyShipsTotal = match.opponentFleetEstimate?.length || 5; // Default to 5 if unknown

    return {
      myHits,
      myMisses,
      enemyHits,
      enemyMisses,
      myShipsAlive: myShipsTotal - myShipsSunk,
      myShipsTotal,
      enemyShipsAlive: enemyShipsTotal - enemyShipsSunk,
      enemyShipsTotal,
      myAccuracy: myHits + myMisses > 0 ? Math.round((myHits / (myHits + myMisses)) * 100) : 0,
    };
  }, [match]);

  if (!match || !stats) return null;

  return (
    <Card title="Battle Statistics">
      <div className="grid grid-cols-2 gap-4">
        {/* My Performance */}
        <div className="bg-slate-900/50 rounded-lg p-3 border border-white/5">
          <p className="text-[10px] uppercase tracking-wider text-brand-mint mb-2 font-bold text-center">Reference</p>
          <div className="flex justify-between items-end mb-1">
            <span className="text-xs text-slate-400">Hits</span>
            <span className="font-mono text-white text-sm">{stats.myHits}</span>
          </div>
          <div className="flex justify-between items-end mb-1">
            <span className="text-xs text-slate-400">Misses</span>
            <span className="font-mono text-white text-sm">{stats.myMisses}</span>
          </div>
          <div className="flex justify-between items-end">
            <span className="text-xs text-slate-400">Accuracy</span>
            <span className="font-mono text-brand-mint text-sm">{stats.myAccuracy}%</span>
          </div>
        </div>

        {/* Fleet Status */}
        <div className="bg-slate-900/50 rounded-lg p-3 border border-white/5">
          <p className="text-[10px] uppercase tracking-wider text-rose-400 mb-2 font-bold text-center">Fleets</p>
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-slate-300">My Ships</span>
            <div className="flex items-center gap-1">
              <span className="font-bold text-brand-mint">{stats.myShipsAlive}</span>
              <span className="text-xs text-slate-500">/{stats.myShipsTotal}</span>
            </div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-300">Enemy</span>
            <div className="flex items-center gap-1">
              <span className="font-bold text-rose-400">{stats.enemyShipsAlive}</span>
              <span className="text-xs text-slate-500">/{stats.enemyShipsTotal}</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
