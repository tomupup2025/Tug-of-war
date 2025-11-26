import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity } from 'lucide-react';
import { Team, Player } from '../types';
import { SHAKE_THRESHOLD } from '../constants';
import { motionService } from '../services/motionService';

interface GameScreenProps {
  players: Player[];
  duration: number;
  timeLeft: number;
  onShake: (amount: number) => void;
  localPlayerId: string;
}

export const GameScreen: React.FC<GameScreenProps> = ({ 
  players, 
  duration, 
  timeLeft, 
  onShake,
  localPlayerId
}) => {
  const [shakeIntensity, setShakeIntensity] = useState(0);

  // Calculate team scores
  const scoreA = players.filter(p => p.team === 'A').reduce((acc, p) => acc + p.score, 0);
  const scoreB = players.filter(p => p.team === 'B').reduce((acc, p) => acc + p.score, 0);
  
  // Calculate rope position (-50 to 50)
  // Logic: Difference in score shifts the center. 
  // Needs normalization so it doesn't go off screen instantly.
  const totalScore = Math.max(scoreA + scoreB, 1);
  const diff = scoreB - scoreA;
  // Dynamic scaling: as scores get higher, it's harder to move the rope
  const ropePosition = Math.max(Math.min((diff / (totalScore * 0.5 + 50)) * 50, 45), -45); 

  useEffect(() => {
    // Start listening to motion
    motionService.startListening((intensity) => {
      onShake(1); // Simple count increment
      setShakeIntensity(intensity);
      
      // Reset intensity visual after a bit
      setTimeout(() => setShakeIntensity(0), 150);
    }, SHAKE_THRESHOLD, 100);

    return () => {
      motionService.stopListening();
    };
  }, [onShake]);

  const myPlayer = players.find(p => p.id === localPlayerId);

  return (
    <div className="flex flex-col h-full bg-slate-900 relative overflow-hidden">
      {/* Background Pulse Effect on Shake */}
      <div 
        className="absolute inset-0 bg-white pointer-events-none transition-opacity duration-75"
        style={{ opacity: shakeIntensity * 0.1 }} 
      />

      {/* Header Info */}
      <div className="flex-none p-4 flex justify-between items-center z-10 bg-slate-900/80 backdrop-blur">
        <div className="text-teamA font-black text-3xl">{scoreA}</div>
        <div className="flex flex-col items-center">
            <div className={`text-2xl font-bold font-mono ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
                {Math.floor(timeLeft)}s
            </div>
            <span className="text-xs text-slate-400 uppercase tracking-widest">Time Left</span>
        </div>
        <div className="text-teamB font-black text-3xl">{scoreB}</div>
      </div>

      {/* Game Area (Rope) */}
      <div className="flex-1 relative flex items-center justify-center">
        {/* Center Marker */}
        <div className="absolute top-0 bottom-0 w-1 bg-slate-700/50 dashed left-1/2 -translate-x-1/2 z-0"></div>

        {/* Rope Container */}
        <motion.div 
            className="w-full h-32 relative flex items-center"
            animate={{ x: `${ropePosition}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
        >
            {/* Left Rope (Team A) */}
            <div className="h-4 bg-teamA w-[150%] -ml-[50%] rounded-l-full shadow-[0_0_20px_rgba(239,68,68,0.5)]"></div>
            
            {/* Knot / Center Indicator */}
            <div className="w-12 h-12 bg-white rounded-full shadow-lg z-10 flex items-center justify-center border-4 border-slate-300 relative">
                {/* Knot texture */}
                <div className="w-8 h-8 rounded-full border-2 border-slate-400 border-dashed animate-spin-slow"></div>
            </div>

            {/* Right Rope (Team B) */}
            <div className="h-4 bg-teamB w-[150%] rounded-r-full shadow-[0_0_20px_rgba(59,130,246,0.5)]"></div>
        </motion.div>

        {/* Dynamic Feedback Text */}
        <AnimatePresence>
            {shakeIntensity > 2 && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.5, y: 50 }}
                    animate={{ opacity: 1, scale: 1.5, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute top-1/4 font-black text-yellow-400 text-4xl italic drop-shadow-md"
                >
                    PULL!
                </motion.div>
            )}
        </AnimatePresence>
      </div>

      {/* Player Instructions / Action Area */}
      <div className={`flex-none h-1/3 p-6 flex flex-col items-center justify-center z-10 transition-colors duration-300 ${myPlayer?.team === 'A' ? 'bg-gradient-to-t from-teamA/20 to-transparent' : 'bg-gradient-to-t from-teamB/20 to-transparent'}`}>
        <div className="w-24 h-24 rounded-full border-4 border-white/20 flex items-center justify-center mb-4 relative overflow-hidden">
             <Activity className={`w-12 h-12 text-white ${shakeIntensity > 0 ? 'animate-shake' : ''}`} />
             {/* Circular progress or filler based on intensity could go here */}
        </div>
        <h2 className="text-2xl font-bold uppercase tracking-wider animate-pulse-fast">
            Shake Your Phone!
        </h2>
        <p className="text-slate-400 text-sm mt-2">
            Team {myPlayer?.team === 'A' ? 'Red' : 'Blue'} needs you!
        </p>
      </div>
    </div>
  );
};
