import { useState } from 'react';
import { BookOpen, Sparkles, CheckCircle, XCircle, ChevronRight, ChevronLeft, Loader2 } from 'lucide-react';
import { storage } from '../utils/storage';
import { ollamaAPI, READING_SYSTEM_PROMPT } from '../utils/ollama';

export default function ReadingPractice({ vocabList, onRefresh, userSettings }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentPassage, setCurrentPassage] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [error, setError] = useState('');

  const generatePassage = async () => {
    setIsGenerating(true);
    setError('');
    setCurrentPassage(null);
    setSelectedAnswers({});
    setShowResults(false);
    setCurrentQuestionIndex(0);

    try {
      // Get target words from vocab list (words marked as "In Progress")
      const targetWords = vocabList
        .filter(w => w.status === 'In Progress')
        .slice(0, 5)
        .map(w => w.word);

      const prompt = 'Generate a TOEFL reading passage with multiple-choice questions on an academic topic.';
      const systemPrompt = READING_SYSTEM_PROMPT(targetWords);
      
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
        setCurrentPassage(getSamplePassage());
        setError('AI parsing failed, using sample data for testing.');
        return;
      }

      setCurrentPassage(parsedData);
    } catch (err) {
      console.error('Generation error:', err);
      // Use fallback sample data on error
      console.log('Using fallback sample data due to error');
      setCurrentPassage(getSamplePassage());
      setError(`${err.message}. Using sample data for testing.`);
    } finally {
      setIsGenerating(false);
    }
  };

  const getSamplePassage = () => ({
    title: "The Impact of Climate Change on Biodiversity",
    passage: "Climate change represents one of the most significant threats to global biodiversity in the modern era. As global temperatures continue to rise, ecosystems around the world are experiencing unprecedented shifts in species distribution, phenology, and ecosystem function. These changes are not merely academic concerns; they have profound implications for human societies that depend on healthy ecosystems for food security, clean water, and cultural services.\n\nOne of the most visible impacts of climate change is the shift in species ranges. Many species are moving toward the poles or to higher elevations in search of suitable conditions. This migration can lead to the introduction of invasive species in new areas, potentially disrupting established ecological communities. Furthermore, some species, particularly those with limited dispersal abilities or those already living in extreme environments, may face extinction as their habitat becomes increasingly unsuitable.\n\nPhenological changes—the timing of biological events such as flowering, migration, and reproduction—are also being observed across numerous taxa. These shifts can create mismatches between species that have evolved to interact at specific times. For example, if birds arrive at their breeding grounds after the peak insect abundance has passed, their reproductive success may be significantly reduced. Such cascading effects can destabilize entire food webs.\n\nMarine ecosystems are particularly vulnerable to climate change, with ocean acidification and warming waters threatening coral reefs and the countless species that depend on them. The loss of these ecosystems would represent not only a biological tragedy but also an economic one, as reefs provide critical services including coastal protection and fisheries support.\n\nAddressing the biodiversity crisis requires a multifaceted approach that includes reducing greenhouse gas emissions, protecting and restoring habitats, and enhancing the resilience of ecosystems through conservation strategies. The window for effective action is narrowing, but with concerted global effort, it may still be possible to mitigate the worst impacts of climate change on biodiversity.",
    questions: [
      {
        id: 1,
        question: "According to the passage, what is one of the most visible impacts of climate change on species?",
        options: [
          "Increased reproduction rates",
          "Shift in species ranges toward poles or higher elevations",
          "Stabilization of food webs",
          "Enhanced ecosystem resilience"
        ],
        correctAnswer: 1,
        explanation: "The passage states that 'One of the most visible impacts of climate change is the shift in species ranges,' with species moving toward poles or higher elevations."
      },
      {
        id: 2,
        question: "What does the word 'phenological' refer to in the context of the passage?",
        options: [
          "The geographical distribution of species",
          "The timing of biological events",
          "The genetic diversity within populations",
          "The physical characteristics of habitats"
        ],
        correctAnswer: 1,
        explanation: "The passage defines phenological changes as 'the timing of biological events such as flowering, migration, and reproduction.'"
      },
      {
        id: 3,
        question: "Why are marine ecosystems described as particularly vulnerable to climate change?",
        options: [
          "They contain the most species diversity",
          "They are unaffected by temperature changes",
          "They face threats from ocean acidification and warming waters",
          "They have already adapted to changing conditions"
        ],
        correctAnswer: 2,
        explanation: "The passage states that marine ecosystems are vulnerable due to 'ocean acidification and warming waters threatening coral reefs.'"
      },
      {
        id: 4,
        question: "What potential consequence does the passage identify if birds arrive at breeding grounds after peak insect abundance?",
        options: [
          "Increased competition for food",
          "Reduced reproductive success",
          "Enhanced species diversity",
          "Improved ecosystem stability"
        ],
        correctAnswer: 1,
        explanation: "The passage states that such timing mismatches 'can significantly reduce reproductive success' of birds."
      }
    ]
  });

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
    currentPassage.questions.forEach(question => {
      if (selectedAnswers[question.id] === question.correctAnswer) {
        correctCount++;
      }
    });
    
    const score = Math.round((correctCount / currentPassage.questions.length) * 30);
    
    // Save session
    storage.addReadingSession({
      passageTitle: currentPassage.title,
      score,
      totalQuestions: currentPassage.questions.length,
      correctAnswers: correctCount,
      answers: selectedAnswers
    });
    
    onRefresh();
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < currentPassage.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const currentQuestion = currentPassage?.questions[currentQuestionIndex];
  const isAnswered = selectedAnswers[currentQuestion?.id] !== undefined;
  const isCorrect = currentQuestion && selectedAnswers[currentQuestion.id] === currentQuestion.correctAnswer;

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-slate-100 mb-2">Reading Practice</h2>
        <p className="text-slate-400">Academic reading passages with multiple-choice questions</p>
      </div>

      {/* Generate Button */}
      {!currentPassage && (
        <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 mb-6">
          <button
            onClick={generatePassage}
            disabled={isGenerating}
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-semibold rounded-lg transition-all flex items-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating Passage...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate Reading Passage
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

      {currentPassage && (
        <div className="flex-1 flex gap-6 min-h-0">
          {/* Left Side - Passage */}
          <div className="flex-1 bg-slate-900 rounded-lg p-6 border border-slate-800 overflow-auto">
            <div className="flex items-center gap-3 mb-4">
              <BookOpen className="w-6 h-6 text-emerald-500" />
              <h3 className="text-xl font-semibold text-slate-100">{currentPassage.title}</h3>
            </div>
            <div className="prose prose-invert max-w-none">
              <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                {currentPassage.passage}
              </p>
            </div>
          </div>

          {/* Right Side - Questions */}
          <div className="w-96 flex flex-col bg-slate-900 rounded-lg border border-slate-800">
            <div className="p-4 border-b border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-slate-100">Question {currentQuestionIndex + 1} of {currentPassage.questions.length}</h3>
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
                    disabled={currentQuestionIndex === currentPassage.questions.length - 1}
                    className="p-2 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-slate-400"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              {/* Question Navigation Dots */}
              <div className="flex gap-1 flex-wrap">
                {currentPassage.questions.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentQuestionIndex(idx)}
                    className={`w-6 h-6 rounded text-xs font-medium transition-all ${
                      idx === currentQuestionIndex
                        ? 'bg-emerald-500 text-slate-950'
                        : selectedAnswers[currentPassage.questions[idx].id] !== undefined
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
                  disabled={Object.keys(selectedAnswers).length < currentPassage.questions.length}
                  className="w-full px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-semibold rounded-lg transition-all"
                >
                  Submit Section
                </button>
              ) : (
                <button
                  onClick={generatePassage}
                  className="w-full px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  Generate New Passage
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
