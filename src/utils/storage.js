const STORAGE_KEYS = {
  USER_SETTINGS: 'toeflFlow_userSettings',
  VOCAB_LIST: 'toeflFlow_vocabList',
  PRACTICE_HISTORY: 'toeflFlow_practiceHistory',
  CUMULATIVE_STATS: 'toeflFlow_cumulativeStats'
};

const DEFAULT_SETTINGS = {
  modelName: 'llama3.1:8b'
};

export const storage = {
  getUserSettings: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_SETTINGS);
      return stored ? JSON.parse(stored) : DEFAULT_SETTINGS;
    } catch (error) {
      console.error('Error reading user settings:', error);
      return DEFAULT_SETTINGS;
    }
  },

  setUserSettings: (settings) => {
    try {
      localStorage.setItem(STORAGE_KEYS.USER_SETTINGS, JSON.stringify(settings));
    } catch (error) {
      console.error('Error saving user settings:', error);
    }
  },

  getVocabList: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.VOCAB_LIST);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading vocab list:', error);
      return [];
    }
  },

  setVocabList: (vocabList) => {
    try {
      localStorage.setItem(STORAGE_KEYS.VOCAB_LIST, JSON.stringify(vocabList));
    } catch (error) {
      console.error('Error saving vocab list:', error);
    }
  },

  getPracticeHistory: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PRACTICE_HISTORY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading practice history:', error);
      return [];
    }
  },

  setPracticeHistory: (history) => {
    try {
      localStorage.setItem(STORAGE_KEYS.PRACTICE_HISTORY, JSON.stringify(history));
    } catch (error) {
      console.error('Error saving practice history:', error);
    }
  },

  addVocabWord: (word) => {
    const list = storage.getVocabList();
    const newWord = {
      id: Date.now().toString(),
      ...word,
      status: 'In Progress',
      usageCount: 0,
      createdAt: new Date().toISOString()
    };
    list.push(newWord);
    storage.setVocabList(list);
    
    // Increment cumulative words added
    const stats = storage.getCumulativeStats();
    storage.setCumulativeStats({
      ...stats,
      totalWordsAdded: stats.totalWordsAdded + 1
    });
    
    return newWord;
  },

  updateVocabWord: (id, updates) => {
    const list = storage.getVocabList();
    const index = list.findIndex(w => w.id === id);
    if (index !== -1) {
      list[index] = { ...list[index], ...updates };
      storage.setVocabList(list);
      return list[index];
    }
    return null;
  },

  deleteVocabWord: (id) => {
    const list = storage.getVocabList();
    const filtered = list.filter(w => w.id !== id);
    storage.setVocabList(filtered);
  },

  addPracticeSession: (session) => {
    const history = storage.getPracticeHistory();
    const newSession = {
      id: Date.now().toString(),
      ...session,
      date: new Date().toISOString()
    };
    history.push(newSession);
    storage.setPracticeHistory(history);
    
    // Increment cumulative sessions
    const stats = storage.getCumulativeStats();
    storage.setCumulativeStats({
      ...stats,
      totalSessions: stats.totalSessions + 1
    });
    
    return newSession;
  },

  getCumulativeStats: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CUMULATIVE_STATS);
      return stored ? JSON.parse(stored) : { totalWordsAdded: 0, totalSessions: 0 };
    } catch (error) {
      console.error('Error reading cumulative stats:', error);
      return { totalWordsAdded: 0, totalSessions: 0 };
    }
  },

  setCumulativeStats: (stats) => {
    try {
      localStorage.setItem(STORAGE_KEYS.CUMULATIVE_STATS, JSON.stringify(stats));
    } catch (error) {
      console.error('Error saving cumulative stats:', error);
    }
  },

  addReadingSession: (session) => {
    const history = storage.getPracticeHistory();
    const newSession = {
      id: Date.now().toString(),
      ...session,
      type: 'Reading',
      date: new Date().toISOString()
    };
    history.push(newSession);
    storage.setPracticeHistory(history);
    
    // Increment cumulative sessions
    const stats = storage.getCumulativeStats();
    storage.setCumulativeStats({
      ...stats,
      totalSessions: stats.totalSessions + 1
    });
    
    return newSession;
  },

  addListeningSession: (session) => {
    const history = storage.getPracticeHistory();
    const newSession = {
      id: Date.now().toString(),
      ...session,
      type: 'Listening',
      date: new Date().toISOString()
    };
    history.push(newSession);
    storage.setPracticeHistory(history);
    
    // Increment cumulative sessions
    const stats = storage.getCumulativeStats();
    storage.setCumulativeStats({
      ...stats,
      totalSessions: stats.totalSessions + 1
    });
    
    return newSession;
  }
};
