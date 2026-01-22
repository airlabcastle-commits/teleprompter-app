import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  Settings, 
  Type, 
  Zap, 
  RotateCcw, 
  ArrowLeft,
  FastForward,
  Clock,
  Hash
} from 'lucide-react';

// --- Constants & Helper Functions ---

const DEFAULT_TEXT = `Welcome to the Smart Teleprompter.

This tool helps you read scripts naturally.
[00:00-00:15]
You can now use time cues to track your pacing. The badge above is a timestamp marker. It won't stop the scroll, but it helps you know if you are on time.

[pause: 3]
I just paused for 3 seconds. Now I'm back.

[00:30]
We should be at the 30-second mark now.

You can also change the pacing for complex sections.
[speed: 0.5]
This section scrolls slowly (50% speed) for emphasis.
[speed: 1]

Back to normal speed!
[1:00]
End of demo script.`;

// Regex to identify tags:
// Group 1: command (pause/speed)
// Group 2: value for command
// Group 3: timestamp (e.g. 1:00 or 1:00-1:30)
const TAG_REGEX = /\[(?:(pause|speed):\s*([\d\.]+)|(\d{1,2}:\d{2}(?:-\d{1,2}:\d{2})?))\]/gi;

/**
 * Parses text into an array of segments (text content, commands, or timestamps).
 */
const parseScript = (text) => {
  const segments = [];
  let lastIndex = 0;
  let match;

  // Reset regex state
  TAG_REGEX.lastIndex = 0;

  while ((match = TAG_REGEX.exec(text)) !== null) {
    // Add text before the tag
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: text.substring(lastIndex, match.index),
      });
    }

    if (match[1]) {
      // It's a command (pause/speed)
      const command = match[1].toLowerCase();
      const value = parseFloat(match[2]);
      segments.push({
        type: 'command',
        command,
        value,
        raw: match[0]
      });
    } else if (match[3]) {
      // It's a timestamp
      segments.push({
        type: 'timestamp',
        content: match[3],
        raw: match[0]
      });
    }

    lastIndex = TAG_REGEX.lastIndex;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      content: text.substring(lastIndex),
    });
  }

  return segments;
};

// --- Components ---

export default function TeleprompterApp() {
  const [mode, setMode] = useState('edit'); // 'edit' | 'prompt'
  const [text, setText] = useState(DEFAULT_TEXT);
  const [settings, setSettings] = useState({
    baseSpeed: 2, // pixels per frame (approx)
    fontSize: 48,
    mirror: false,
    focusMode: true,
    bgColor: '#000000',
    textColor: '#ffffff',
  });

  const handleStart = () => setMode('prompt');
  const handleEdit = () => setMode('edit');

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-blue-500 selection:text-white overflow-hidden">
      {mode === 'edit' ? (
        <Editor 
          text={text} 
          setText={setText} 
          onStart={handleStart} 
          settings={settings}
          setSettings={setSettings}
        />
      ) : (
        <Prompter 
          text={text} 
          onExit={handleEdit} 
          settings={settings} 
        />
      )}
    </div>
  );
}

// --- Editor View ---

function Editor({ text, setText, onStart, settings, setSettings }) {
  const textareaRef = useRef(null);

  const insertTag = (tag) => {
    const el = textareaRef.current;
    if (!el) return;
    
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const newText = text.substring(0, start) + tag + text.substring(end);
    
    setText(newText);
    
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + tag.length, start + tag.length);
    }, 0);
  };

  return (
    <div className="flex flex-col h-screen max-w-5xl mx-auto p-4 md:p-8">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Smart Teleprompter
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Editor Mode: Insert tags for automation.
          </p>
        </div>
        <button 
          onClick={onStart}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-full font-semibold transition-all shadow-lg shadow-blue-900/50 hover:scale-105"
        >
          <Play size={20} fill="currentColor" />
          Start Prompter
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 flex-1 min-h-0">
        {/* Main Editor */}
        <div className="md:col-span-8 flex flex-col gap-4 min-h-0">
          <div className="flex gap-2 pb-2 overflow-x-auto no-scrollbar">
            <TagButton 
              icon={<Clock size={14} />} 
              label="Pause 3s" 
              onClick={() => insertTag('[pause: 3]')} 
              color="bg-amber-500/20 text-amber-300 border-amber-500/30"
            />
            <TagButton 
              icon={<FastForward size={14} />} 
              label="Slow (0.5x)" 
              onClick={() => insertTag('[speed: 0.5]')} 
              color="bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
            />
            <TagButton 
              icon={<FastForward size={14} />} 
              label="Normal (1x)" 
              onClick={() => insertTag('[speed: 1]')} 
              color="bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
            />
             <TagButton 
              icon={<Hash size={14} />} 
              label="Time [00:00]" 
              onClick={() => insertTag('[00:00]')} 
              color="bg-purple-500/20 text-purple-300 border-purple-500/30"
            />
          </div>
          <div className="relative flex-1 bg-slate-800 rounded-xl overflow-hidden border border-slate-700 shadow-inner">
             <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full h-full bg-transparent p-6 text-lg leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 font-mono text-slate-300"
              placeholder="Enter your script here..."
            />
            <div className="absolute bottom-4 right-4 text-xs text-slate-500 pointer-events-none">
              {text.length} chars
            </div>
          </div>
        </div>

        {/* Settings Panel */}
        <div className="md:col-span-4 bg-slate-800 rounded-xl p-6 border border-slate-700 h-fit">
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <Settings size={20} /> Configuration
          </h2>
          
          <div className="space-y-6">
            <SettingControl label="Base Speed">
              <input 
                type="range" 
                min="0.5" 
                max="5" 
                step="0.1" 
                value={settings.baseSpeed} 
                onChange={(e) => setSettings({...settings, baseSpeed: parseFloat(e.target.value)})}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-xs text-slate-400 mt-1">
                <span>Slow</span>
                <span>{settings.baseSpeed}x</span>
                <span>Fast</span>
              </div>
            </SettingControl>

            <SettingControl label="Font Size">
              <div className="flex items-center gap-4">
                <Type size={16} className="text-slate-400" />
                <input 
                  type="range" 
                  min="24" 
                  max="96" 
                  step="4" 
                  value={settings.fontSize} 
                  onChange={(e) => setSettings({...settings, fontSize: parseInt(e.target.value)})}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
                <span className="text-sm w-8">{settings.fontSize}</span>
              </div>
            </SettingControl>

            <div className="flex flex-col gap-3">
              <Toggle 
                label="Mirror Text" 
                active={settings.mirror} 
                onClick={() => setSettings({...settings, mirror: !settings.mirror})}
                icon={<RotateCcw size={16} />}
              />
              <Toggle 
                label="Focus Mode" 
                active={settings.focusMode} 
                onClick={() => setSettings({...settings, focusMode: !settings.focusMode})}
                icon={<Zap size={16} />}
              />
            </div>
            
            <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-500/20 text-sm text-blue-200">
              <p className="font-semibold mb-1 flex items-center gap-2"><Zap size={14}/> Supported Tags:</p>
              <ul className="list-disc pl-4 space-y-1 text-blue-300/80">
                <li><code>[pause: 3]</code> Halt for 3s</li>
                <li><code>[speed: 0.5]</code> 50% speed</li>
                <li><code>[1:00]</code> Time Marker</li>
                <li><code>[1:00-1:30]</code> Time Range</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TagButton({ label, onClick, color, icon }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all hover:brightness-110 whitespace-nowrap ${color}`}
    >
      {icon}
      {label}
    </button>
  );
}

function SettingControl({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-400 mb-2">{label}</label>
      {children}
    </div>
  );
}

function Toggle({ label, active, onClick, icon }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
        active 
        ? 'bg-blue-600 border-blue-500 text-white' 
        : 'bg-slate-700/50 border-slate-700 text-slate-300 hover:bg-slate-700'
      }`}
    >
      <span className="flex items-center gap-2">{icon} {label}</span>
      <div className={`w-10 h-5 rounded-full relative transition-colors ${active ? 'bg-blue-400' : 'bg-slate-600'}`}>
        <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${active ? 'left-6' : 'left-1'}`} />
      </div>
    </button>
  );
}

// --- Prompter View (The Engine) ---

function Prompter({ text, onExit, settings }) {
  const containerRef = useRef(null);
  const animationFrameRef = useRef(null);
  const lastTimeRef = useRef(0);
  
  // State
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [pauseUntil, setPauseUntil] = useState(0); 
  const [segments, setSegments] = useState([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  
  // Tracks processed command indices
  const processedCommandsRef = useRef(new Set());
  
  // Timer Refs
  const startTimeRef = useRef(null);
  const pausedDurationRef = useRef(0);
  const lastPauseStartRef = useRef(null);

  // Initial Parse
  useEffect(() => {
    setSegments(parseScript(text));
  }, [text]);

  // --- FIXED TIMER LOGIC ---
  useEffect(() => {
    let interval;
    if (isPlaying) {
      // 1. Initial Start
      if (!startTimeRef.current) {
        startTimeRef.current = Date.now();
      }

      // 2. Resuming from a manual pause
      if (lastPauseStartRef.current) {
        const pauseDuration = Date.now() - lastPauseStartRef.current;
        pausedDurationRef.current += pauseDuration;
        lastPauseStartRef.current = null;
      }

      interval = setInterval(() => {
        const now = Date.now();
        // Total Time = (Current Time) - (Start Time) - (Total Paused Duration)
        const totalElapsed = now - startTimeRef.current - pausedDurationRef.current;
        setElapsedTime(totalElapsed > 0 ? totalElapsed : 0);
      }, 100);
      
    } else {
      // 3. Pausing
      // We only track the pause start time if the timer has actually started.
      // This prevents the bug where the timer counts "paused time" before the first play.
      if (startTimeRef.current && !lastPauseStartRef.current) {
        lastPauseStartRef.current = Date.now();
      }
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Format milliseconds to MM:SS
  const formatTime = (ms) => {
    if (ms < 0) ms = 0;
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / 1000 / 60));
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // The Game Loop (Animation)
  const animate = useCallback((time) => {
    if (!lastTimeRef.current) lastTimeRef.current = time;
    lastTimeRef.current = time;

    if (isPlaying && containerRef.current) {
      const now = Date.now();
      
      // 1. Check Smart Pause
      if (now < pauseUntil) {
        // Active smart pause
      } else {
        // 2. Scan for commands
        const containerHeight = containerRef.current.clientHeight;
        const triggerOffset = containerHeight * 0.4;
        const currentScroll = containerRef.current.scrollTop;
        const triggerLine = currentScroll + triggerOffset;

        const markers = document.getElementsByClassName('command-marker');
        
        for (let marker of markers) {
          const index = parseInt(marker.dataset.index);
          
          if (processedCommandsRef.current.has(index)) continue;

          // Check intersection
          if (marker.offsetTop < triggerLine) {
            const command = marker.dataset.command;
            const value = parseFloat(marker.dataset.value);

            if (command === 'pause') {
              setPauseUntil(Date.now() + (value * 1000));
            } else if (command === 'speed') {
              setSpeedMultiplier(value);
            }

            processedCommandsRef.current.add(index);
          }
        }

        // 3. Scroll
        const pixelsPerFrame = settings.baseSpeed * speedMultiplier; 
        containerRef.current.scrollTop += pixelsPerFrame;
      }
    }

    animationFrameRef.current = requestAnimationFrame(animate);
  }, [isPlaying, pauseUntil, settings.baseSpeed, speedMultiplier]);

  useEffect(() => {
    animationFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [animate]);

  // Reset
  const handleRestart = () => {
    if (containerRef.current) containerRef.current.scrollTop = 0;
    setPauseUntil(0);
    processedCommandsRef.current.clear();
    setSpeedMultiplier(1);
    
    // Reset Timer Fully
    setElapsedTime(0);
    startTimeRef.current = null;
    pausedDurationRef.current = 0;
    lastPauseStartRef.current = null;
    
    setIsPlaying(false);
  };

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(p => !p);
      }
      if (e.code === 'Escape') onExit();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onExit]);

  const isPausing = Date.now() < pauseUntil;

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* HUD / Overlay */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start z-10 bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-300 group">
        <button 
          onClick={onExit} 
          className="flex items-center gap-2 text-white/70 hover:text-white bg-black/50 px-4 py-2 rounded-full backdrop-blur-sm"
        >
          <ArrowLeft size={20} /> Edit
        </button>
        
        <div className="flex flex-col items-end gap-2">
           <div className="flex gap-2">
             <div className={`px-4 py-2 rounded-lg backdrop-blur-sm text-sm font-mono border flex items-center gap-2 transition-colors ${isPlaying ? 'bg-purple-900/40 border-purple-500/50 text-purple-200' : 'bg-black/50 border-white/10 text-slate-400'}`}>
                <Clock size={14} className={isPlaying ? "text-purple-300" : "text-slate-500"} />
                {formatTime(elapsedTime)}
             </div>
             <div className="bg-black/50 px-4 py-2 rounded-lg backdrop-blur-sm text-sm font-mono text-slate-300 border border-white/10">
                Speed: {(settings.baseSpeed * speedMultiplier).toFixed(1)}x
             </div>
           </div>
           <div className="text-xs text-white/40">Press SPACE to Play/Pause</div>
        </div>
      </div>

      {/* Reading Guide */}
      <div className="absolute top-[40%] left-0 right-0 flex items-center pointer-events-none z-20 opacity-50">
        <div className="h-[2px] w-8 bg-red-500"></div>
        <div className="flex-1 border-t border-dashed border-red-500/40"></div>
        <div className="h-[2px] w-8 bg-red-500"></div>
        <div className="absolute left-2 text-red-500 -mt-3">▶</div>
        <div className="absolute right-2 text-red-500 -mt-3">◀</div>
      </div>

      {/* Main Scroll Area */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-y-scroll no-scrollbar relative scroll-smooth"
        style={{ scrollBehavior: 'auto' }}
      >
        <div style={{ height: '40vh' }}></div>

        <div 
          className={`max-w-5xl mx-auto px-8 md:px-16 transition-all duration-300 origin-center`}
          style={{
            transform: settings.mirror ? 'scaleX(-1)' : 'none',
            fontSize: `${settings.fontSize}px`,
            lineHeight: '1.6',
            color: settings.textColor,
            textAlign: 'left'
          }}
        >
          {segments.map((seg, i) => {
            if (seg.type === 'command') {
              return (
                <span 
                  key={i}
                  data-index={i}
                  data-command={seg.command}
                  data-value={seg.value}
                  className="command-marker inline-block w-0 h-0"
                />
              );
            }
            if (seg.type === 'timestamp') {
              return (
                <div 
                  key={i} 
                  className="inline-block my-2 w-full text-left"
                >
                  <span 
                    className="inline-flex items-center gap-2 px-3 py-1 bg-purple-900/40 border border-purple-500/30 rounded-md text-purple-200 font-mono tracking-widest shadow-lg backdrop-blur-sm select-none"
                    style={{ fontSize: '0.4em', verticalAlign: 'middle' }}
                  >
                    <Clock size="1em" />
                    {seg.content}
                  </span>
                </div>
              );
            }
            return (
              <span key={i} className="whitespace-pre-wrap">
                {seg.content}
              </span>
            );
          })}
        </div>
        
        <div style={{ height: '80vh' }}></div>
      </div>

      {/* Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-6 px-8 py-4 bg-slate-900/90 backdrop-blur-md rounded-full border border-slate-700 shadow-2xl z-30 transform transition-transform hover:scale-105">
        <button 
          onClick={handleRestart}
          className="text-slate-400 hover:text-white transition-colors"
          title="Restart"
        >
          <RotateCcw size={24} />
        </button>

        <button 
          onClick={() => setIsPlaying(!isPlaying)}
          className={`w-14 h-14 flex items-center justify-center rounded-full transition-all ${
            isPlaying 
              ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-900/50' 
              : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-900/50'
          } shadow-lg`}
        >
          {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
        </button>

        <div className="flex flex-col items-center w-32">
          <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Live Speed</label>
          <input 
            type="range" 
            min="0.1" 
            max="3" 
            step="0.1"
            value={speedMultiplier}
            onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>
      </div>
      
      {/* Pause Notification */}
      {isPausing && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-40 animate-pulse">
          <div className="bg-black/60 backdrop-blur-sm px-6 py-3 rounded-xl border border-white/10 flex items-center gap-3">
             <div className="w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
             <span className="text-xl font-bold text-white tracking-widest uppercase">Smart Pause</span>
             <span className="font-mono text-red-400">{Math.ceil((pauseUntil - Date.now()) / 1000)}s</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Global Styles
const style = document.createElement('style');
style.textContent = `
  .no-scrollbar::-webkit-scrollbar {
    display: none;
  }
  .no-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
`;
document.head.appendChild(style);