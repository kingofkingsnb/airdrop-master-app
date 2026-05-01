import { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Plus, 
  Gamepad2, 
  Zap, 
  ShieldCheck, 
  Camera, 
  ExternalLink, 
  Info,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Send,
  ChevronRight,
  Menu,
  X,
  TrendingUp,
  Clock,
  Wallet,
  Bell,
  CheckSquare,
  Calculator,
  LayoutDashboard,
  Sparkles,
  Copy,
  Cpu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { Airdrop, Network, Category, AnalysisResult, ChatMessage, Task } from './types.ts';
import { fetchLatestAirdrops, analyzeScreenshot, askAirdropExpert, askGlobalExpert } from './services/geminiService.ts';
import { cn } from './lib/utils.ts';

import { Language, translations } from './translations.ts';

// Initial dummy data to show while fetching
const INITIAL_DROPS: Airdrop[] = [
  {
    id: 'hamster-kombat',
    name: 'Hamster Kombat',
    network: Network.TON,
    category: Category.TMA,
    description: 'The biggest tap-to-earn game on TON. Users accumulate coins and upgrade their crypto exchange.',
    potentialValue: 'High',
    status: 'Live',
    isTrending: true,
    difficulty: "Easy",
    activeFarmers: 250000000,
    tags: ['Tap', 'Social', 'Daily Combo'],
    guide: '# Hamster Kombat Guide\n\n1. Join the Telegram bot.\n2. Tap the hamster to earn coins.\n3. Upgrade cards to increase passive income.\n4. **Critical**: Focus on Profit per Hour (PPH) over total coins.'
  },
  {
    id: 'catizen',
    name: 'Catizen',
    network: Network.TON,
    category: Category.TMA,
    description: 'Play-to-earn cat cafe game on TON. Merge cats to level up and earn high rewards.',
    potentialValue: 'High',
    status: 'Live',
    isTrending: true,
    difficulty: "Medium",
    activeFarmers: 35000000,
    tags: ['Merge', 'GameFi', 'Airdrop'],
    guide: '# Catizen Guide\n\n1. Open the Catizen bot on Telegram.\n2. Purchase and merge cats to increase cafe level.\n3. Earn $vKitty and convert to $CATI later.\n4. Participate in the Launchpool for extra rewards.'
  },
  {
    id: 'tap-swap',
    name: 'TapSwap',
    network: Network.TON,
    category: Category.TMA,
    description: 'Popular tap-to-earn mining app. Simple gameplay with significant community backing.',
    potentialValue: 'Medium',
    status: 'Live',
    difficulty: "Easy",
    activeFarmers: 65000000,
    tags: ['Tap', 'Meme', 'Mining'],
    guide: '# TapSwap Guide\n\n1. Start the Telegram bot.\n2. Tap the screen to mine tokens.\n3. Complete tasks and join social channels for bonus points.\n4. Upgrade your "Tap Bot" for passive earnings.'
  },
  {
    id: 'dropee',
    name: 'Dropee',
    network: Network.TON,
    category: Category.TMA,
    description: 'New competitive tap-to-earn with a focus on drops and community rewards.',
    potentialValue: 'Medium',
    status: 'Live',
    difficulty: "Medium",
    activeFarmers: 1200000,
    tags: ['Tap', 'Community', 'Utility'],
    guide: '# Dropee Guide\n\n1. Join the Telegram bot.\n2. Tap to earn utility points.\n3. Check in daily for "Mystery Drops".\n4. Invite friends to multiply your earnings.'
  },
  {
    id: 'major',
    name: 'Major',
    network: Network.TON,
    category: Category.TMA,
    description: 'The first rating game on Telegram. Compete for the title of "Major" and earn real rewards.',
    potentialValue: 'High',
    status: 'Live',
    isTrending: true,
    difficulty: "Hard",
    activeFarmers: 28000000,
    tags: ['Rating', 'Social', 'Check-in'],
    guide: '# Major Guide\n\n1. Start the @Major Telegram bot.\n2. Complete daily tasks to increase your rating.\n3. Spin the wheel and play mini-games.\n4. Higher rating = Higher $MAJOR token allocation.'
  },
  {
    id: 'blum',
    name: 'Blum',
    network: Network.TON,
    category: Category.FREE,
    description: 'Hybrid exchange inside Telegram. Mine Blum points and participate in the drop.',
    potentialValue: 'High',
    status: 'Live',
    isTrending: true,
    activeFarmers: 40000000,
    tags: ['Trading', 'Mining', 'Social'],
    guide: '# Blum Guide\n\n1. Join the Blum bot via invite link.\n2. Start farming Blum points (one click every 8 hours).\n3. Play the "Drop Game" to catch stars.\n4. Complete official Blum tasks in the Tasks tab.'
  },
  {
    id: 'grass-network',
    name: 'Grass Network',
    network: Network.SOLANA,
    category: Category.FREE,
    description: 'Passive airdrop by sharing your unused internet bandwidth. Secure and fully automated.',
    potentialValue: 'Medium',
    status: 'Live',
    activeFarmers: 1500000,
    tags: ['DePIN', 'Solana', 'Passive'],
    guide: '# Grass Network Guide\n\n1. Sign up on the Grass website.\n2. Install the Chrome extension.\n3. Keep the extension active while browsing.\n4. Earn points daily based on uptime.'
  },
  {
    id: 'babylon-staking',
    name: 'Babylon Bitcoin Staking',
    network: Network.OTHER,
    category: Category.INVEST,
    description: 'Earn rewards by staking BTC to secure PoS chains. First-of-its-kind Bitcoin security protocol.',
    potentialValue: 'High',
    status: 'Upcoming',
    isTrending: true,
    activeFarmers: 850000,
    tags: ['Staking', 'BTC', 'Security'],
    guide: '# Babylon Guide\n\n1. Connect your Bitcoin wallet (OKX/Unisat).\n2. Participate in the staking cap openings.\n3. Lock your BTC for a period of time.\n4. Rewards distributed in Babylon tokens.'
  }
];

export default function App() {
  const [airdrops, setAirdrops] = useState<Airdrop[]>(INITIAL_DROPS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>(() => 
    (localStorage.getItem('app_language') as Language) || Language.EN
  );

  const t = translations[language];

  useEffect(() => {
    localStorage.setItem('app_language', language);
  }, [language]);
  
  // Persisted Filters
  const [selectedNetwork, setSelectedNetwork] = useState<Network | 'All'>(() => 
    (localStorage.getItem('filter_network') as Network) || 'All'
  );
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>(() => 
    (localStorage.getItem('filter_category') as Category) || 'All'
  );
  const [selectedValue, setSelectedValue] = useState<'All' | 'High' | 'Medium'>(() => 
    (localStorage.getItem('filter_value') as any) || 'All'
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>(() => 
    (localStorage.getItem('filter_difficulty') as any) || 'All'
  );
  const [selectedTag, setSelectedTag] = useState<string>('All');

  const [showFarmedOnly, setShowFarmedOnly] = useState(false);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [farmedIds, setFarmedIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('farmed_airdrops');
    return saved ? JSON.parse(saved) : [];
  });

  const [farmedProgress, setFarmedProgress] = useState<Record<string, AnalysisResult>>(() => {
    const saved = localStorage.getItem('farmed_progress');
    return saved ? JSON.parse(saved) : {};
  });

  useEffect(() => {
    localStorage.setItem('farmed_progress', JSON.stringify(farmedProgress));
  }, [farmedProgress]);


  useEffect(() => {
    localStorage.setItem('filter_network', selectedNetwork);
  }, [selectedNetwork]);

  useEffect(() => {
    localStorage.setItem('filter_category', selectedCategory);
  }, [selectedCategory]);

  useEffect(() => {
    localStorage.setItem('filter_value', selectedValue);
  }, [selectedValue]);

  useEffect(() => {
    localStorage.setItem('filter_difficulty', selectedDifficulty);
  }, [selectedDifficulty]);

  const [globalChatHistory, setGlobalChatHistory] = useState<ChatMessage[]>([]);
  const [globalChatInput, setGlobalChatInput] = useState("");
  const [isGlobalChatLoading, setIsGlobalChatLoading] = useState(false);
  const [isGlobalChatOpen, setIsGlobalChatOpen] = useState(false);

  const [chatHistories, setChatHistories] = useState<Record<string, ChatMessage[]>>(() => {
    const saved = localStorage.getItem('chat_histories');
    return saved ? JSON.parse(saved) : {};
  });
  const [chatInput, setChatInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);

  useEffect(() => {
    localStorage.setItem('chat_histories', JSON.stringify(chatHistories));
  }, [chatHistories]);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const globalChatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistories, isSendingChat]);

  useEffect(() => {
    globalChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [globalChatHistory, isGlobalChatLoading]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // We could show a toast here, but simple alert for now as per instructions
    alert(t.copied);
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAirdrop || !chatInput.trim() || isSendingChat) return;

    const userMsg: ChatMessage = { role: 'user', content: chatInput };
    const currentHistory = chatHistories[selectedAirdrop.id] || [];
    const newHistory = [...currentHistory, userMsg];
    
    setChatHistories(prev => ({ ...prev, [selectedAirdrop.id]: newHistory }));
    setChatInput("");
    setIsSendingChat(true);

    try {
      const response = await askAirdropExpert(
        chatInput, 
        selectedAirdrop, 
        farmedProgress[selectedAirdrop.id],
        language
      );
      const assistantMsg: ChatMessage = { role: 'assistant', content: response };
      setChatHistories(prev => ({ ...prev, [selectedAirdrop.id]: [...newHistory, assistantMsg] }));
    } catch (err) {
      console.error("Chat failed:", err);
      const errorMsg: ChatMessage = { role: 'assistant', content: "Sorry, I couldn't connect to the research hub. Please try again." };
      setChatHistories(prev => ({ ...prev, [selectedAirdrop.id]: [...newHistory, errorMsg] }));
    } finally {
      setIsSendingChat(false);
    }
  };

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAirdrop, setSelectedAirdrop] = useState<Airdrop | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // High-End Application State
  const [dailyChecklist, setDailyChecklist] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem('daily_checklist');
    return saved ? JSON.parse(saved) : {};
  });
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletType, setWalletType] = useState<'ton' | 'evm' | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);
  const [seniorityResult, setSeniorityResult] = useState<{ years: number; reward: string } | null>(null);
  const [seniorityInput, setSeniorityInput] = useState("");
  const [newsAlerts] = useState(() => language === Language.HI ? [
    { id: '1', title: 'Hamster Kombat S2 स्नैपशॉट मई की शुरुआत में आ रहा है!', type: 'priority' },
    { id: '2', title: 'Blum ने 20,000 अतिरिक्त BP के लिए नया कार्य जोड़ा।', type: 'info' },
    { id: '3', title: 'Berachain bArtio टेस्टनेट पर हाई लोड है।', type: 'warning' },
    { id: '4', title: 'शीर्ष 10k उपयोगकर्ताओं के लिए मेजर रैंकिंग रीसेट।', type: 'info' },
  ] : [
    { id: '1', title: 'Hamster Kombat S2 Snapshot approaching early May!', type: 'priority' },
    { id: '2', title: 'Blum adds new task for 20,000 extra BP.', type: 'info' },
    { id: '3', title: 'Berachain bArtio Testnet is experiencing high load.', type: 'warning' },
    { id: '4', title: 'Major ranking reset for top 10k users.', type: 'info' },
  ]);

  useEffect(() => {
    localStorage.setItem('daily_checklist', JSON.stringify(dailyChecklist));
  }, [dailyChecklist]);

  const toggleChecklistTask = (airdropId: string, taskId: string) => {
    const key = `${airdropId}-${taskId}`;
    setDailyChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const simulateWalletConnect = (type: 'ton' | 'evm') => {
    setWalletType(type);
    setWalletAddress(type === 'ton' ? 'UQ...v8f2' : '0x...E9a4');
  };

  const calculateSeniority = () => {
    const years = parseInt(seniorityInput) || 0;
    const base = years * 1500;
    const multiplier = years > 5 ? 2.5 : 1.2;
    setSeniorityResult({ years, reward: `${Math.floor(base * multiplier)} $DOGS Equiv.` });
  };

  useEffect(() => {
    loadAirdrops();
  }, [language]);

  async function loadAirdrops() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLatestAirdrops(language);
      // Merge with initial data and current data to ensure no farmed drops disappear
      setAirdrops(prev => {
        const merged = [...data];
        prev.forEach(p => {
          if (!merged.find(m => m.id === p.id) && farmedIds.includes(p.id)) {
            merged.push(p);
          }
        });
        return merged;
      });
    } catch (err: any) {
      console.error("Failed to fetch airdrops:", err);
      setError("Failed to fetch latest data. Showing offline records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    localStorage.setItem('farmed_airdrops', JSON.stringify(farmedIds));
  }, [farmedIds]);

  const toggleFarm = (id: string) => {
    setFarmedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const filteredAirdrops = airdrops.filter(drop => {
    const netMatch = selectedNetwork === 'All' || drop.network === selectedNetwork;
    const catMatch = selectedCategory === 'All' || drop.category === selectedCategory;
    const valueMatch = selectedValue === 'All' || (
      selectedValue === 'High' ? drop.potentialValue.includes('High') : 
      selectedValue === 'Medium' ? (drop.potentialValue.includes('Medium') || drop.potentialValue.includes('High')) : true
    );
    const tagMatch = selectedTag === 'All' || (drop.tags && drop.tags.includes(selectedTag));
    const difficultyMatch = selectedDifficulty === 'All' || drop.difficulty === selectedDifficulty;
    const farmMatch = !showFarmedOnly || farmedIds.includes(drop.id);
    const searchMatch = !searchQuery || 
      drop.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      drop.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (drop.tags && drop.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));
    return netMatch && catMatch && valueMatch && farmMatch && searchMatch && tagMatch && difficultyMatch;
  });

  const allAvailableTags = Array.from(new Set(airdrops.flatMap(a => a.tags || []))).sort();

  const [showFlexCard, setShowFlexCard] = useState<string | null>(null);

  const handleGlobalChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalChatInput.trim() || isGlobalChatLoading) return;

    const userMessage: ChatMessage = { role: 'user', content: globalChatInput };
    setGlobalChatHistory(prev => [...prev, userMessage]);
    setGlobalChatInput("");
    setIsGlobalChatLoading(true);

    try {
      const response = await askGlobalExpert(globalChatInput, farmedProgress, airdrops, language);
      const assistantMessage: ChatMessage = { role: 'assistant', content: response };
      setGlobalChatHistory(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Global Chat Error:", error);
    } finally {
      setIsGlobalChatLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && selectedAirdrop) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        setUploadedImage(base64String);
        setIsAnalyzing(true);
        setAnalysisResult(null);
        try {
          const result = await analyzeScreenshot(base64String, selectedAirdrop, farmedProgress[selectedAirdrop.id]);
          setAnalysisResult(result);
          setFarmedProgress(prev => ({ ...prev, [selectedAirdrop.id]: result }));
          // Auto-mark as farming if they upload progress
          if (!farmedIds.includes(selectedAirdrop.id)) {
            toggleFarm(selectedAirdrop.id);
          }
        } catch (err: any) {
          console.error("Analysis failed:", err);
          setAnalysisResult({
            score: 0,
            estimatedTokens: "Error analyzing",
            estimatedUSD: "N/A",
            bullPriceUSD: "N/A",
            researchNote: "Failed to process image. Make sure it's a clear screenshot of the app dashboard.",
            actionItems: ["Try again with a clearer image", "Check your connection"]
          });
        } finally {
          setIsAnalyzing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* Top Navigation */}
      <nav className="h-16 nav-blur px-4 md:px-6 flex items-center justify-between shrink-0 z-50">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="md:hidden p-2 -ml-2 text-slate-400 hover:text-white"
          >
            {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-sm flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-900/20">A</div>
            <span className="text-xl font-bold tracking-tight">{t.appTitle}<span className="text-indigo-400 lowercase italic ml-1 font-medium hidden xs:inline">{t.appSubtitle}</span></span>
          </div>
        </div>
        <div className="flex gap-4 md:gap-6 items-center text-sm font-medium">
          {/* Language Switcher */}
          <div className="flex bg-slate-800 rounded-lg p-1">
            <button 
              onClick={() => setLanguage(Language.EN)}
              className={cn(
                "px-2 py-1 rounded text-[10px] font-bold transition-all",
                language === Language.EN ? "bg-slate-700 text-white" : "text-slate-500 hover:text-white"
              )}
            >
              EN
            </button>
            <button 
              onClick={() => setLanguage(Language.HI)}
              className={cn(
                "px-2 py-1 rounded text-[10px] font-bold transition-all",
                language === Language.HI ? "bg-slate-700 text-white" : "text-slate-500 hover:text-white"
              )}
            >
              हिन्दी
            </button>
          </div>

          {walletAddress ? (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400 font-mono text-[11px]">
              <Wallet className="w-3 h-3" /> {walletAddress}
            </div>
          ) : (
            <div className="hidden md:flex gap-2">
              <button onClick={() => simulateWalletConnect('ton')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-[10px] text-slate-300 flex items-center gap-2">
                {t.connectTon}
              </button>
              <button onClick={() => simulateWalletConnect('evm')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-[10px] text-slate-300 flex items-center gap-2">
                {t.connectMetamask}
              </button>
            </div>
          )}
          <div className="flex bg-slate-800 rounded-lg p-1 scale-75 sm:scale-95 md:scale-100 origin-right">
            <button 
              onClick={() => {
                setShowFarmedOnly(false);
                loadAirdrops();
              }}
              disabled={loading}
              className={cn(
                "px-3 md:px-4 py-1.5 rounded-md shadow-sm transition-all flex items-center gap-2 text-[11px] md:text-sm",
                !showFarmedOnly ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"
              )}
            >
              {loading && <Loader2 className="w-3 h-3 animate-spin" />}
              {t.explore}
            </button>
            <button 
              onClick={() => setShowFarmedOnly(true)}
              className={cn(
                "px-3 md:px-4 py-1.5 rounded-md transition-all text-[11px] md:text-sm",
                showFarmedOnly ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"
              )}
            >
              {t.myFarms} ({farmedIds.length})
            </button>
          </div>
          <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center">
            <div className={cn("w-2 h-2 rounded-full", loading ? "bg-amber-400 animate-pulse" : "bg-green-400")} />
          </div>
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar Categories */}
        <aside className={cn(
          "fixed md:relative inset-y-0 left-0 z-40 w-64 md:w-56 border-r border-slate-800 bg-slate-950 md:bg-slate-900/30 p-4 flex flex-col gap-2 transition-transform duration-300 md:translate-x-0 shrink-0",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          {/* Search Bar */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-slate-950/50 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50 placeholder:text-slate-600 transition-all"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">{t.networks}</div>
            <button 
              onClick={() => {
                setSelectedNetwork('All');
                setIsSidebarOpen(false);
              }}
              className={selectedNetwork === 'All' ? "sidebar-button-active" : "sidebar-button"}
            >
              <div className="w-2 h-2 rounded-full bg-indigo-400"></div> {t.allNetworks}
            </button>
            {Object.values(Network).map((net) => (
              <button
                key={net}
                onClick={() => {
                  setSelectedNetwork(net);
                  setIsSidebarOpen(false);
                }}
                className={selectedNetwork === net ? "sidebar-button-active" : "sidebar-button"}
              >
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  net === Network.SOLANA ? "bg-blue-500" : 
                  net === Network.TON ? "bg-cyan-400" : 
                  net === Network.ETH ? "bg-indigo-500" :
                  net === Network.BASE ? "bg-blue-600" :
                  net === Network.ARBITRUM ? "bg-cyan-700" :
                  net === Network.OPTIMISM ? "bg-red-500" :
                  net === Network.BERACHAIN ? "bg-yellow-600" :
                  net === Network.MONAD ? "bg-purple-600" :
                  "bg-slate-500"
                )}></div> {net}
              </button>
            ))}

            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-6 mb-2">{t.categories}</div>
            <button 
              onClick={() => {
                setSelectedCategory('All');
                setIsSidebarOpen(false);
              }}
              className={selectedCategory === 'All' ? "sidebar-button-active" : "sidebar-button"}
            >
              📋 {t.allCategories}
            </button>
            {Object.values(Category).map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setIsSidebarOpen(false);
                }}
                className={selectedCategory === cat ? "sidebar-button-active" : "sidebar-button"}
              >
                {cat === Category.FREE ? '🎁 ' : 
                 cat === Category.INVEST ? '💰 ' : 
                 cat === Category.TESTNET ? '🧪 ' :
                 cat === Category.NODE ? '🖥️ ' :
                 '📱 '}
                {cat.split(' (')[0]}
              </button>
            ))}

            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-6 mb-2">{t.difficulty}</div>
            <button 
              onClick={() => {
                setSelectedDifficulty('All');
                setIsSidebarOpen(false);
              }}
              className={selectedDifficulty === 'All' ? "sidebar-button-active" : "sidebar-button"}
            >
              🎯 {t.allDifficulty}
            </button>
            {['Easy', 'Medium', 'Hard'].map((diff) => (
              <button
                key={diff}
                onClick={() => {
                  setSelectedDifficulty(diff as any);
                  setIsSidebarOpen(false);
                }}
                className={selectedDifficulty === diff ? "sidebar-button-active" : "sidebar-button"}
              >
                {diff === 'Easy' ? '🟢 ' : diff === 'Medium' ? '🟡 ' : '🔴 '}
                {language === Language.HI ? (diff === 'Easy' ? t.easy : diff === 'Medium' ? t.medium : t.hard) : diff}
              </button>
            ))}

            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-6 mb-2">{t.potentialValue}</div>
            <button 
              onClick={() => {
                setSelectedValue('All');
                setIsSidebarOpen(false);
              }}
              className={selectedValue === 'All' ? "sidebar-button-active" : "sidebar-button"}
            >
              📊 {t.allValues}
            </button>
            <button 
              onClick={() => {
                setSelectedValue('High');
                setIsSidebarOpen(false);
              }}
              className={selectedValue === 'High' ? "sidebar-button-active" : "sidebar-button"}
            >
              💎 {t.highReward}
            </button>
            <button 
              onClick={() => {
                setSelectedValue('Medium');
                setIsSidebarOpen(false);
              }}
              className={selectedValue === 'Medium' ? "sidebar-button-active" : "sidebar-button"}
            >
              📈 {t.mediumReward}
            </button>

            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-6 mb-2">{t.filterByTags}</div>
            <div className="flex flex-wrap gap-1.5 mb-6">
              <button 
                onClick={() => setSelectedTag('All')}
                className={cn(
                  "px-2 py-1 rounded text-[10px] font-bold transition-all",
                  selectedTag === 'All' ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
                )}
              >
                {language === Language.HI ? 'सभी' : 'All'}
              </button>
              {allAvailableTags.map(tag => (
                <button 
                  key={tag}
                  onClick={() => setSelectedTag(tag)}
                  className={cn(
                    "px-2 py-1 rounded text-[10px] font-bold transition-all",
                    selectedTag === tag ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
                  )}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-2 mb-2">{t.toolsAndCalc}</div>
            <button 
              onClick={() => {
                setShowCalculator(true);
                setIsSidebarOpen(false);
              }}
              className="sidebar-button text-indigo-400 font-bold border-indigo-500/10 hover:bg-indigo-500/5"
            >
              <Calculator className="w-3 h-3" /> {t.seniorityCalc}
            </button>
            <button 
              onClick={() => loadAirdrops()}
              className="sidebar-button text-green-400 font-bold border-green-500/10 hover:bg-green-500/5"
            >
              <Zap className="w-3 h-3" /> {t.forcedRefetch}
            </button>
        </aside>

        {/* Sidebar Overlay */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Feed */}
        <main className="flex-1 p-4 md:p-6 flex flex-col overflow-y-auto no-scrollbar gap-6">
          <div className="flex items-end justify-between shrink-0">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                <LayoutDashboard className="w-6 h-6 text-indigo-400" />
                {t.orbitalDashboard}
              </h1>
              <p className="text-slate-400 text-sm italic">{t.universalTracker}</p>
            </div>
            <div className="text-right hidden sm:block">
              <span className="text-[10px] text-slate-500 font-bold uppercase">{t.systemUptime}</span>
              <div className="text-indigo-400 font-mono text-xs">{t.nodeSync}</div>
            </div>
          </div>

          {/* News Alerts */}
          <div className="md:hidden flex overflow-x-auto gap-3 shrink-0 pb-2 no-scrollbar-mobile">
             <button 
               onClick={() => setShowFiltersMobile(true)}
               className="flex-none px-4 py-2 bg-indigo-600 rounded-xl text-xs font-bold text-white flex items-center gap-2 shadow-lg"
             >
               <Menu className="w-4 h-4" /> {t.filters}
             </button>
             <button 
               onClick={() => {
                 setSelectedNetwork('All');
                 setSelectedCategory('All');
                 setSelectedTag('All');
               }}
               className="flex-none px-4 py-2 bg-slate-800 rounded-xl text-xs font-bold text-slate-400 border border-white/5 shadow-lg"
             >
               {t.reset}
             </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {newsAlerts.map((alert) => (
              <div key={alert.id} className={cn(
                "p-3 rounded-lg border flex items-start gap-2 text-[10px] font-medium transition-all hover:scale-[1.02]",
                alert.type === 'priority' ? "bg-red-500/5 border-red-500/20 text-red-300" :
                alert.type === 'warning' ? "bg-amber-500/5 border-amber-500/20 text-amber-300" :
                "bg-blue-500/5 border-blue-500/20 text-blue-300"
              )}>
                <Bell className={cn("w-3.5 h-3.5 shrink-0", alert.type === 'priority' && "animate-pulse")} />
                {alert.title}
              </div>
            ))}
          </div>

          {/* Trending Missions Section */}
          <div className="shrink-0 mb-2">
            <h2 className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold mb-3 flex items-center gap-2 px-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> {t.hotMissions}
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-4 custom-scrollbar no-scrollbar-mobile px-1">
              {airdrops.filter(a => a.isTrending).map(drop => (
                <button 
                  key={drop.id}
                  onClick={() => {
                    setSelectedAirdrop(drop);
                    setAnalysisResult(farmedProgress[drop.id] || null);
                  }}
                  className="flex-none w-48 bg-slate-900 border border-white/5 p-4 rounded-2xl hover:border-amber-500/30 transition-all text-left relative overflow-hidden group active:scale-95 shadow-xl"
                >
                   <div className="absolute top-0 right-0 p-2">
                      <div className="px-1.5 py-0.5 bg-amber-500/10 text-amber-500 text-[7px] font-bold rounded-sm border border-amber-500/10 uppercase tracking-tighter">{t.hot}</div>
                   </div>
                   <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-lg border border-white/5 shadow-inner">
                        {drop.category === Category.TMA ? '🎮' : '💎'}
                      </div>
                      <div className="overflow-hidden">
                        <h4 className="text-xs font-black text-white truncate uppercase tracking-tight">{drop.name}</h4>
                        <p className="text-[9px] text-slate-500 font-mono tracking-widest">{drop.network}</p>
                      </div>
                   </div>
                   <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/5">
                      <div className="flex flex-col">
                        <span className="text-[8px] text-slate-600 uppercase font-bold">{t.liveUsers}</span>
                        <span className="text-[10px] font-bold text-slate-300 font-mono tracking-tighter italic">
                          {(drop.activeFarmers ? (drop.activeFarmers > 1000000 ? (drop.activeFarmers/1000000).toFixed(1) + 'M' : (drop.activeFarmers/1000).toFixed(0) + 'K') : '7.2K')}
                        </span>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-[8px] text-slate-600 uppercase font-bold">{t.tier}</span>
                        <div className="text-[9px] font-bold text-indigo-400">
                          {drop.potentialValue}
                        </div>
                      </div>
                   </div>
                </button>
              ))}
            </div>
          </div>

          {/* Airdrop Grid */}
          {error && (
            <div className="bg-amber-900/20 border border-amber-900/50 p-4 rounded-lg flex items-center gap-3 text-amber-200 text-sm italic">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-48 bg-slate-900 border border-slate-800 rounded-xl animate-pulse" />
              ))
            ) : filteredAirdrops.length > 0 ? (
              filteredAirdrops.map((drop) => (
                <div
                  key={drop.id}
                  onClick={() => {
                    setSelectedAirdrop(drop);
                    setAnalysisResult(farmedProgress[drop.id] || null);
                    setUploadedImage(null);
                  }}

                  className="bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-indigo-500/50 transition-all cursor-pointer group flex flex-col h-full"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className={cn(
                      "text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider",
                      drop.network === Network.SOLANA ? "bg-blue-600/20 text-blue-400" :
                      drop.network === Network.TON ? "bg-cyan-600/20 text-cyan-400" :
                      drop.network === Network.ETH ? "bg-indigo-600/20 text-indigo-400" :
                      drop.network === Network.BASE ? "bg-blue-800/20 text-blue-500" :
                      drop.network === Network.ARBITRUM ? "bg-cyan-700/20 text-cyan-400" :
                      drop.network === Network.BERACHAIN ? "bg-yellow-600/20 text-yellow-500" :
                      "bg-purple-600/20 text-purple-400"
                    )}>
                      {drop.network}
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {drop.isTrending && (
                        <div className="flex items-center gap-1 bg-amber-500/20 text-amber-500 text-[9px] px-2 py-0.5 rounded-full font-bold animate-pulse border border-amber-500/20">
                          <TrendingUp className="w-2.5 h-2.5" /> {t.trending}
                        </div>
                      )}
                      <span className={cn(
                        "text-[10px] px-2 py-0.5 rounded border",
                        drop.category === Category.FREE ? "bg-green-500/10 text-green-500 border-green-500/20" :
                        drop.category === Category.INVEST ? "bg-orange-500/10 text-orange-500 border-orange-500/20" :
                        drop.category === Category.TESTNET ? "bg-cyan-500/10 text-cyan-500 border-cyan-500/20" :
                        drop.category === Category.NODE ? "bg-purple-500/10 text-purple-500 border-purple-500/20" :
                        "bg-indigo-500/10 text-indigo-500 border-indigo-500/20"
                      )}>
                        {language === Language.HI ? 
                          (drop.category === Category.FREE ? 'मुफ्त' : 
                           drop.category === Category.INVEST ? 'निवेश' : 
                           drop.category === Category.TESTNET ? 'टेस्टनेट' :
                           drop.category === Category.NODE ? 'नोड' : 'टीएएम') : 
                          drop.category.split(' ')[0].toUpperCase()}
                      </span>
                      {drop.difficulty && (
                        <span className={cn(
                          "text-[10px] px-2 py-0.5 rounded border",
                          drop.difficulty === 'Easy' ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                          drop.difficulty === 'Medium' ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" :
                          "bg-rose-500/10 text-rose-500 border-rose-500/20"
                        )}>
                          {language === Language.HI ? 
                            (drop.difficulty === 'Easy' ? t.easy : drop.difficulty === 'Medium' ? t.medium : t.hard) : 
                            drop.difficulty.toUpperCase()}
                        </span>
                      )}
                      <span className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded">
                        {language === Language.HI ? (drop.status === 'Live' ? 'लाइव' : 'आगामी') : drop.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  
                  <h3 className="font-bold text-lg mb-0 group-hover:text-indigo-400 transition-colors uppercase tracking-tight leading-tight">{drop.name}</h3>
                  <div className="flex flex-wrap gap-1 mb-3 mt-1.5">
                    {drop.tags?.map((tag, i) => (
                      <span key={i} className="text-[8px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase font-bold tracking-widest border border-white/5">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-4 flex-1 line-clamp-2">
                    {drop.description}
                  </p>

                  <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-500 uppercase">{t.estValue}</span>
                      <span className="text-sm font-bold text-indigo-300">
                        {language === Language.HI ? 
                          (drop.potentialValue === 'High' ? 'उच्च' : 'मध्यम') : 
                          drop.potentialValue}
                      </span>
                    </div>
                    {farmedProgress[drop.id] ? (
                      <div className="flex flex-col items-center bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded">
                        <span className="text-[8px] text-green-500 uppercase font-bold">{t.tracked}</span>
                        <span className="text-[10px] font-bold text-green-400">{farmedProgress[drop.id].estimatedUSD}</span>
                      </div>
                    ) : (
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase flex items-center gap-1">
                          {t.liveIntel}
                        </span>
                        <span className="text-[10px] font-bold text-slate-300 font-mono">
                          {(drop.activeFarmers ? (drop.activeFarmers > 1000000 ? (drop.activeFarmers/1000000).toFixed(1) + 'M' : (drop.activeFarmers/1000).toFixed(0) + 'K') : '7.2K')} {t.tracking}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-col items-end">


                      <span className="text-[10px] text-slate-500 uppercase">Integrity</span>
                      <div className="flex gap-0.5 mt-1">
                        <div className="w-3 h-1.5 bg-green-500 rounded-full"></div>
                        <div className="w-3 h-1.5 bg-green-500 rounded-full"></div>
                        <div className="w-3 h-1.5 bg-green-500 rounded-full"></div>
                        <div className="w-3 h-1.5 bg-slate-700 rounded-full"></div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center bg-slate-900/20 border border-dashed border-slate-800 rounded-xl">
                <p className="text-slate-500 font-medium italic">No active missions detected in this sector.</p>
              </div>
            )}
          </div>

          {/* Investment Warning Banner */}
          <div className="mt-auto bg-amber-950/20 border border-amber-900/50 p-4 rounded-lg flex items-center gap-4 shrink-0">
            <div className="w-10 h-10 bg-amber-600/20 rounded-full flex items-center justify-center text-amber-500 text-xl">⚠️</div>
            <div>
              <div className="text-sm font-bold text-amber-500">Investment Analysis Warning</div>
              <div className="text-xs text-amber-200/60">Projects requiring 'Gas Fees' or 'Locked Liquidity' are monitored. Proceed with caution.</div>
            </div>
          </div>
        </main>

        {/* Right Analysis Panel */}
        <aside className="w-72 border-l border-slate-800 bg-slate-900/50 p-6 flex flex-col gap-6 shrink-0 hidden lg:flex">
          <div>
            <h2 className="font-bold text-sm mb-4 flex items-center gap-2">
              <span className="text-indigo-400">AI</span> Screenshot Analyzer
            </h2>
            
            {selectedAirdrop ? (
              <div 
                className="border-2 border-dashed border-slate-700 rounded-xl p-6 flex flex-col items-center justify-center text-center gap-3 bg-slate-950 relative overflow-hidden group cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadedImage && <img src={uploadedImage} className="absolute inset-0 w-full h-full object-cover opacity-20" />}
                <div className="relative z-10">
                  <div className="text-2xl mb-1">{uploadedImage ? '📄' : '📸'}</div>
                  <p className="text-[10px] text-slate-500 px-2">Analyze progress for <span className="text-indigo-300">{selectedAirdrop.name}</span></p>
                  <button className="mt-3 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-[10px] font-bold rounded-lg transition-colors shadow-lg shadow-indigo-900/20 text-white">
                    {isAnalyzing ? 'Analyzing...' : 'Upload Ready'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="border border-slate-800 bg-slate-950/50 rounded-xl p-8 flex flex-col items-center justify-center text-center gap-2 grayscale opacity-50">
                <div className="text-xl">🔒</div>
                <p className="text-[10px] text-slate-500">Select a mission to unlock screenshot analysis</p>
              </div>
            )}
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
          </div>

          <AnimatePresence>
            {analysisResult && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-900 border border-indigo-500/20 rounded-xl p-4 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Analysis Complete</span>
                  <div className="flex items-center gap-1 text-green-400 font-mono text-sm font-bold">
                    {analysisResult.score}% <ShieldCheck className="w-3 h-3" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <span className="text-[9px] text-slate-500 uppercase block">Est. Tokens</span>
                    <p className="text-white font-mono text-sm font-bold">{analysisResult.estimatedTokens}</p>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <span className="text-[9px] text-slate-500 uppercase block">Est. Value (TGE)</span>
                    <p className="text-green-400 font-mono text-sm font-bold">{analysisResult.estimatedUSD}</p>
                  </div>
                </div>

                <div className="bg-indigo-900/10 p-3 rounded border border-indigo-500/20">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase block mb-1">Bull Market Prediction 🚀</span>
                  <p className="text-indigo-300 font-mono text-lg font-bold">{analysisResult.bullPriceUSD}</p>
                  <p className="text-[9px] text-indigo-500/80 mt-1 italic leading-tight">Assuming BTC ATH ecosystem peak.</p>
                </div>

                <p className="text-[10px] text-slate-400 italic leading-relaxed">
                  "{analysisResult.researchNote}"
                </p>

                <div className="space-y-2 border-t border-white/5 pt-3">
                  <span className="text-[10px] font-mono text-indigo-400 uppercase block mb-1">Next Actions</span>
                  {analysisResult.actionItems.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-[10px] text-slate-300">
                      <span className="text-indigo-400 opacity-50">•</span>
                      {item}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex-1 flex flex-col">
            <h2 className="font-bold text-sm mb-4 capitalize">Real-time Fact Check</h2>
            <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-4 overflow-hidden relative">
              {!analysisResult ? (
                <div className="h-full flex flex-col items-center justify-center opacity-30 gap-3 grayscale">
                  <Search className="w-8 h-8 text-slate-500" />
                  <span className="text-[10px] uppercase font-bold tracking-widest">Waiting for Input</span>
                </div>
              ) : (
                <div className="space-y-4">
                   <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center text-xs">🔍</div>
                    <div className="text-[10px] uppercase font-bold text-slate-500 leading-tight">Checking: <span className="text-slate-100 italic">{selectedAirdrop?.name}</span></div>
                  </div>
                  <ul className="space-y-3">
                    {analysisResult.actionItems.map((item, idx) => (
                      <li key={idx} className="flex gap-2 items-start">
                        <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                        <p className="text-[10px] text-slate-400">{item}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="p-3 bg-slate-800/50 border border-slate-700/50 rounded-lg">
            <div className="text-[10px] font-bold text-indigo-400 uppercase">Market Sentiment</div>
            <div className="text-xl font-bold mt-1 tracking-tight">Active Pulse: <span className={cn(loading ? "text-amber-400" : "text-green-400")}>{loading ? "Scanning..." : "Stable"}</span></div>
            <div className="w-full bg-slate-700 h-1 rounded-full mt-2 relative overflow-hidden">
              <motion.div 
                animate={{ x: loading ? ['-100%', '100%'] : '0%' }}
                transition={{ duration: 1.5, repeat: loading ? Infinity : 0 }}
                className={cn(
                  "absolute inset-0 rounded-full shadow-[0_0_8px_rgba(74,222,128,0.5)]",
                  loading ? "bg-amber-400" : "bg-green-400 w-[82%]"
                )}
              />
            </div>
          </div>
        </aside>
      </div>

      {/* Guide Modal */}
      <AnimatePresence>
        {selectedAirdrop && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 md:p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedAirdrop(null)}
              className="absolute inset-0 bg-black/95 md:bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl h-full md:h-auto md:max-h-[90vh] bg-slate-900 md:border border-white/10 rounded-none md:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="shrink-0 p-4 md:p-6 border-b border-white/10 flex items-center justify-between bg-slate-900/50 sticky top-0 z-10 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700 shadow-inner">
                    {selectedAirdrop.category === Category.TMA ? <Gamepad2 className="w-5 h-5 text-green-400" /> : <Zap className="w-5 h-5 text-indigo-400" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h2 className="text-xl font-bold text-white tracking-tight leading-none">{selectedAirdrop.name}</h2>
                      {selectedAirdrop.isTrending && (
                        <span className="bg-amber-500/20 text-amber-500 text-[8px] px-1.5 py-0.5 rounded font-black tracking-tighter uppercase border border-amber-500/20">{t.trending}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                       <span className="text-[10px] font-mono text-indigo-400 tracking-widest uppercase">{selectedAirdrop.network} {t.protocol}</span>
                       <div className="w-1 h-1 rounded-full bg-slate-700" />
                       <span className="text-[10px] font-mono text-slate-500 uppercase">
                         {(selectedAirdrop.activeFarmers ? (selectedAirdrop.activeFarmers > 1000000 ? (selectedAirdrop.activeFarmers/1000000).toFixed(1) + 'M' : (selectedAirdrop.activeFarmers/1000).toFixed(0) + 'K') : '7.2K')} {t.active}
                       </span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedAirdrop(null)}
                  className="p-2 text-slate-500 hover:text-white transition-colors bg-white/5 rounded-full"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-4 md:p-8 overflow-y-auto custom-scrollbar flex-1 no-scrollbar-mobile">
                <div className="flex flex-col md:flex-row gap-6 md:gap-8 mb-8 bg-slate-950 p-5 md:p-6 rounded-2xl border border-white/5 relative overflow-hidden">
                   {farmedProgress[selectedAirdrop.id] && (
                     <div className="absolute top-0 right-0 px-4 py-1.5 bg-green-500/10 border-b border-l border-green-500/20 rounded-bl-xl">
                       <span className="text-[10px] font-bold text-green-400 uppercase flex items-center gap-1">
                         <ShieldCheck className="w-3.5 h-3.5" /> {t.syncedProgress}
                       </span>
                     </div>
                   )}
                   <div className="flex-1 space-y-5">
                      <div className="flex flex-wrap gap-4 items-end">
                        <div>
                          <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1.5">Required Stake</span>
                          <div className="bg-amber-500/20 px-3.5 py-1.5 rounded-lg text-amber-500 font-bold border border-amber-500/20 font-mono text-sm inline-block">
                            {selectedAirdrop.requiredInvest || "$0"}
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-500 italic max-w-[150px] leading-tight">
                          {selectedAirdrop.category === Category.FREE ? "Pure Talent Drops - Zero Fee Entry" : "Standard Gas/Protocol Fees Apply"}
                        </span>
                      </div>

                      {farmedProgress[selectedAirdrop.id] ? (
                        <div className="p-4 bg-indigo-500/5 rounded-2xl border border-indigo-500/20 shadow-inner">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Your Station Rank</span>
                            <button 
                              onClick={() => {
                                setAnalysisResult(null);
                                fileInputRef.current?.click();
                              }}
                              className="px-2.5 py-1.5 bg-indigo-600/30 text-[10px] text-indigo-400 hover:text-indigo-300 font-bold rounded-lg flex items-center gap-1.5 transition-all"
                            >
                              <Camera className="w-3.5 h-3.5" /> Force Update
                            </button>
                          </div>
                          <div className="text-2xl font-bold text-white font-mono mb-4 tracking-tight">{farmedProgress[selectedAirdrop.id].extractedRank || 'Top Miner'}</div>
                          
                          <div className="grid grid-cols-2 gap-4 pb-4 border-b border-white/5">
                            <div>
                              <span className="text-[9px] text-slate-500 uppercase font-bold block mb-1">Accumulated Points</span>
                              <div className="text-base font-bold text-white font-mono">{farmedProgress[selectedAirdrop.id].extractedPoints}</div>
                              {farmedProgress[selectedAirdrop.id].previousPoints && (
                                <div className="text-[9px] text-green-500 font-bold flex items-center gap-1 mt-1">
                                   <TrendingUp className="w-2.5 h-2.5" /> Growth Trend
                                </div>
                               )}
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-500 uppercase font-bold block mb-1">Estimated Value</span>
                              <div className="text-base font-bold text-green-400 font-mono">{farmedProgress[selectedAirdrop.id].estimatedUSD}</div>
                            </div>
                          </div>
                          
                          <button 
                            onClick={() => setShowFlexCard(selectedAirdrop.id)}
                            className="w-full mt-4 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 transition-all border border-slate-700 shadow-xl"
                          >
                            <LayoutDashboard className="w-4 h-4" /> {t.createShareableCard}
                          </button>
                        </div>
                      ) : (
                        <div className="py-2">
                          <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full h-14 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-bold transition-all shadow-xl shadow-indigo-900/30 flex items-center justify-center gap-3 active:scale-95"
                          >
                            <Camera className="w-5 h-5" /> {t.startProgressScan}
                          </button>
                        </div>
                      )}
                      
                      {farmedProgress[selectedAirdrop.id] && (
                        <div className="mt-4 p-4 bg-slate-900 border border-white/5 rounded-2xl shadow-lg">
                           <div className="flex items-center gap-2 mb-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></div>
                             <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Strategic Objective</span>
                           </div>
                           <p className="text-[11px] text-slate-400 leading-relaxed font-medium capitalize">
                             Target: Reach 20M Points to penetrate the top 1% bracket. Focus on daily combo completion.
                           </p>
                        </div>
                      )}
                   </div>

                   <div className="w-full md:w-px bg-white/5" />

                   <div className="flex-1 space-y-6">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 uppercase block mb-3">Live Access Hub</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {selectedAirdrop.botLink && (
                            <a href={selectedAirdrop.botLink} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-xs font-bold text-white transition-all shadow-lg active:scale-95"><MessageSquare className="w-4 h-4"/> Open Bot</a>
                          )}
                          {selectedAirdrop.websiteLink && (
                            <a href={selectedAirdrop.websiteLink} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-xs font-bold text-white border border-slate-700 transition-all active:scale-95"><ExternalLink className="w-4 h-4"/> Project Site</a>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                         <div className="p-4 bg-slate-950 rounded-2xl border border-white/5 flex flex-col justify-center">
                            <span className="text-[9px] text-slate-500 uppercase font-bold block mb-1">Standard Alpha</span>
                            <div className="text-3xl font-bold text-indigo-400 tracking-tighter leading-none">{selectedAirdrop.potentialValue}</div>
                         </div>
                         {selectedAirdrop.bullMarketPotential && (
                           <div className="p-4 bg-indigo-900/20 rounded-2xl border border-indigo-500/20 flex flex-col justify-center">
                              <span className="text-[9px] text-indigo-400 uppercase font-bold block mb-1">Bull Run Projection 🚀</span>
                              <div className="text-xl font-bold text-white font-mono leading-none">{selectedAirdrop.bullMarketPotential}</div>
                           </div>
                         )}
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                  <div className="bg-slate-950 border border-white/5 p-6 rounded-3xl shadow-lg">
                    <h4 className="text-[11px] font-bold text-indigo-400 uppercase mb-5 flex items-center gap-3 tracking-widest">
                       <CheckSquare className="w-5 h-5" /> Active Checklist (Hindi)
                    </h4>
                    <div className="space-y-3">
                      {(selectedAirdrop.dailyTasks && selectedAirdrop.dailyTasks.length > 0) ? (
                        selectedAirdrop.dailyTasks.map((task) => (
                          <button 
                            key={task.id}
                            onClick={() => toggleChecklistTask(selectedAirdrop.id, task.id)}
                            className={cn(
                              "w-full flex items-center justify-between p-4 rounded-2xl border text-left transition-all active:scale-[0.98]",
                              dailyChecklist[`${selectedAirdrop.id}-${task.id}`]
                                ? "bg-green-500/10 border-green-500/20 text-green-400 shadow-inner"
                                : "bg-slate-900 border-white/5 text-slate-400 hover:border-indigo-500/20 shadow-lg"
                            )}
                          >
                             <div className="flex items-center gap-4 overflow-hidden">
                                {dailyChecklist[`${selectedAirdrop.id}-${task.id}`] ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <Clock className="w-5 h-5 shrink-0" />}
                                <span className="text-sm font-semibold truncate">{task.title}</span>
                             </div>
                             {task.reward && <span className="text-[10px] font-mono opacity-60 shrink-0 font-black tracking-widest">{task.reward}</span>}
                          </button>
                        ))
                      ) : (
                        <div className="text-sm text-slate-600 italic py-6 text-center font-medium">Scanning official channels for daily combos...</div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-6">
                    {selectedAirdrop.multiplierStrategy && (
                      <div className="bg-green-500/5 border border-green-500/20 p-6 rounded-3xl flex-1 shadow-lg">
                        <h4 className="text-[11px] font-bold text-green-400 uppercase mb-4 flex items-center gap-2 tracking-widest">
                          <Zap className="w-5 h-5" /> Multiplier Alpha
                        </h4>
                        <p className="text-sm text-slate-300 leading-relaxed font-medium">
                          {selectedAirdrop.multiplierStrategy}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="markdown-body bg-slate-950 p-6 md:p-10 rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden flex flex-col h-[600px]">
                  <div className="shrink-0 flex items-center gap-3 mb-6 border-b border-white/5 pb-6">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                      <MessageSquare className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white uppercase tracking-[0.2em]">{t.chatWithExpert}</h3>
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Neural Analysis Active</p>
                    </div>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 mb-4 pr-2">
                    {(!chatHistories[selectedAirdrop.id] || chatHistories[selectedAirdrop.id].length === 0) && (
                      <div className="h-full flex flex-col items-center justify-center text-center opacity-30 space-y-3">
                        <Cpu className="w-10 h-10" />
                        <p className="text-xs max-w-[200px]">Connected to {selectedAirdrop.name} research node. Ask about multipliers or price targets.</p>
                      </div>
                    )}
                    {chatHistories[selectedAirdrop.id]?.map((msg, idx) => (
                      <div key={idx} className={cn("flex flex-col gap-1", msg.role === 'user' ? "items-end" : "items-start")}>
                        <div className="flex items-center gap-2 px-1">
                          <span className="text-[9px] font-bold text-slate-600 uppercase">{msg.role === 'user' ? t.me : 'Expert'}</span>
                          {msg.role === 'assistant' && (
                            <button 
                              onClick={() => copyToClipboard(msg.content)}
                              className="p-1 text-slate-600 hover:text-indigo-400 transition-colors"
                              title="Copy response"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className={cn(
                          "px-4 py-3 rounded-2xl text-sm leading-relaxed max-w-[90%] markdown-body",
                          msg.role === 'user' 
                            ? "bg-indigo-600 text-white rounded-tr-none" 
                            : "bg-slate-900 border border-slate-800 text-slate-300 rounded-tl-none shadow-xl"
                        )}>
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      </div>
                    ))}
                    {isSendingChat && (
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-[9px] font-bold text-slate-600 uppercase px-1">Expert</span>
                        <div className="px-4 py-3 bg-slate-900 border border-slate-800 rounded-2xl rounded-tl-none flex items-center gap-2">
                           <div className="flex gap-1">
                             <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                             <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                             <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
                           </div>
                           <span className="text-[10px] text-slate-500 font-mono italic">Analyzing mission data...</span>
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={handleChatSubmit} className="relative">
                    <input 
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={t.askExpert}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-5 py-4 text-white pr-14 focus:outline-none focus:border-indigo-500 transition-all font-mono text-sm"
                    />
                    <button 
                      type="submit"
                      disabled={!chatInput.trim() || isSendingChat}
                      className="absolute right-2 top-2 bottom-2 aspect-square bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg flex items-center justify-center transition-all"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                <div className="markdown-body bg-slate-950 p-6 md:p-10 rounded-[2.5rem] border border-white/5 shadow-2xl">
                  <div className="flex items-center gap-3 mb-8 border-b border-white/5 pb-6">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white uppercase tracking-[0.2em]">Deployment Manual</h3>
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Official Strategy & Guidelines</p>
                    </div>
                  </div>
                  <ReactMarkdown>{selectedAirdrop.guide}</ReactMarkdown>
                </div>
              </div>

              <div className="shrink-0 p-6 md:p-8 bg-slate-950 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-6">
                <p className="text-[10px] font-mono text-slate-500 uppercase text-center md:text-left leading-relaxed max-w-sm">
                  {t.securityAdvisory}
                </p>
                <div className="flex gap-4 w-full md:w-auto">
                  <button onClick={() => setSelectedAirdrop(null)} className="flex-1 md:flex-none px-8 py-4 text-xs font-bold text-slate-400 hover:text-white transition-all bg-slate-900 border border-white/5 rounded-2xl shadow-xl active:scale-95">{t.back}</button>
                  <button 
                    onClick={() => toggleFarm(selectedAirdrop.id)}
                    className={cn(
                      "flex-1 md:flex-none px-8 py-4 rounded-2xl text-xs font-bold transition-all shadow-2xl active:scale-95",
                      farmedIds.includes(selectedAirdrop.id) 
                        ? "bg-green-600 text-white shadow-green-900/20" 
                        : "bg-indigo-600 text-white shadow-indigo-900/20"
                    )}
                  >
                    {farmedIds.includes(selectedAirdrop.id) ? t.trackingActive : t.initiateMission}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Filter Modal */}
      <AnimatePresence>
        {showFiltersMobile && (
          <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFiltersMobile(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full max-w-lg bg-slate-900 rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 pb-12 shadow-2xl flex flex-col gap-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-black text-white uppercase tracking-widest">{t.filterVault}</h3>
                <button 
                  onClick={() => setShowFiltersMobile(false)}
                  className="p-3 bg-white/5 rounded-full text-slate-400"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-3">{t.difficulty}</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['All', 'Easy', 'Medium', 'Hard'].map(d => (
                      <button
                        key={d}
                        onClick={() => setSelectedDifficulty(d as any)}
                        className={cn(
                          "py-3 rounded-xl text-[10px] font-bold border transition-all",
                          selectedDifficulty === d ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-800 border-white/5 text-slate-400"
                        )}
                      >
                        {d === 'All' ? (language === Language.HI ? 'सभी' : 'All') : 
                         d === 'Easy' ? t.easy : 
                         d === 'Medium' ? t.medium : 
                         t.hard}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-3">{t.minPotential}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['All', 'Medium', 'High'].map(v => (
                      <button
                        key={v}
                        onClick={() => setSelectedValue(v as any)}
                        className={cn(
                          "py-3 rounded-2xl text-xs font-bold transition-all border",
                          selectedValue === v ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-800 border-white/5 text-slate-400"
                        )}
                      >
                        {language === Language.HI ? (v === 'All' ? 'सभी' : v === 'High' ? 'उच्च' : 'मध्यम') : v}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-3">{t.missionTag}</label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setSelectedTag('All')}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold transition-all border",
                        selectedTag === 'All' ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-800 border-white/5 text-slate-400"
                      )}
                    >
                      {language === Language.HI ? 'सभी' : 'All'}
                    </button>
                    {allAvailableTags.map(tag => (
                      <button
                        key={tag}
                        onClick={() => setSelectedTag(tag)}
                        className={cn(
                          "px-4 py-2 rounded-xl text-xs font-bold transition-all border",
                          selectedTag === tag ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-800 border-white/5 text-slate-400"
                        )}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-3">{t.networks}</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedNetwork('All')}
                      className={cn(
                        "py-3 px-4 rounded-2xl text-xs font-bold transition-all border text-left flex items-center gap-2",
                        selectedNetwork === 'All' ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-800 border-white/5 text-slate-400"
                      )}
                    >
                      <div className="w-2 h-2 rounded-full bg-indigo-400" /> {t.allNetworks}
                    </button>
                    {Object.values(Network).map(net => (
                      <button
                        key={net}
                        onClick={() => setSelectedNetwork(net)}
                        className={cn(
                          "py-3 px-4 rounded-2xl text-xs font-bold transition-all border text-left flex items-center gap-2",
                          selectedNetwork === net ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-800 border-white/5 text-slate-400"
                        )}
                      >
                        <div className="w-2 h-2 rounded-full bg-slate-500" /> {net}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowFiltersMobile(false)}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-900/40 active:scale-95 transition-all mt-4"
              >
                {t.applyFilters}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="border-t border-white/5 bg-black p-4 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4 text-[10px] font-mono text-slate-500">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> SYSTEM READY</span>
            <span className="opacity-30">|</span>
            <span>AIRDROP_CORE_V2.1</span>
          </div>
          <div className="text-[10px] font-mono text-slate-600">
            © 2026 CRYPTO_INTEL_NETWORK
          </div>
        </div>
      </footer>

      {/* Seniority Calculator Modal */}
      <AnimatePresence>
        {showCalculator && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCalculator(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-slate-900 border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col gap-6"
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-indigo-400" />
                  <h2 className="font-bold">{t.seniorityCalc}</h2>
                </div>
                <button onClick={() => setShowCalculator(false)} className="text-slate-500 hover:text-white"><X className="w-5 h-5" /></button>
              </div>

              {!seniorityResult ? (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400">{t.seniorityDesc}</p>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t.accountAgeYears}</label>
                    <input 
                      type="number" 
                      value={seniorityInput}
                      onChange={(e) => setSeniorityInput(e.target.value)}
                      placeholder="e.g. 11"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500 transition-all font-mono"
                    />
                  </div>
                  <button 
                    onClick={calculateSeniority}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-bold text-white transition-all shadow-lg shadow-indigo-900/30"
                  >
                    {t.calculate}
                  </button>
                </div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center space-y-4">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">{t.yourSeniority}</div>
                  <div className="text-4xl font-bold text-indigo-400 tracking-tighter font-mono">{seniorityResult.reward}</div>
                  <p className="text-xs text-slate-400">{language === Language.HI ? `एक ${seniorityResult.years}-वर्षीय खाते के आधार पर।` : `Based on a ${seniorityResult.years}-year old account.`}</p>
                  <button 
                    onClick={() => setSeniorityResult(null)}
                    className="w-full mt-4 py-2 border border-slate-800 hover:bg-slate-800 rounded-lg text-[10px] text-slate-400 transition-all"
                  >
                    {t.reset}
                  </button>
                </motion.div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Global AI Strategist Sidebar */}
      <AnimatePresence>
        {isGlobalChatOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsGlobalChatOpen(false)}
              className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 z-[130] w-full max-w-md bg-slate-900 border-l border-white/10 shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-slate-900/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                    <Sparkles className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                      <h2 className="font-bold text-white text-lg">{language === Language.HI ? 'ऑर्बिटल रणनीतिकार' : 'Orbital Strategist'}</h2>
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">{language === Language.HI ? 'वैश्विक पोर्टफोलियो सिंक' : 'Global Portfolio Sync'}</p>
                  </div>
                </div>
                <button onClick={() => setIsGlobalChatOpen(false)} className="text-slate-500 hover:text-white"><X className="w-6 h-6" /></button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
                {globalChatHistory.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                    <div className="w-16 h-16 rounded-3xl bg-slate-800 flex items-center justify-center">
                      <LayoutDashboard className="w-8 h-8" />
                    </div>
                    <p className="text-sm max-w-[200px]">{language === Language.HI ? 'मैंने आपके पोर्टफोलियो का विश्लेषण किया है। मुझसे पूछें कि किस प्रोजेक्ट पर ध्यान केंद्रित करना है या अप्रैल 2026 के बाजार रुझानों के बारे में।' : 'I have analyzed your portfolio. Ask me which project to focus on or about April 2026 market trends.'}</p>
                  </div>
                )}
                {globalChatHistory.map((msg, idx) => (
                  <div key={idx} className={cn("flex flex-col gap-1", msg.role === 'user' ? "items-end" : "items-start")}>
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-[9px] font-bold text-slate-600 uppercase">{msg.role === 'user' ? t.me : t.strategist}</span>
                      {msg.role === 'assistant' && (
                        <button 
                          onClick={() => copyToClipboard(msg.content)}
                          className="p-1 text-slate-600 hover:text-indigo-400 transition-colors"
                          title="Copy response"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className={cn(
                      "px-4 py-3 rounded-2xl text-sm leading-relaxed max-w-[90%] markdown-body",
                      msg.role === 'user' 
                        ? "bg-indigo-600 text-white rounded-tr-none" 
                        : "bg-slate-800 border border-slate-700 text-slate-200 rounded-tl-none shadow-lg"
                    )}>
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                ))}
                {isGlobalChatLoading && (
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-[9px] font-bold text-slate-600 uppercase px-1">{t.strategist}</span>
                    <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-2xl rounded-tl-none flex items-center gap-2">
                       <div className="flex gap-1">
                         <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                         <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                         <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></span>
                       </div>
                       <span className="text-[10px] text-slate-500 font-mono italic">{language === Language.HI ? 'डेटा सिंक हो रहा है...' : 'Syncing node data...'}</span>
                    </div>
                  </div>
                )}
                <div ref={globalChatEndRef} />
              </div>

              <form onSubmit={handleGlobalChatSubmit} className="p-6 bg-slate-900 border-t border-white/10">
                <div className="relative">
                  <input 
                    type="text"
                    value={globalChatInput}
                    onChange={(e) => setGlobalChatInput(e.target.value)}
                    placeholder={language === Language.HI ? 'अपने पोर्टफोलियो के बारे में पूछें...' : "Ask about your portfolio..."}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-5 py-4 text-white pr-14 focus:outline-none focus:border-indigo-500/50 transition-all font-mono text-sm"
                  />
                  <button 
                    type="submit"
                    disabled={!globalChatInput.trim() || isGlobalChatLoading}
                    className="absolute right-2 top-2 bottom-2 aspect-square bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg flex items-center justify-center transition-all shadow-lg"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating Global Chat Toggle */}
      <button 
        onClick={() => setIsGlobalChatOpen(true)}
        className="fixed bottom-6 right-6 z-[100] w-14 h-14 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-2xl flex items-center justify-center transition-all hover:scale-110 active:scale-95 group overflow-hidden"
      >
        <Sparkles className="w-6 h-6 group-hover:animate-pulse" />
        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>

      {/* Flex Card Modal (Share Result) */}
      <AnimatePresence>
        {showFlexCard && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setShowFlexCard(null)}
               className="absolute inset-0 bg-black/90 backdrop-blur-md"
             />
             <motion.div 
               initial={{ opacity: 0, scale: 0.9, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.9, y: 20 }}
               className="relative w-full max-w-sm bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
             >
                <div className="aspect-square relative flex flex-col p-8 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-slate-900 to-slate-950">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 p-8">
                     <LayoutDashboard className="w-20 h-20 text-indigo-500/10 rotate-12" />
                  </div>
                  
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                          <Zap className="w-4 h-4" />
                        </div>
                        <span className="font-bold text-sm tracking-tighter">{t.orbitalDashboard.toUpperCase()}</span>
                      </div>
                      
                      <div className="space-y-1">
                        <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em]">{language === Language.HI ? 'अनुमानित दावा' : 'Estimated Claim'}</h3>
                        <div className="flex items-baseline gap-2">
                          <span className="text-5xl font-black text-white tracking-tighter">
                            {farmedProgress[showFlexCard]?.estimatedUSD || "$0"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex gap-10">
                        <div>
                          <span className="text-[9px] text-slate-500 uppercase font-bold block mb-1">{language === Language.HI ? 'प्रोजेक्ट' : 'Project'}</span>
                          <span className="text-sm font-bold text-indigo-400">{airdrops.find(a => a.id === showFlexCard)?.name}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-500 uppercase font-bold block mb-1">{language === Language.HI ? 'रैंक' : 'Rank'}</span>
                          <span className="text-sm font-bold text-white font-mono">{farmedProgress[showFlexCard]?.extractedRank || (language === Language.HI ? "शीर्ष टियर" : "Top Tier")}</span>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-white/5 flex gap-4 text-[9px] font-mono text-slate-500 uppercase">
                        <span>April 2026 Alpha</span>
                         <span>•</span>
                        <span>Orbit Sync Active</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-6 bg-slate-950 border-t border-white/5 flex flex-col gap-3">
                  <button 
                    onClick={() => {
                      const text = language === Language.HI 
                        ? `🚀 मुझे ${airdrops.find(a => a.id === showFlexCard)?.name} एयरड्रॉप से ${farmedProgress[showFlexCard]?.estimatedUSD} मिल रहा है! क्या आप अभी भी सो रहे हैं? अभी ऑर्बिटल डैशबोर्ड से जुड़ें।`
                        : `🚀 I'm getting ${farmedProgress[showFlexCard]?.estimatedUSD} from the ${airdrops.find(a => a.id === showFlexCard)?.name} airdrop! Are you still sleeping? Join the Orbital Dashboard now.`;
                      navigator.clipboard.writeText(text);
                      alert(language === Language.HI ? "क्लिपबोर्ड पर कॉपी किया गया! इसे दोस्तों के साथ शेयर करें।" : "Copied to clipboard! Share it with friends.");
                    }}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-900/40"
                  >
                    {language === Language.HI ? 'शेयर लिंक कॉपी करें' : 'Copy Share Link'}
                  </button>
                  <button onClick={() => setShowFlexCard(null)} className="w-full py-2 text-slate-500 text-xs font-bold hover:text-white transition-all">{t.close}</button>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

