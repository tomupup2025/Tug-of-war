import React, { useState, useEffect, useRef } from 'react';
import { 
  Gamepad2, 
  Users, 
  Trophy, 
  Timer,
  Settings,
  AlertTriangle
} from 'lucide-react';
import { GamePhase, Team, Player, GameConfig } from './types';
import { DEFAULT_CONFIG, MIN_DURATION, MAX_DURATION, COUNTDOWN_DURATION } from './constants';
import { motionService } from './services/motionService';
import { Button } from './components/Button';
import { BluetoothScan } from './components/BluetoothScan';
import { GameScreen } from './components/GameScreen';

function App() {
  // --- Game State ---
  const [phase, setPhase] = useState<GamePhase>(GamePhase.INIT);
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [timeLeft, setTimeLeft] = useState(0);
  const [localPlayer, setLocalPlayer] = useState<Player>({
    id: 'local-user',
    name: 'You',
    isHost: false,
    team: null,
    isReady: false,
    score: 0,
    isLocal: true
  });
  const [peers, setPeers] = useState<Player[]>([]);
  
  // Combine local and peers for full list
  const allPlayers = [localPlayer, ...peers];
  
  // Refs for intervals
  const gameLoopRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const botIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // --- Actions ---

  const initGame = (asHost: boolean) => {
    setLocalPlayer(prev => ({ ...prev, isHost: asHost }));
    setPhase(GamePhase.SCANNING); // Using SCANNING phase as "LOBBY SETUP"
  };

  const handleAddPeer = (name: string) => {
    setPeers(prev => [...prev, {
        id: `peer-${Date.now()}-${Math.random()}`,
        name,
        isHost: false,
        team: null,
        isReady: false,
        score: 0,
        isLocal: false
    }]);
  };

  const finishScanning = () => {
    setPhase(GamePhase.LOBBY);
  };

  const updateConfig = (newDuration: number) => {
    setConfig({ ...config, duration: newDuration });
  };

  const joinTeam = (team: Team) => {
    setLocalPlayer(prev => ({ ...prev, team, isReady: true }));
    // Simulate bots picking teams shortly after
    if (localPlayer.isHost) {
        setPeers(currentPeers => currentPeers.map((p, i) => ({
            ...p,
            team: i % 2 === 0 ? (team === 'A' ? 'B' : 'A') : team, // Distribute roughly opposite
            isReady: true
        })));
    }
  };

  const confirmTeamsAndStartCountdown = async () => {
    // Permission should already be granted in Lobby, but we double check or just proceed
    // The Lobby (BluetoothScan) component now enforces permission before proceeding.
    
    setPhase(GamePhase.COUNTDOWN);
    setTimeLeft(COUNTDOWN_DURATION);
  };

  // --- Effects ---

  // Countdown Logic
  useEffect(() => {
    if (phase === GamePhase.COUNTDOWN) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setPhase(GamePhase.PLAYING);
            return config.duration; // Set game duration
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [phase, config.duration]);

  // Game Playing Logic
  useEffect(() => {
    if (phase === GamePhase.PLAYING) {
      // 1. Main Timer
      gameLoopRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 0) {
            endGame();
            return 0;
          }
          return prev - 0.1; // Smoother updates for UI
        });
      }, 100);

      // 2. Bot Simulation (Make them score points)
      botIntervalRef.current = setInterval(() => {
         setPeers(currentPeers => currentPeers.map(p => ({
             ...p,
             score: p.score + (Math.random() > 0.4 ? 1 : 0) // Bots score randomly
         })));
      }, 150);

      return () => {
        if (gameLoopRef.current) clearInterval(gameLoopRef.current);
        if (botIntervalRef.current) clearInterval(botIntervalRef.current);
      };
    }
  }, [phase]);

  const handleLocalShake = (amount: number) => {
    if (phase !== GamePhase.PLAYING) return;
    setLocalPlayer(prev => ({ ...prev, score: prev.score + amount }));
  };

  const endGame = () => {
    setPhase(GamePhase.FINISHED);
    motionService.stopListening();
  };

  const resetGame = () => {
    setPhase(GamePhase.LOBBY);
    setTimeLeft(0);
    setLocalPlayer(prev => ({ ...prev, score: 0, isReady: false, team: null }));
    setPeers(prev => prev.map(p => ({ ...p, score: 0, team: null, isReady: false })));
  };

  // --- Render Helpers ---

  const renderInit = () => (
    <div className="flex flex-col items-center justify-center h-full p-8 animate-fade-in text-center space-y-10">
      <div className="space-y-2">
        <h1 className="text-5xl font-black italic bg-gradient-to-r from-teamA to-teamB bg-clip-text text-transparent pb-2">
          TUG OF WAR
        </h1>
        <p className="text-slate-400">Battle Link Edition</p>
      </div>

      <div className="relative w-64 h-32">
        <div className="absolute inset-x-0 top-1/2 h-2 bg-slate-700 -translate-y-1/2 rounded"></div>
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 bg-teamA rounded-full shadow-[0_0_15px_#ef4444]"></div>
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 bg-teamB rounded-full shadow-[0_0_15px_#3b82f6]"></div>
        <div className="absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 w-12 h-12 border-4 border-white bg-slate-800 rounded-full flex items-center justify-center">
             <span className="font-bold text-lg">VS</span>
        </div>
      </div>

      <div className="w-full max-w-xs space-y-4">
        <Button fullWidth onClick={() => initGame(true)} size="lg">
          Start Game
        </Button>
      </div>
      
      <p className="text-xs text-slate-500 max-w-xs">
         * For best experience on iOS, add to Home Screen.
      </p>
    </div>
  );

  const renderLobby = () => (
    <div className="flex flex-col h-full p-6">
       <div className="flex-none mb-6">
         <h2 className="text-2xl font-bold">Match Setup</h2>
         <p className="text-slate-400 text-sm">Configure your match</p>
       </div>

       <div className="flex-1 space-y-8">
         {/* Settings only visible to Host */}
         {localPlayer.isHost ? (
            <div className="bg-slate-800 p-4 rounded-xl space-y-4">
                <div className="flex items-center gap-2 text-yellow-400 mb-2">
                    <Settings className="w-5 h-5" />
                    <span className="font-bold">Match Duration</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-2xl font-mono font-bold w-16">{config.duration}s</span>
                    <input 
                        type="range" 
                        min={MIN_DURATION} 
                        max={MAX_DURATION} 
                        step={10}
                        value={config.duration}
                        onChange={(e) => updateConfig(Number(e.target.value))}
                        className="flex-1 ml-4 accent-yellow-400 h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
            </div>
         ) : (
             <div className="bg-slate-800 p-4 rounded-xl flex items-center gap-3">
                 <Timer className="w-6 h-6 text-slate-400" />
                 <div>
                     <div className="text-sm text-slate-400">Match Duration</div>
                     <div className="text-xl font-bold">{config.duration} seconds</div>
                 </div>
             </div>
         )}

         <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Players ({allPlayers.length})</h3>
            <div className="space-y-2">
                {allPlayers.map((p) => (
                    <div key={p.id} className="flex items-center justify-between bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                        <div className="flex items-center gap-3">
                            <Gamepad2 className="w-5 h-5 text-slate-500" />
                            <span>{p.name} {p.isLocal && '(You)'}</span>
                        </div>
                        {p.isHost && <span className="text-xs bg-yellow-400/20 text-yellow-400 px-2 py-1 rounded">HOST</span>}
                    </div>
                ))}
            </div>
         </div>
       </div>

       <div className="flex-none mt-4">
         <Button fullWidth onClick={() => setPhase(GamePhase.TEAM_SELECT)}>
            Proceed to Teams
         </Button>
       </div>
    </div>
  );

  const renderTeamSelect = () => (
    <div className="flex flex-col h-full">
        <div className="flex-none p-6 text-center">
            <h2 className="text-2xl font-bold">Choose Your Side</h2>
            <p className="text-slate-400">Tap to join a team</p>
        </div>

        <div className="flex-1 grid grid-rows-2 gap-1">
            {/* Team A Selection Area */}
            <div 
                onClick={() => joinTeam('A')}
                className={`relative flex flex-col items-center justify-center transition-all cursor-pointer ${localPlayer.team === 'A' ? 'bg-teamA flex-[1.5]' : 'bg-slate-800 flex-1 hover:bg-slate-700'}`}
            >
                <h3 className="text-3xl font-black uppercase mb-2">Team Red</h3>
                <div className="flex -space-x-2">
                    {allPlayers.filter(p => p.team === 'A').map(p => (
                        <div key={p.id} className="w-8 h-8 rounded-full bg-slate-900 border-2 border-white flex items-center justify-center text-xs font-bold" title={p.name}>
                            {p.name[0]}
                        </div>
                    ))}
                </div>
                {localPlayer.team === 'A' && <div className="absolute top-4 right-4 bg-white text-teamA p-1 rounded-full"><Users className="w-5 h-5" /></div>}
            </div>

            {/* Team B Selection Area */}
            <div 
                onClick={() => joinTeam('B')}
                className={`relative flex flex-col items-center justify-center transition-all cursor-pointer ${localPlayer.team === 'B' ? 'bg-teamB flex-[1.5]' : 'bg-slate-800 flex-1 hover:bg-slate-700'}`}
            >
                <h3 className="text-3xl font-black uppercase mb-2">Team Blue</h3>
                <div className="flex -space-x-2">
                    {allPlayers.filter(p => p.team === 'B').map(p => (
                        <div key={p.id} className="w-8 h-8 rounded-full bg-slate-900 border-2 border-white flex items-center justify-center text-xs font-bold" title={p.name}>
                            {p.name[0]}
                        </div>
                    ))}
                </div>
                {localPlayer.team === 'B' && <div className="absolute top-4 right-4 bg-white text-teamB p-1 rounded-full"><Users className="w-5 h-5" /></div>}
            </div>
        </div>

        <div className="flex-none p-6 bg-slate-900">
            <Button 
                fullWidth 
                disabled={!localPlayer.team} 
                onClick={confirmTeamsAndStartCountdown}
                className="animate-bounce"
            >
                {localPlayer.isHost ? "Start Match" : "Ready"}
            </Button>
        </div>
    </div>
  );

  const renderCountdown = () => (
    <div className="flex flex-col items-center justify-center h-full bg-slate-900">
        <div className="text-9xl font-black text-white animate-pulse">
            {timeLeft}
        </div>
        <p className="mt-8 text-xl text-yellow-400 font-bold uppercase tracking-widest">Get Ready to Shake!</p>
        <div className="mt-8 flex gap-8 opacity-50">
             <div className="w-16 h-16 bg-teamA rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
             <div className="w-16 h-16 bg-teamB rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
    </div>
  );

  const renderResult = () => {
    const scoreA = allPlayers.filter(p => p.team === 'A').reduce((acc, p) => acc + p.score, 0);
    const scoreB = allPlayers.filter(p => p.team === 'B').reduce((acc, p) => acc + p.score, 0);
    
    let winner: Team | 'DRAW' = 'DRAW';
    if (scoreA > scoreB) winner = 'A';
    if (scoreB > scoreA) winner = 'B';

    const isWinner = localPlayer.team === winner;

    return (
        <div className="flex flex-col h-full items-center justify-center p-8 text-center bg-slate-900">
            <div className="mb-8">
                {winner === 'A' && <div className="text-6xl font-black text-teamA mb-4">RED WINS!</div>}
                {winner === 'B' && <div className="text-6xl font-black text-teamB mb-4">BLUE WINS!</div>}
                {winner === 'DRAW' && <div className="text-6xl font-black text-white mb-4">DRAW!</div>}
                
                <div className="flex items-center justify-center gap-2 text-2xl font-bold text-white/80">
                    <span className="text-teamA">{scoreA}</span>
                    <span>-</span>
                    <span className="text-teamB">{scoreB}</span>
                </div>
            </div>

            <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-sm mb-8">
                 <h3 className="text-slate-400 text-sm mb-4 uppercase tracking-widest">Match Stats</h3>
                 <div className="space-y-3">
                     <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                         <span>Your Contribution</span>
                         <span className="font-mono font-bold">{Math.floor(localPlayer.score)} pts</span>
                     </div>
                     <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                         <span>Team MVP</span>
                         <span className="font-mono font-bold text-yellow-400">
                            {allPlayers.sort((a,b) => b.score - a.score)[0].name}
                         </span>
                     </div>
                 </div>
            </div>

            {isWinner && (
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden flex items-center justify-center">
                    <Trophy className="w-96 h-96 text-yellow-500/10 animate-pulse" />
                </div>
            )}

            <Button onClick={resetGame} size="lg" fullWidth>Play Again</Button>
        </div>
    );
  };

  return (
    <div className="h-full w-full max-w-md mx-auto bg-slate-900 shadow-2xl overflow-hidden relative font-sans">
      {phase === GamePhase.INIT && renderInit()}
      {phase === GamePhase.SCANNING && (
        <BluetoothScan 
            isHost={localPlayer.isHost} 
            onComplete={finishScanning} 
            onAddPeer={handleAddPeer}
            connectedCount={peers.length}
        />
      )}
      {phase === GamePhase.LOBBY && renderLobby()}
      {phase === GamePhase.TEAM_SELECT && renderTeamSelect()}
      {phase === GamePhase.COUNTDOWN && renderCountdown()}
      {phase === GamePhase.PLAYING && (
        <GameScreen 
            players={allPlayers} 
            duration={config.duration} 
            timeLeft={timeLeft}
            onShake={handleLocalShake}
            localPlayerId={localPlayer.id}
        />
      )}
      {phase === GamePhase.FINISHED && renderResult()}
    </div>
  );
}

export default App;