import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Repeat, Volume2, Settings as SettingsIcon, Bookmark, Home as HomeIcon, Upload, ChevronRight, ChevronLeft, BookOpen, Clock, List, Trash2, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { Podcast, PodcastSegment, AppSettings } from './types';
import { processPodcastAudio } from './services/geminiService';

// --- Components ---

const Layout = ({ children, activeTab, onTabChange }: { children: React.ReactNode, activeTab: string, onTabChange: (tab: string) => void }) => {
  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans selection:bg-[#5A5A40] selection:text-white">
      <header className="sticky top-0 z-50 bg-[#F5F5F0]/80 backdrop-blur-md border-b border-[#141414]/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#5A5A40] rounded-full flex items-center justify-center text-white">
            <BookOpen size={18} />
          </div>
          <h1 className="text-lg font-serif italic font-semibold tracking-tight">Podcast English</h1>
        </div>
        <nav className="flex items-center gap-1">
          {[
            { id: 'home', icon: HomeIcon, label: '首页' },
            { id: 'practice', icon: Play, label: '练习' },
            { id: 'bookmarks', icon: Bookmark, label: '收藏' },
            { id: 'settings', icon: SettingsIcon, label: '设置' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full transition-all text-sm font-medium",
                activeTab === item.id 
                  ? "bg-[#5A5A40] text-white" 
                  : "hover:bg-[#141414]/5 text-[#141414]/60"
              )}
            >
              <item.icon size={16} />
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </nav>
      </header>
      <main className="max-w-4xl mx-auto p-4 pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [currentPodcast, setCurrentPodcast] = useState<Podcast | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    volume: 0.8,
    fontSize: 16,
    defaultSpeed: 1,
    autoPlayNext: true,
    showBilingual: true,
  });

  // Load from localStorage
  useEffect(() => {
    const savedPodcasts = localStorage.getItem('podcasts');
    if (savedPodcasts) {
      const parsed = JSON.parse(savedPodcasts);
      setPodcasts(parsed);
      if (parsed.length > 0) setCurrentPodcast(parsed[0]);
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('podcasts', JSON.stringify(podcasts));
  }, [podcasts]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = (event.target?.result as string).split(',')[1];
        const audioUrl = URL.createObjectURL(file);
        
        const result = await processPodcastAudio(base64, file.type);
        
        const newPodcast: Podcast = {
          id: Date.now().toString(),
          title: result.title || file.name,
          audioUrl: audioUrl,
          summary: result.summary || '',
          knowledgePoints: result.knowledgePoints || [],
          segments: (result.segments || []).map((s: any, i: number) => ({
            ...s,
            id: `seg-${Date.now()}-${i}`,
            isBookmarked: false,
            order: i,
          })),
          createdAt: Date.now(),
        };

        setPodcasts([newPodcast, ...podcasts]);
        setCurrentPodcast(newPodcast);
        setIsProcessing(false);
        setActiveTab('home');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error processing audio:', error);
      setIsProcessing(false);
      alert('处理音频失败，请重试。');
    }
  };

  const toggleBookmark = (segmentId: string) => {
    if (!currentPodcast) return;
    const updatedSegments = currentPodcast.segments.map(s => 
      s.id === segmentId ? { ...s, isBookmarked: !s.isBookmarked } : s
    );
    const updatedPodcast = { ...currentPodcast, segments: updatedSegments };
    setCurrentPodcast(updatedPodcast);
    setPodcasts(podcasts.map(p => p.id === updatedPodcast.id ? updatedPodcast : p));
  };

  const deletePodcast = (id: string) => {
    const filtered = podcasts.filter(p => p.id !== id);
    setPodcasts(filtered);
    if (currentPodcast?.id === id) {
      setCurrentPodcast(filtered.length > 0 ? filtered[0] : null);
    }
  };

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'home' && (
        <div className="space-y-8">
          {/* Upload Section */}
          <section className="bg-white rounded-3xl p-8 shadow-sm border border-[#141414]/5 text-center">
            <h2 className="text-2xl font-serif italic mb-2">开始精听练习</h2>
            <p className="text-[#141414]/60 mb-6">上传你的播客音频，我们将为你智能切分语义片段</p>
            
            <div className="relative inline-block">
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={isProcessing}
              />
              <button 
                className={cn(
                  "flex items-center gap-2 px-8 py-4 rounded-full bg-[#5A5A40] text-white font-semibold transition-all hover:scale-105 active:scale-95",
                  isProcessing && "opacity-50 cursor-not-allowed"
                )}
              >
                {isProcessing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    处理中...
                  </div>
                ) : (
                  <>
                    <Upload size={20} />
                    上传音频 (MP3/M4A)
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Current Podcast Info */}
          {currentPodcast && (
            <motion.section 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-serif italic">当前播客</h3>
                <button 
                  onClick={() => setActiveTab('practice')}
                  className="text-[#5A5A40] font-medium flex items-center gap-1 hover:underline"
                >
                  进入练习 <ChevronRight size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-4">
                  <div className="bg-white p-6 rounded-2xl border border-[#141414]/5">
                    <h4 className="text-xs uppercase tracking-widest text-[#141414]/40 font-bold mb-3">主题简介</h4>
                    <p className="leading-relaxed text-[#141414]/80">{currentPodcast.summary}</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-[#141414]/5">
                    <h4 className="text-xs uppercase tracking-widest text-[#141414]/40 font-bold mb-3">核心知识点</h4>
                    <ul className="space-y-2">
                      {currentPodcast.knowledgePoints.map((point, i) => (
                        <li key={i} className="flex gap-3 text-[#141414]/80">
                          <span className="text-[#5A5A40] font-serif italic">0{i+1}.</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="bg-[#5A5A40] text-white p-6 rounded-2xl shadow-lg">
                    <h4 className="text-xs uppercase tracking-widest text-white/60 font-bold mb-3">练习进度</h4>
                    <div className="text-3xl font-serif italic mb-1">
                      {currentPodcast.segments.filter(s => s.isBookmarked).length} / {currentPodcast.segments.length}
                    </div>
                    <p className="text-white/60 text-sm">已收藏难句</p>
                    <div className="mt-4 h-1.5 bg-white/20 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-white transition-all duration-500" 
                        style={{ width: `${(currentPodcast.segments.filter(s => s.isBookmarked).length / currentPodcast.segments.length) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          {/* History */}
          {podcasts.length > 1 && (
            <section className="space-y-4">
              <h3 className="text-xl font-serif italic">历史记录</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {podcasts.filter(p => p.id !== currentPodcast?.id).map(p => (
                  <div 
                    key={p.id}
                    className="bg-white p-4 rounded-2xl border border-[#141414]/5 flex items-center justify-between group"
                  >
                    <div 
                      className="flex-1 cursor-pointer"
                      onClick={() => { setCurrentPodcast(p); setActiveTab('home'); }}
                    >
                      <h4 className="font-medium line-clamp-1 group-hover:text-[#5A5A40] transition-colors">{p.title}</h4>
                      <p className="text-xs text-[#141414]/40 mt-1">{new Date(p.createdAt).toLocaleDateString()}</p>
                    </div>
                    <button 
                      onClick={() => deletePodcast(p.id)}
                      className="p-2 text-[#141414]/20 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === 'practice' && currentPodcast && (
        <PracticeView 
          podcast={currentPodcast} 
          settings={settings}
          onToggleBookmark={toggleBookmark}
        />
      )}

      {activeTab === 'practice' && !currentPodcast && (
        <div className="text-center py-20">
          <p className="text-[#141414]/40 mb-4">暂无正在练习的播客</p>
          <button onClick={() => setActiveTab('home')} className="text-[#5A5A40] font-medium">去上传音频</button>
        </div>
      )}

      {activeTab === 'bookmarks' && (
        <div className="space-y-6">
          <h2 className="text-2xl font-serif italic">收藏难句</h2>
          {podcasts.some(p => p.segments.some(s => s.isBookmarked)) ? (
            <div className="space-y-4">
              {podcasts.map(p => {
                const bookmarked = p.segments.filter(s => s.isBookmarked);
                if (bookmarked.length === 0) return null;
                return (
                  <div key={p.id} className="space-y-3">
                    <h3 className="text-sm font-bold text-[#141414]/40 uppercase tracking-widest">{p.title}</h3>
                    <div className="grid grid-cols-1 gap-3">
                      {bookmarked.map(s => (
                        <div key={s.id} className="bg-white p-4 rounded-2xl border border-[#141414]/5 flex items-center justify-between gap-4">
                          <div className="flex-1">
                            <p className="font-medium text-[#141414]/80">{s.text}</p>
                            <p className="text-sm text-[#141414]/40 mt-1 italic">{s.translation}</p>
                          </div>
                          <button 
                            onClick={() => {
                              setCurrentPodcast(p);
                              setActiveTab('practice');
                              // Logic to scroll to this segment could be added
                            }}
                            className="p-2 bg-[#5A5A40]/10 text-[#5A5A40] rounded-full hover:bg-[#5A5A40] hover:text-white transition-all"
                          >
                            <Play size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-[#141414]/40">暂无收藏片段</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-md mx-auto space-y-8">
          <h2 className="text-2xl font-serif italic">软件设置</h2>
          
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#141414]/40">播放设置</h3>
              <div className="bg-white p-6 rounded-2xl border border-[#141414]/5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">默认语速</span>
                  <select 
                    value={settings.defaultSpeed}
                    onChange={(e) => setSettings({ ...settings, defaultSpeed: parseFloat(e.target.value) })}
                    className="bg-[#F5F5F0] border-none rounded-lg px-2 py-1 text-sm outline-none"
                  >
                    {[0.5, 0.7, 0.8, 1.0, 1.2, 1.5, 2.0].map(s => (
                      <option key={s} value={s}>{s}x</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">自动播放下一句</span>
                  <button 
                    onClick={() => setSettings({ ...settings, autoPlayNext: !settings.autoPlayNext })}
                    className={cn(
                      "w-10 h-5 rounded-full transition-colors relative",
                      settings.autoPlayNext ? "bg-[#5A5A40]" : "bg-[#141414]/10"
                    )}
                  >
                    <div className={cn(
                      "absolute top-1 w-3 h-3 bg-white rounded-full transition-all",
                      settings.autoPlayNext ? "left-6" : "left-1"
                    )} />
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#141414]/40">显示设置</h3>
              <div className="bg-white p-6 rounded-2xl border border-[#141414]/5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">字体大小</span>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setSettings({...settings, fontSize: Math.max(12, settings.fontSize - 2)})} className="p-1 hover:bg-[#F5F5F0] rounded">-</button>
                    <span className="text-sm">{settings.fontSize}px</span>
                    <button onClick={() => setSettings({...settings, fontSize: Math.min(24, settings.fontSize + 2)})} className="p-1 hover:bg-[#F5F5F0] rounded">+</button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">显示双语字幕</span>
                  <button 
                    onClick={() => setSettings({ ...settings, showBilingual: !settings.showBilingual })}
                    className={cn(
                      "w-10 h-5 rounded-full transition-colors relative",
                      settings.showBilingual ? "bg-[#5A5A40]" : "bg-[#141414]/10"
                    )}
                  >
                    <div className={cn(
                      "absolute top-1 w-3 h-3 bg-white rounded-full transition-all",
                      settings.showBilingual ? "left-6" : "left-1"
                    )} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

// --- Practice View Component ---

const PracticeView = ({ podcast, settings, onToggleBookmark }: { podcast: Podcast, settings: AppSettings, onToggleBookmark: (id: string) => void }) => {
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(settings.defaultSpeed);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  const currentSegment = podcast.segments[currentSegmentIndex];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current && currentSegment) {
      audioRef.current.currentTime = currentSegment.startTime;
      if (isPlaying) audioRef.current.play();
    }
  }, [currentSegmentIndex]);

  const handleTimeUpdate = () => {
    if (!audioRef.current || !currentSegment) return;
    
    if (audioRef.current.currentTime >= currentSegment.endTime) {
      if (isLooping) {
        audioRef.current.currentTime = currentSegment.startTime;
        audioRef.current.play();
      } else if (settings.autoPlayNext && currentSegmentIndex < podcast.segments.length - 1) {
        setCurrentSegmentIndex(prev => prev + 1);
      } else {
        setIsPlaying(false);
        audioRef.current.pause();
      }
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      <audio 
        ref={audioRef}
        src={podcast.audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Subtitle Display */}
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-6">
        <motion.div 
          key={currentSegment.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-4"
        >
          <p 
            className="font-serif italic text-2xl md:text-4xl leading-tight font-medium"
            style={{ fontSize: `${settings.fontSize * 1.5}px` }}
          >
            {currentSegment.text}
          </p>
          {settings.showBilingual && (
            <p className="text-[#141414]/40 text-lg md:text-xl font-light">
              {currentSegment.translation}
            </p>
          )}
        </motion.div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-3xl p-6 shadow-xl border border-[#141414]/5 space-y-6">
        <div className="flex items-center justify-between text-xs font-bold text-[#141414]/40 uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <Clock size={14} />
            <span>{currentSegmentIndex + 1} / {podcast.segments.length}</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsLooping(!isLooping)}
              className={cn("transition-colors", isLooping ? "text-[#5A5A40]" : "hover:text-[#141414]")}
            >
              <Repeat size={18} />
            </button>
            <button 
              onClick={() => onToggleBookmark(currentSegment.id)}
              className={cn("transition-colors", currentSegment.isBookmarked ? "text-[#5A5A40] fill-[#5A5A40]" : "hover:text-[#141414]")}
            >
              <Bookmark size={18} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-8">
          <button 
            onClick={() => setCurrentSegmentIndex(Math.max(0, currentSegmentIndex - 1))}
            className="p-3 hover:bg-[#F5F5F0] rounded-full transition-colors"
          >
            <SkipBack size={24} />
          </button>
          
          <button 
            onClick={togglePlay}
            className="w-16 h-16 bg-[#5A5A40] text-white rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all"
          >
            {isPlaying ? <Pause size={32} /> : <Play size={32} className="ml-1" />}
          </button>

          <button 
            onClick={() => setCurrentSegmentIndex(Math.min(podcast.segments.length - 1, currentSegmentIndex + 1))}
            className="p-3 hover:bg-[#F5F5F0] rounded-full transition-colors"
          >
            <SkipForward size={24} />
          </button>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#141414]/40">语速</span>
            <div className="flex bg-[#F5F5F0] rounded-lg p-0.5">
              {[0.8, 1.0, 1.2, 1.5].map(rate => (
                <button
                  key={rate}
                  onClick={() => setPlaybackRate(rate)}
                  className={cn(
                    "px-3 py-1 text-xs font-bold rounded-md transition-all",
                    playbackRate === rate ? "bg-white shadow-sm text-[#5A5A40]" : "text-[#141414]/40 hover:text-[#141414]"
                  )}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Volume2 size={16} className="text-[#141414]/40" />
            <div className="w-24 h-1 bg-[#F5F5F0] rounded-full overflow-hidden">
              <div className="h-full bg-[#5A5A40]" style={{ width: '80%' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Segment List Drawer (Optional/Future) */}
      <div className="mt-4 overflow-x-auto flex gap-2 no-scrollbar pb-2">
        {podcast.segments.map((seg, idx) => (
          <button
            key={seg.id}
            onClick={() => setCurrentSegmentIndex(idx)}
            className={cn(
              "flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all",
              currentSegmentIndex === idx 
                ? "bg-[#5A5A40] text-white" 
                : "bg-white border border-[#141414]/5 text-[#141414]/40 hover:border-[#5A5A40]/30"
            )}
          >
            {idx + 1}
          </button>
        ))}
      </div>
    </div>
  );
};
