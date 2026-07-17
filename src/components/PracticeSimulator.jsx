import { useState, useEffect, useRef } from 'react';
import { Mic, PenTool, Clock, Send, Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { storage } from '../utils/storage';
import { ollamaAPI, EVALUATION_SYSTEM_PROMPT } from '../utils/ollama';

const TOEFL_WRITING_PROMPTS = [
  "Do you agree or disagree with the following statement? Technology has made the world a better place to live.",
  "Some people believe that universities should focus on providing academic skills, while others think they should prepare students for employment. Discuss both views.",
  "Do you agree or disagree with the following statement? It is better to work in a team than to work alone.",
  "Some people think that the best way to reduce crime is to give longer prison sentences. Others, however, believe there are better alternative ways. Discuss both views.",
  "Do you agree or disagree with the following statement? Parents are the best teachers.",
  "Some people believe that success in life comes from taking risks or chances. Others believe that success results from careful planning. Discuss both views.",
  "Do you agree or disagree with the following statement? A person should never make an important decision alone.",
  "Some people think that environmental problems are too big for individuals to solve. Others believe that individuals can make a difference. Discuss both views.",
  "Do you agree or disagree with the following statement? The media should not show details of crimes.",
  "Some people believe that it is important to protect the environment, even at the cost of economic development. Others believe that economic development should take priority. Discuss both views.",
  "Do you agree or disagree with the following statement? It is more important for students to study history and literature than it is for them to study science and mathematics.",
  "Some people think that governments should spend more money on public transportation. Others believe that money should be spent on improving roads and highways. Discuss both views.",
  "Do you agree or disagree with the following statement? People should read only those books that are about real events, real people, and established facts.",
  "Some people believe that it is better to live in a city, while others prefer the countryside. Discuss both views.",
  "Do you agree or disagree with the following statement? The ability to maintain friendships with a small number of people over a long period of time is more important for happiness than the ability to make many new friends easily."
];

const TOEFL_SPEAKING_PROMPTS = [
  "Some people prefer to spend their free time outdoors. Others prefer to spend their free time indoors. Which do you prefer and why?",
  "Do you agree or disagree with the following statement? It is better to be a leader than a follower.",
  "Some people believe that it is important to learn a foreign language. Others believe that it is not necessary. What is your opinion?",
  "Some people prefer to work for a large company. Others prefer to work for a small company. Which do you prefer and why?",
  "Do you agree or disagree with the following statement? It is better to make decisions quickly than to think carefully about them.",
  "Some people believe that technology has made communication easier. Others believe that it has made communication more difficult. What is your opinion?",
  "Some people prefer to live in a place with a warm climate. Others prefer a place with a cold climate. Which do you prefer and why?",
  "Do you agree or disagree with the following statement? It is important to have a hobby.",
  "Some people believe that it is better to be self-employed. Others prefer to work for someone else. What is your opinion?",
  "Some people prefer to shop in physical stores. Others prefer to shop online. Which do you prefer and why?",
  "Do you agree or disagree with the following statement? It is better to be honest than to be polite.",
  "Some people believe that social media has a positive impact on society. Others believe it has a negative impact. What is your opinion?",
  "Some people prefer to travel alone. Others prefer to travel with a group. Which do you prefer and why?",
  "Do you agree or disagree with the following statement? It is important to keep up with current events.",
  "Some people believe that it is better to live in the present moment. Others believe it is important to plan for the future. What is your opinion?"
];

export default function PracticeSimulator({ vocabList, onRefresh, userSettings }) {
  const [practiceType, setPracticeType] = useState('writing');
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [timer, setTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [error, setError] = useState('');
  const [targetWords, setTargetWords] = useState([]);
  const [usedTargetWords, setUsedTargetWords] = useState(new Set());
  
  const timerRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isTimerRunning && timer > 0) {
      timerRef.current = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    } else if (timer === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isTimerRunning, timer]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const generatePrompt = () => {
    const prompts = practiceType === 'writing' ? TOEFL_WRITING_PROMPTS : TOEFL_SPEAKING_PROMPTS;
    const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
    setPrompt(randomPrompt);
    setResponse('');
    setEvaluation(null);
    setError('');
    
    // Set timer based on practice type
    const timeLimit = practiceType === 'writing' ? 20 * 60 : 45; // 20 min for writing, 45s for speaking
    setTimer(timeLimit);
    setIsTimerRunning(true);
    
    // Select random target words
    const inProgressWords = vocabList.filter(w => w.status === 'In Progress');
    const shuffled = inProgressWords.sort(() => 0.5 - Math.random());
    setTargetWords(shuffled.slice(0, 5));
    setUsedTargetWords(new Set());
  };

  const handleResponseChange = (e) => {
    const text = e.target.value;
    setResponse(text);
    
    // Check for target words in the response
    const newUsedWords = new Set();
    targetWords.forEach(wordObj => {
      const wordRegex = new RegExp(`\\b${wordObj.word}\\b`, 'gi');
      if (wordRegex.test(text)) {
        newUsedWords.add(wordObj.word);
      }
    });
    setUsedTargetWords(newUsedWords);
  };

  const handleSubmit = async () => {
    if (!response.trim()) {
      setError('Please provide a response before submitting.');
      return;
    }

    setIsEvaluating(true);
    setError('');

    try {
      const evaluationPrompt = `Evaluate the following ${practiceType} response based on TOEFL rubrics.

Prompt: ${prompt}

Student Response: ${response}

${targetWords.length > 0 ? `Target Vocabulary to check: ${targetWords.map(w => w.word).join(', ')}` : ''}`;

      const aiResponse = await ollamaAPI.generateResponse(
        evaluationPrompt,
        EVALUATION_SYSTEM_PROMPT,
        userSettings.modelName
      );

      const parsedEvaluation = ollamaAPI.parseJSONFromResponse(aiResponse);

      if (!parsedEvaluation) {
        throw new Error('Failed to parse evaluation from AI response');
      }

      setEvaluation(parsedEvaluation);

      // Update usage counts for correctly used target words
      if (parsedEvaluation.targetVocabCheck?.usedCorrectly) {
        parsedEvaluation.targetVocabCheck.usedCorrectly.forEach(word => {
          const vocabWord = vocabList.find(v => v.word.toLowerCase() === word.toLowerCase());
          if (vocabWord) {
            const newUsageCount = vocabWord.usageCount + 1;
            const newStatus = newUsageCount >= 3 ? 'Mastered' : vocabWord.status;
            storage.updateVocabWord(vocabWord.id, {
              usageCount: newUsageCount,
              status: newStatus
            });
          }
        });
        onRefresh();
      }

      // Save practice session
      storage.addPracticeSession({
        prompt,
        response,
        type: practiceType === 'writing' ? 'Writing' : 'Speaking',
        score: parsedEvaluation.score,
        feedback: parsedEvaluation.generalFeedback
      });
      onRefresh();

    } catch (err) {
      setError(err.message || 'Failed to evaluate response. Please check Ollama connection.');
      console.error('Evaluation error:', err);
    } finally {
      setIsEvaluating(false);
      setIsTimerRunning(false);
    }
  };

  const startTimer = () => {
    if (!isTimerRunning && timer > 0) {
      setIsTimerRunning(true);
    }
  };

  const pauseTimer = () => {
    setIsTimerRunning(false);
  };

  const resetTimer = () => {
    const timeLimit = practiceType === 'writing' ? 20 * 60 : 45;
    setTimer(timeLimit);
    setIsTimerRunning(false);
  };

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-slate-100 mb-2">TOEFL Practice Simulator</h2>
        <p className="text-slate-400">Practice with AI-powered evaluation</p>
      </div>

      {/* Setup Panel */}
      <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 mb-6">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPracticeType('writing')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                practiceType === 'writing'
                  ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              <PenTool className="w-5 h-5" />
              Writing
            </button>
            <button
              onClick={() => setPracticeType('speaking')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                practiceType === 'speaking'
                  ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              <Mic className="w-5 h-5" />
              Speaking
            </button>
          </div>
          
          <button
            onClick={generatePrompt}
            disabled={isGenerating}
            className="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-semibold rounded-lg transition-all flex items-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating...
              </>
            ) : (
              'Generate TOEFL Prompt'
            )}
          </button>
        </div>
      </div>

      {prompt && (
        <div className="flex-1 flex gap-6 min-h-0">
          {/* Left Side - Prompt and Response */}
          <div className="flex-1 flex flex-col min-h-0">
            <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 mb-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-100">Prompt</h3>
                <div className="flex items-center gap-3">
                  <div className={`flex items-center gap-2 px-3 py-1 rounded-lg ${
                    timer <= 60 ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-500'
                  }`}>
                    <Clock className="w-4 h-4" />
                    <span className="font-mono font-semibold">{formatTime(timer)}</span>
                  </div>
                  <button
                    onClick={isTimerRunning ? pauseTimer : startTimer}
                    className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400"
                    title={isTimerRunning ? 'Pause Timer' : 'Start Timer'}
                  >
                    {isTimerRunning ? '⏸' : '▶'}
                  </button>
                  <button
                    onClick={resetTimer}
                    className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400"
                    title="Reset Timer"
                  >
                    ↺
                  </button>
                </div>
              </div>
              <p className="text-slate-300 leading-relaxed">{prompt}</p>
            </div>

            <div className="flex-1 bg-slate-900 rounded-lg p-6 border border-slate-800 flex flex-col">
              <h3 className="text-lg font-semibold text-slate-100 mb-4">Your Response</h3>
              <textarea
                ref={textareaRef}
                value={response}
                onChange={handleResponseChange}
                placeholder="Write your response here..."
                className="flex-1 w-full bg-slate-800 border border-slate-700 rounded-lg p-4 text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none"
              />
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleSubmit}
                  disabled={isEvaluating || !response.trim()}
                  className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-semibold rounded-lg transition-all flex items-center gap-2"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Evaluating...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Submit for Review
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Side - Target Vocabulary */}
          <div className="w-80 flex flex-col min-h-0">
            <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 sticky top-0">
              <h3 className="text-lg font-semibold text-slate-100 mb-4">Active Vocabulary Target</h3>
              {targetWords.length === 0 ? (
                <p className="text-slate-400 text-sm">No target words. Add vocabulary to your list first.</p>
              ) : (
                <div className="space-y-3">
                  {targetWords.map((word) => {
                    const isUsed = usedTargetWords.has(word.word.toLowerCase());
                    return (
                      <div
                        key={word.id}
                        className={`p-3 rounded-lg border ${
                          isUsed
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-800 border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-100 capitalize">{word.word}</span>
                          {isUsed ? (
                            <CheckCircle className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <XCircle className="w-5 h-5 text-slate-500" />
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{word.definition}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Evaluation Results */}
      {evaluation && (
        <div className="mt-6 bg-slate-900 rounded-lg p-6 border border-slate-800">
          <h3 className="text-xl font-semibold text-slate-100 mb-6 flex items-center gap-2">
            <CheckCircle className="w-6 h-6 text-emerald-500" />
            Evaluation Results
          </h3>

          <div className="grid gap-6">
            {/* Score */}
            <div className="bg-slate-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Score</span>
                <span className="text-3xl font-bold text-emerald-500">{evaluation.score}/30</span>
              </div>
            </div>

            {/* Grammar Fixes */}
            {evaluation.grammarFixes && evaluation.grammarFixes.length > 0 && (
              <div className="bg-slate-800 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-slate-100 mb-3">Grammar Fixes</h4>
                <div className="space-y-3">
                  {evaluation.grammarFixes.map((fix, idx) => (
                    <div key={idx} className="border-l-2 border-red-500 pl-3">
                      <p className="text-red-400 line-through text-sm">{fix.original}</p>
                      <p className="text-emerald-400 text-sm">{fix.corrected}</p>
                      <p className="text-slate-400 text-xs mt-1">{fix.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vocabulary Enhancements */}
            {evaluation.vocabularyEnhancements && evaluation.vocabularyEnhancements.length > 0 && (
              <div className="bg-slate-800 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-slate-100 mb-3">Vocabulary Enhancements</h4>
                <div className="space-y-3">
                  {evaluation.vocabularyEnhancements.map((enhancement, idx) => (
                    <div key={idx} className="border-l-2 border-amber-500 pl-3">
                      <p className="text-slate-300">
                        <span className="text-amber-400">{enhancement.weakWord}</span> →{' '}
                        <span className="text-emerald-400">{enhancement.betterAlternative}</span>
                      </p>
                      <p className="text-slate-400 text-xs mt-1">{enhancement.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Target Vocabulary Check */}
            {evaluation.targetVocabCheck && (
              <div className="bg-slate-800 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-slate-100 mb-3">Target Vocabulary Check</h4>
                <div className="space-y-3">
                  {evaluation.targetVocabCheck.usedCorrectly && evaluation.targetVocabCheck.usedCorrectly.length > 0 && (
                    <div>
                      <p className="text-emerald-400 text-sm mb-2">Used Correctly:</p>
                      <div className="flex flex-wrap gap-2">
                        {evaluation.targetVocabCheck.usedCorrectly.map((word, idx) => (
                          <span key={idx} className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded text-sm">
                            ✓ {word}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {evaluation.targetVocabCheck.usedIncorrectly && evaluation.targetVocabCheck.usedIncorrectly.length > 0 && (
                    <div>
                      <p className="text-red-400 text-sm mb-2">Used Incorrectly:</p>
                      <div className="space-y-2">
                        {evaluation.targetVocabCheck.usedIncorrectly.map((item, idx) => (
                          <div key={idx} className="text-sm">
                            <span className="text-red-400">{item.word}</span>
                            <span className="text-slate-400 ml-2">- {item.fix}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* General Feedback */}
            {evaluation.generalFeedback && (
              <div className="bg-slate-800 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-slate-100 mb-3">General Feedback</h4>
                <p className="text-slate-300 leading-relaxed">{evaluation.generalFeedback}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
