import React from 'react';
import { Smartphone, Plus, UserPlus, Zap } from 'lucide-react';
import { Button } from './Button';
import { motionService } from '../services/motionService';

interface BluetoothScanProps {
  isHost: boolean;
  onComplete: () => void;
  onAddPeer: (name: string) => void;
  connectedCount: number;
}

export const BluetoothScan: React.FC<BluetoothScanProps> = ({ 
    isHost, 
    onComplete, 
    onAddPeer,
    connectedCount 
}) => {
  const [permissionStatus, setPermissionStatus] = React.useState<'pending' | 'granted' | 'denied'>('pending');

  const handleAddBot = () => {
    const botNames = ["Iron-Arm", "The-Rock", "Pull-Master", "Tug-Bot-3000", "Grip-King"];
    const randomName = botNames[Math.floor(Math.random() * botNames.length)];
    onAddPeer(`${randomName} (AI)`);
  };

  const requestSensors = async () => {
    const result = await motionService.requestPermission();
    setPermissionStatus(result === 'granted' ? 'granted' : 'denied');
    if (result === 'denied') {
        alert("Sensors denied. Please check your phone settings (Privacy > Motion & Orientation) or reload via HTTPS.");
    }
  };

  return (
    <div className="flex flex-col h-full p-6 animate-fade-in">
      <div className="flex-none mb-8 text-center">
        <div className="mx-auto w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-4 border-2 border-slate-700">
            <Smartphone className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Game Lobby</h2>
        <p className="text-slate-400 text-sm">
          {isHost ? "Add players or bots to your game." : "Waiting for host..."}
        </p>
      </div>

      <div className="flex-1 space-y-4">
        {/* Sensor Permission - Crucial for iOS */}
        {permissionStatus !== 'granted' && (
            <div className="bg-yellow-500/10 border border-yellow-500/50 p-4 rounded-xl flex items-center justify-between">
                <div className="text-left">
                    <h3 className="text-yellow-400 font-bold text-sm">Required Permission</h3>
                    <p className="text-slate-400 text-xs">Allow access to gyroscope</p>
                </div>
                <Button size="sm" onClick={requestSensors} className="bg-yellow-500 hover:bg-yellow-600 text-white">
                    <Zap className="w-4 h-4 mr-1" />
                    Enable
                </Button>
            </div>
        )}

        {/* Player List Simulation */}
        <div className="bg-slate-800/50 rounded-xl p-4 min-h-[120px]">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Lobby Players ({connectedCount + 1})</h3>
            <div className="space-y-2">
                <div className="flex items-center gap-3 text-white">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>You (Host)</span>
                </div>
                {Array.from({ length: connectedCount }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 text-slate-300">
                         <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                         <span>Player/Bot #{i + 1}</span>
                    </div>
                ))}
            </div>
        </div>

        {isHost && (
            <Button 
                variant="secondary" 
                fullWidth 
                onClick={handleAddBot}
                className="border-dashed border-2 border-slate-600 bg-transparent hover:bg-slate-800"
            >
                <Plus className="w-5 h-5 mr-2" />
                Add AI Opponent
            </Button>
        )}
      </div>

      <div className="flex-none mt-6 space-y-3">
        <div className="text-xs text-center text-slate-500 mb-2">
            * Note: Browser limitations prevent direct Bluetooth P2P. 
            Use AI bots for standalone testing.
        </div>
        
        <Button 
            fullWidth 
            onClick={onComplete}
            disabled={permissionStatus !== 'granted'}
        >
            {permissionStatus === 'granted' ? "Continue to Teams" : "Enable Sensors First"}
        </Button>
      </div>
    </div>
  );
};