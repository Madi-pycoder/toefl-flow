import { useState, useEffect, useRef } from 'react';
import { Headphones, Play, Pause, Sparkles, CheckCircle, XCircle, ChevronRight, ChevronLeft, Loader2, Volume2 } from 'lucide-react';
import { storage } from '../utils/storage';
import { ollamaAPI, LISTENING_SYSTEM_PROMPT } from '../utils/ollama';

export default function ListeningPractice({ vocabList, onRefresh, userSettings }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentLecture, setCurrentLecture] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [error, setError] = useState('');
  
  const speechRef = useRef(null);
  const utteranceRef = useRef(null);

  useEffect(() => {
    // Cleanup speech on unmount
    return () => {
      if (speechRef.current) {
        speechRef.current.cancel();
      }
    };
  }, []);

  const generateLecture = async () => {
    setIsGenerating(true);
    setError('');
    setCurrentLecture(null);
    setSelectedAnswers({});
    setShowResults(false);
    setCurrentQuestionIndex(0);
    setHasPlayed(false);
    setIsPlaying(false);
    setIsPaused(false);

    try {
      // Get target words from vocab list (words marked as "In Progress")
      const targetWords = vocabList
        .filter(w => w.status === 'In Progress')
        .slice(0, 5)
        .map(w => w.word);

      const prompt = 'Generate a TOEFL listening lecture transcript with multiple-choice questions on an academic topic.';
      const systemPrompt = LISTENING_SYSTEM_PROMPT(targetWords);
      
      const response = await ollamaAPI.generateResponse(
        prompt,
        systemPrompt,
        userSettings.modelName
      );

      console.log('Raw AI Response:', response);
      
      const parsedData = ollamaAPI.parseJSONFromResponse(response);

      if (!parsedData) {
        console.error('Failed to parse. Response was:', response);
        // Use fallback sample data if parsing fails
        console.log('Using fallback sample data');
        setCurrentLecture(getSampleLecture());
        setError('AI parsing failed, using sample data for testing.');
        return;
      }

      setCurrentLecture(parsedData);
    } catch (err) {
      console.error('Generation error:', err);
      // Use fallback sample data on error
      console.log('Using fallback sample data due to error');
      setCurrentLecture(getSampleLecture());
      setError(`${err.message}. Using sample data for testing.`);
    } finally {
      setIsGenerating(false);
    }
  };

  const getSampleLecture = () => ({
    title: "The Science of Memory Formation",
    transcript: "Good morning, everyone. Today we're going to explore the fascinating process of memory formation in the human brain. Memory isn't just one single process; it's actually a complex system involving multiple brain regions working together.\n\nWhen we experience something new, information first enters our sensory memory. This is very brief, lasting only seconds. If we pay attention to this information, it moves to short-term memory, where we can hold it for about 20 to 30 seconds. But for information to become a long-term memory, it must undergo a process called consolidation.\n\nConsolidation primarily occurs during sleep, particularly during the deep stages of sleep. During this time, the hippocampus, which is crucial for forming new memories, replays the day's experiences and strengthens the neural connections associated with them. This is why getting adequate sleep is so important for learning.\n\nThere are different types of long-term memory. Declarative memory includes facts and events that we can consciously recall, like what you had for breakfast or the capital of France. Non-declarative memory, on the other hand, includes skills and habits that we perform without conscious thought, like riding a bicycle or typing on a keyboard.\n\nInterestingly, memories aren't stored like files in a computer cabinet. Each time we recall a memory, it becomes slightly modified. This process, called reconsolidation, means that our memories can change over time based on our current experiences and emotions.\n\nUnderstanding how memory works has important implications for education. For example, spaced repetition—reviewing material at increasing intervals—is far more effective than cramming. This technique takes advantage of how consolidation strengthens neural connections over time.\n\nIn conclusion, memory formation is a dynamic process that continues throughout our lives. By understanding how it works, we can develop better strategies for learning and preserving our cognitive health as we age.",
    questions: [
      {
        id: 1,
        question: "According to the lecture, when does memory consolidation primarily occur?",
        options: [
          "During periods of intense concentration",
          "During deep stages of sleep",
          "Immediately after learning new information",
          "During physical exercise"
        ],
        correctAnswer: 1,
        explanation: "The speaker states that consolidation 'primarily occurs during sleep, particularly during the deep stages of sleep.'"
      },
      {
        id: 2,
        question: "What is the main difference between declarative and non-declarative memory?",
        options: [
          "Declarative memory lasts longer than non-declarative memory",
          "Declarative memory involves conscious recall, while non-declarative does not",
          "Non-declarative memory is only formed during childhood",
          "Declarative memory is stored in the hippocampus only"
        ],
        correctAnswer: 1,
        explanation: "The lecture explains that declarative memory includes facts we can 'consciously recall,' while non-declarative memory includes skills we perform 'without conscious thought.'"
      },
      {
        id: 3,
        question: "What happens to memories each time they are recalled?",
        options: [
          "They become permanently fixed",
          "They are completely erased and reformed",
          "They become slightly modified through reconsolidation",
          "They transfer from short-term to long-term memory"
        ],
        correctAnswer: 2,
        explanation: "The speaker explains that 'each time we recall a memory, it becomes slightly modified' through a process called reconsolidation."
      },
      {
        id: 4,
        question: "Why is spaced repetition more effective than cramming for learning?",
        options: [
          "It allows for more study time overall",
          "It takes advantage of how consolidation strengthens neural connections over time",
          "It focuses on declarative memory only",
          "It prevents the need for sleep"
        ],
        correctAnswer: 1,
        explanation: "The lecture states that spaced repetition 'takes advantage of how consolidation strengthens neural connections over time,' making it more effective than cramming."
      }
    ]
  });

  const handlePlay = () => {
    if (!currentLecture || !currentLecture.transcript) return;

    // Cancel any existing speech
    if (speechRef.current) {
      speechRef.current.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(currentLecture.transcript);
    utteranceRef.current = utterance;

    // Try to get an English voice
    const voices = speechSynthesis.getVoices();
    const englishVoice = voices.find(voice => 
      voice.lang.startsWith('en') && voice.name.includes('Google')
    ) || voices.find(voice => voice.lang.startsWith('en'));
    
    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    utterance.rate = 0.9; // Slightly slower for academic content
    utterance.pitch = 1;

    utterance.onstart = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setHasPlayed(true);
    };

    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event);
      setIsPlaying(false);
      setIsPaused(false);
      setError('Speech synthesis error. Please try again.');
    };

    speechRef.current = speechSynthesis;
    speechSynthesis.speak(utterance);
  };

  const handlePause = () => {
    if (speechRef.current) {
      if (isPaused) {
        speechRef.current.resume();
        setIsPaused(false);
      } else {
        speechRef.current.pause();
        setIsPaused(true);
      }
    }
  };

  const handleStop = () => {
    if (speechRef.current) {
      speechRef.current.cancel();
      setIsPlaying(false);
      setIsPaused(false);
    }
  };

  const handleAnswerSelect = (questionId, optionIndex) => {
    if (showResults) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const handleSubmit = () => {
    setShowResults(true);
    
    // Calculate score
    let correctCount = 0;
    currentLecture.questions.forEach(question => {
      if (selectedAnswers[question.id] === question.correctAnswer) {
        correctCount++;
      }
    });
    
    const score = Math.round((correctCount / currentLecture.questions.length) * 30);
    
    // Save session
    storage.addListeningSession({
      lectureTitle: currentLecture.title,
      score,
      totalQuestions: currentLecture.questions.length,
      correctAnswers: correctCount,
      answers: selectedAnswers
    });
    
    onRefresh();
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < currentLecture.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const currentQuestion = currentLecture?.questions[currentQuestionIndex];
  const isAnswered = selectedAnswers[currentQuestion?.id] !== undefined;
  const isCorrect = currentQuestion && selectedAnswers[currentQuestion.id] === currentQuestion.correctAnswer;

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-slate-100 mb-2">Listening Practice</h2>
        <p className="text-slate-400">Academic lectures with text-to-speech audio</p>
      </div>

      {/* Generate Button */}
      {!currentLecture && (
        <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 mb-6">
          <button
            onClick={generateLecture}
            disabled={isGenerating}
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-semibold rounded-lg transition-all flex items-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating Lecture...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate Listening Lecture
              </>
            )}
          </button>
          {error && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}
        </div>
      )}

      {currentLecture && (
        <div className="flex-1 flex gap-6 min-h-0">
          {/* Left Side - Audio Player */}
          <div className="flex-1 flex flex-col bg-slate-900 rounded-lg p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <Headphones className="w-6 h-6 text-emerald-500" />
              <h3 className="text-xl font-semibold text-slate-100">{currentLecture.title}</h3>
            </div>

            {/* Audio Player Interface */}
            <div className="bg-slate-800 rounded-lg p-6 mb-4">
              <div className="flex items-center justify-center gap-4 mb-4">
                {!isPlaying && !hasPlayed && (
                  <button
                    onClick={handlePlay}
                    className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 flex items-center justify-center transition-all"
                  >
                    <Play className="w-8 h-8 ml-1" />
                  </button>
                )}
                {isPlaying && (
                  <button
                    onClick={handlePause}
                    className="w-16 h-16 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center transition-all"
                  >
                    {isPaused ? (
                      <Play className="w-8 h-8 ml-1" />
                    ) : (
                      <Pause className="w-8 h-8" />
                    )}
                  </button>
                )}
                {(isPlaying || isPaused) && (
                  <button
                    onClick={handleStop}
                    className="w-12 h-12 rounded-full bg-slate-700 hover:bg-slate-600 text-slate-300 flex items-center justify-center transition-all"
                  >
                    <Volume2 className="w-6 h-6" />
                  </button>
                )}
              </div>

              <div className="text-center">
                {isPlaying && (
                  <p className="text-amber-500 font-medium flex items-center justify-center gap-2">
                    <Volume2 className="w-4 h-4" />
                    Playing audio...
                  </p>
                )}
                {isPaused && (
                  <p className="text-slate-400 font-medium">Paused</p>
                )}
                {!isPlaying && !hasPlayed && (
                  <p className="text-slate-400">Click play to start the lecture</p>
                )}
                {hasPlayed && !isPlaying && (
                  <p className="text-emerald-500 font-medium flex items-center justify-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Audio completed
                  </p>
                )}
              </div>
            </div>

            {/* Transcript (hidden during playback) */}
            {hasPlayed && !isPlaying && (
              <div className="flex-1 bg-slate-800 rounded-lg p-4 overflow-auto">
                <h4 className="text-sm font-semibold text-slate-400 mb-2">Transcript</h4>
                <p className="text-slate-300 leading-relaxed whitespace-pre-line text-sm">
                  {currentLecture.transcript}
                </p>
              </div>
            )}

            {!hasPlayed && (
              <div className="flex-1 bg-slate-800 rounded-lg p-4 flex items-center justify-center">
                <p className="text-slate-400 text-center">
                  <Volume2 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  Questions will appear after the audio completes
                </p>
              </div>
            )}
          </div>

          {/* Right Side - Questions */}
          <div className="w-96 flex flex-col bg-slate-900 rounded-lg border border-slate-800">
            {!hasPlayed ? (
              <div className="flex-1 flex items-center justify-center p-6">
                <div className="text-center">
                  <Headphones className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">Listen to the lecture first</p>
                  <p className="text-slate-500 text-sm mt-2">Questions will appear here after playback</p>
                </div>
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold text-slate-100">Question {currentQuestionIndex + 1} of {currentLecture.questions.length}</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={handlePreviousQuestion}
                        disabled={currentQuestionIndex === 0}
                        className="p-2 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-slate-400"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={handleNextQuestion}
                        disabled={currentQuestionIndex === currentLecture.questions.length - 1}
                        className="p-2 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-slate-400"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Question Navigation Dots */}
                  <div className="flex gap-1 flex-wrap">
                    {currentLecture.questions.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentQuestionIndex(idx)}
                        className={`w-6 h-6 rounded text-xs font-medium transition-all ${
                          idx === currentQuestionIndex
                            ? 'bg-emerald-500 text-slate-950'
                            : selectedAnswers[currentLecture.questions[idx].id] !== undefined
                            ? 'bg-slate-700 text-slate-300'
                            : 'bg-slate-800 text-slate-500 hover:bg-slate-700'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 p-4 overflow-auto">
                  {currentQuestion && (
                    <div className="space-y-4">
                      <p className="text-slate-100 font-medium">{currentQuestion.question}</p>
                      
                      <div className="space-y-2">
                        {currentQuestion.options.map((option, idx) => {
                          const isSelected = selectedAnswers[currentQuestion.id] === idx;
                          const isCorrectOption = idx === currentQuestion.correctAnswer;
                          
                          let optionClass = 'bg-slate-800 border-slate-700 hover:bg-slate-700';
                          
                          if (showResults) {
                            if (isCorrectOption) {
                              optionClass = 'bg-emerald-500/20 border-emerald-500/50';
                            } else if (isSelected && !isCorrectOption) {
                              optionClass = 'bg-red-500/20 border-red-500/50';
                            }
                          } else if (isSelected) {
                            optionClass = 'bg-emerald-500/20 border-emerald-500/30';
                          }
                          
                          return (
                            <button
                              key={idx}
                              onClick={() => handleAnswerSelect(currentQuestion.id, idx)}
                              disabled={showResults}
                              className={`w-full text-left p-3 rounded-lg border transition-all ${optionClass}`}
                            >
                              <div className="flex items-start gap-3">
                                <span className="font-medium text-slate-300 min-w-[20px]">
                                  {String.fromCharCode(65 + idx)}.
                                </span>
                                <span className="text-slate-200">{option}</span>
                                {showResults && isCorrectOption && (
                                  <CheckCircle className="w-5 h-5 text-emerald-500 ml-auto flex-shrink-0" />
                                )}
                                {showResults && isSelected && !isCorrectOption && (
                                  <XCircle className="w-5 h-5 text-red-500 ml-auto flex-shrink-0" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {showResults && (
                        <div className={`p-3 rounded-lg border ${
                          isCorrect ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-red-500/10 border-red-500/30'
                        }`}>
                          <p className={`text-sm ${isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>
                            {currentQuestion.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-slate-800">
                  {!showResults ? (
                    <button
                      onClick={handleSubmit}
                      disabled={Object.keys(selectedAnswers).length < currentLecture.questions.length}
                      className="w-full px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-semibold rounded-lg transition-all"
                    >
                      Submit Section
                    </button>
                  ) : (
                    <button
                      onClick={generateLecture}
                      className="w-full px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-5 h-5" />
                      Generate New Lecture
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
