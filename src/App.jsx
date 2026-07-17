import { useState, useEffect } from 'react';
import { BookOpen, Mic, Settings as SettingsIcon, LayoutDashboard, Book, Headphones } from 'lucide-react';
import Dashboard from './components/Dashboard';
import PracticeSimulator from './components/PracticeSimulator';
import ReadingPractice from './components/ReadingPractice';
import ListeningPractice from './components/ListeningPractice';
import Settings from './components/Settings';
import { storage } from './utils/storage';

function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [vocabList, setVocabList] = useState([]);
  const [practiceHistory, setPracticeHistory] = useState([]);
  const [userSettings, setUserSettings] = useState({});
  const [cumulativeStats, setCumulativeStats] = useState({ totalWordsAdded: 0, totalSessions: 0 });

  useEffect(() => {
    setVocabList(storage.getVocabList());
    setPracticeHistory(storage.getPracticeHistory());
    setUserSettings(storage.getUserSettings());
    setCumulativeStats(storage.getCumulativeStats());
  }, []);

  const refreshData = () => {
    setVocabList(storage.getVocabList());
    setPracticeHistory(storage.getPracticeHistory());
    setUserSettings(storage.getUserSettings());
    setCumulativeStats(storage.getCumulativeStats());
  };

  const views = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'practice', label: 'Practice', icon: Mic },
    { id: 'reading', label: 'Reading', icon: Book },
    { id: 'listening', label: 'Listening', icon: Headphones },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-emerald-500" />
            <h1 className="text-xl font-bold text-emerald-500">TOEFL Flow</h1>
          </div>
          <p className="text-slate-400 text-sm mt-2">B2 → C1/C2 Upgrade</p>
        </div>

        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {views.map((view) => {
              const Icon = view.icon;
              return (
                <li key={view.id}>
                  <button
                    onClick={() => setCurrentView(view.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      currentView === view.id
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{view.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800 rounded-lg p-4">
            <p className="text-xs text-slate-400 mb-2">Total Progress</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Words Added:</span>
                <span className="text-emerald-500 font-medium">
                  {cumulativeStats.totalWordsAdded}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Sessions:</span>
                <span className="text-emerald-500 font-medium">
                  {cumulativeStats.totalSessions}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">In Progress:</span>
                <span className="text-amber-500 font-medium">
                  {vocabList.filter(w => w.status === 'In Progress').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Mastered:</span>
                <span className="text-emerald-500 font-medium">
                  {vocabList.filter(w => w.status === 'Mastered').length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {currentView === 'dashboard' && (
          <Dashboard 
            vocabList={vocabList} 
            onRefresh={refreshData}
          />
        )}
        {currentView === 'practice' && (
          <PracticeSimulator 
            vocabList={vocabList}
            onRefresh={refreshData}
            userSettings={userSettings}
          />
        )}
        {currentView === 'reading' && (
          <ReadingPractice 
            vocabList={vocabList}
            onRefresh={refreshData}
            userSettings={userSettings}
          />
        )}
        {currentView === 'listening' && (
          <ListeningPractice 
            vocabList={vocabList}
            onRefresh={refreshData}
            userSettings={userSettings}
          />
        )}
        {currentView === 'settings' && (
          <Settings 
            userSettings={userSettings}
            onRefresh={refreshData}
          />
        )}
      </main>
    </div>
  );
}

export default App;
