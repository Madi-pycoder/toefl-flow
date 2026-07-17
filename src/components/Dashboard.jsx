import { useState } from 'react';
import { Search, Plus, Trash2, Check, X, Loader2, Sparkles } from 'lucide-react';
import { storage } from '../utils/storage';
import { ollamaAPI, LEXICON_SYSTEM_PROMPT } from '../utils/ollama';

export default function Dashboard({ vocabList, onRefresh }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyzeAndAdd = async () => {
    if (!searchTerm.trim()) return;

    setIsAnalyzing(true);
    setError('');

    try {
      const userSettings = storage.getUserSettings();
      const prompt = `Analyze the word "${searchTerm}" and provide its definition, C1/C2 level synonyms, common collocations, and academic example sentences.`;
      
      const response = await ollamaAPI.generateResponse(
        prompt,
        LEXICON_SYSTEM_PROMPT,
        userSettings.modelName
      );

      const parsedData = ollamaAPI.parseJSONFromResponse(response);

      if (!parsedData) {
        throw new Error('Failed to parse vocabulary data from AI response');
      }

      storage.addVocabWord({
        word: searchTerm.toLowerCase(),
        definition: parsedData.definition || '',
        synonyms: parsedData.synonyms || [],
        collocations: parsedData.collocations || [],
        examples: parsedData.examples || []
      });

      setSearchTerm('');
      onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to analyze word. Please check Ollama connection.');
      console.error('Analysis error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDelete = (id) => {
    storage.deleteVocabWord(id);
    onRefresh();
  };

  const handleToggleStatus = (id, currentStatus) => {
    const newStatus = currentStatus === 'In Progress' ? 'Mastered' : 'In Progress';
    storage.updateVocabWord(id, { status: newStatus });
    onRefresh();
  };

  const filteredVocab = vocabList.filter(word =>
    word.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
    word.definition.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const inProgressCount = vocabList.filter(w => w.status === 'In Progress').length;
  const masteredCount = vocabList.filter(w => w.status === 'Mastered').length;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-100 mb-2">Dashboard</h2>
        <p className="text-slate-400">Build your C1/C2 vocabulary with AI-powered analysis</p>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-500">{inProgressCount}</p>
              <p className="text-sm text-slate-400">In Progress</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <Check className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-500">{masteredCount}</p>
              <p className="text-sm text-slate-400">Mastered</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <Plus className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-200">{vocabList.length}</p>
              <p className="text-sm text-slate-400">Total Words</p>
            </div>
          </div>
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 mb-8">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAnalyzeAndAdd()}
              placeholder="Enter a word to analyze..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-12 pr-4 py-3 text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <button
            onClick={handleAnalyzeAndAdd}
            disabled={isAnalyzing || !searchTerm.trim()}
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-semibold rounded-lg transition-all flex items-center gap-2"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Analyze & Add
              </>
            )}
          </button>
        </div>
        {error && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Vocabulary List */}
      <div className="bg-slate-900 rounded-lg border border-slate-800">
        <div className="p-6 border-b border-slate-800">
          <h3 className="text-xl font-semibold text-slate-100">Vocabulary List</h3>
        </div>
        
        {filteredVocab.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Sparkles className="w-12 h-12 mx-auto mb-4 text-slate-600" />
            <p>No words in your vocabulary yet.</p>
            <p className="text-sm mt-2">Add a word above to get started!</p>
          </div>
        ) : (
          <div className="grid gap-4 p-6">
            {filteredVocab.map((word) => (
              <div
                key={word.id}
                className={`bg-slate-800 rounded-lg p-5 border ${
                  word.status === 'Mastered' 
                    ? 'border-emerald-500/30' 
                    : 'border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <h4 className="text-lg font-semibold text-slate-100 capitalize">
                      {word.word}
                    </h4>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        word.status === 'Mastered'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {word.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      Used {word.usageCount}x
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleToggleStatus(word.id, word.status)}
                      className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
                      title={word.status === 'In Progress' ? 'Mark as Mastered' : 'Mark as In Progress'}
                    >
                      {word.status === 'In Progress' ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <X className="w-4 h-4 text-amber-500" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(word.id)}
                      className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
                      title="Delete word"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>

                <p className="text-slate-300 mb-4">{word.definition}</p>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-400 mb-1">Synonyms:</p>
                    <div className="flex flex-wrap gap-1">
                      {word.synonyms.map((synonym, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-slate-700 rounded text-slate-200"
                        >
                          {synonym}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-400 mb-1">Collocations:</p>
                    <div className="flex flex-wrap gap-1">
                      {word.collocations.map((collocation, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-slate-700 rounded text-slate-200"
                        >
                          {collocation}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {word.examples.length > 0 && (
                  <div className="mt-4">
                    <p className="text-slate-400 mb-2 text-sm">Examples:</p>
                    <ul className="space-y-1">
                      {word.examples.map((example, idx) => (
                        <li key={idx} className="text-slate-300 text-sm italic">
                          • {example}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
