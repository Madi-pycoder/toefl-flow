const OLLAMA_BASE_URL = '/api/ollama';

export const ollamaAPI = {
  async generateResponse(prompt, systemPrompt, modelName = 'llama3.1:8b') {
    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: modelName,
          prompt: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt,
          stream: false,
          options: {
            temperature: 0.7,
            top_p: 0.9,
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status}`);
      }

      const data = await response.json();
      return data.response;
    } catch (error) {
      console.error('Error calling Ollama API:', error);
      throw error;
    }
  },

  async chatResponse(messages, modelName = 'llama3.1:8b') {
    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: modelName,
          messages: messages,
          stream: false,
          options: {
            temperature: 0.7,
            top_p: 0.9,
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status}`);
      }

      const data = await response.json();
      return data.message.content;
    } catch (error) {
      console.error('Error calling Ollama chat API:', error);
      throw error;
    }
  },

  async getModels() {
    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status}`);
      }
      const data = await response.json();
      return data.models || [];
    } catch (error) {
      console.error('Error fetching Ollama models:', error);
      throw error;
    }
  },

  parseJSONFromResponse(response) {
    // Try to extract JSON from the response, handling cases where the model adds conversational text
    
    // First, try to find JSON in markdown code blocks
    const codeBlockRegex = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/;
    const codeBlockMatch = response.match(codeBlockRegex);
    
    if (codeBlockMatch) {
      try {
        return JSON.parse(codeBlockMatch[1]);
      } catch (error) {
        console.error('Error parsing JSON from code block:', error);
      }
    }
    
    // Try to find the outermost JSON object by counting braces
    let braceCount = 0;
    let startIndex = -1;
    let endIndex = -1;
    
    for (let i = 0; i < response.length; i++) {
      if (response[i] === '{') {
        if (braceCount === 0) {
          startIndex = i;
        }
        braceCount++;
      } else if (response[i] === '}') {
        braceCount--;
        if (braceCount === 0 && startIndex !== -1) {
          endIndex = i;
          break;
        }
      }
    }
    
    if (startIndex !== -1 && endIndex !== -1) {
      const jsonStr = response.substring(startIndex, endIndex + 1);
      try {
        return JSON.parse(jsonStr);
      } catch (error) {
        console.error('Error parsing JSON from brace-delimited section:', error);
        console.log('Attempted to parse:', jsonStr.substring(0, 200) + '...');
      }
    }
    
    // If no JSON block found, try parsing the entire response
    try {
      return JSON.parse(response);
    } catch (error) {
      console.error('Error parsing JSON from response:', error);
      console.log('Full response:', response);
      return null;
    }
  }
};

export const LEXICON_SYSTEM_PROMPT = `You are a specialized English vocabulary assistant for advanced learners (C1/C2 level). Your task is to analyze words and provide structured information.

When given a word, you MUST respond with a clean, strictly formatted JSON object (no markdown, no additional text). The JSON must have this exact structure:
{
  "definition": "Clear, academic definition suitable for TOEFL preparation",
  "synonyms": ["C1/C2 level alternative 1", "C1/C2 level alternative 2", "C1/C2 level alternative 3"],
  "collocations": ["common collocation 1", "common collocation 2", "common collocation 3"],
  "examples": ["Academic sentence example 1", "Academic sentence example 2", "Academic sentence example 3"]
}

Focus on sophisticated, academic vocabulary that would impress in TOEFL writing and speaking sections.`;

export const EVALUATION_SYSTEM_PROMPT = `You are an expert TOEFL evaluator trained on official ETS rubrics. Your task is to evaluate student responses and provide detailed feedback.

When given a prompt and student response, you MUST respond with a clean, strictly formatted JSON object (no markdown, no additional text). The JSON must have this exact structure:
{
  "score": "0-30",
  "grammarFixes": [
    {
      "original": "incorrect grammar",
      "corrected": "corrected version",
      "explanation": "brief explanation of the rule"
    }
  ],
  "vocabularyEnhancements": [
    {
      "weakWord": "basic word",
      "betterAlternative": "C1/C2 alternative",
      "reason": "why this is better"
    }
  ],
  "targetVocabCheck": {
    "usedCorrectly": ["word1", "word2"],
    "usedIncorrectly": [
      {
        "word": "word2",
        "fix": "how to use it correctly"
      }
    ]
  },
  "generalFeedback": "Overall assessment with specific strengths and areas for improvement"
}

Evaluate based on:
- Development and organization (Writing) or topic development (Speaking)
- Language use (grammar, vocabulary, sentence variety)
- Mechanical accuracy (Writing only)
- Coherence and cohesion
Be constructive and specific in your feedback.`;

export const READING_SYSTEM_PROMPT = (targetWords = []) => {
  const targetWordsText = targetWords.length > 0 
    ? `Try to naturally incorporate these target vocabulary words into the passage: ${targetWords.join(', ')}.` 
    : '';
  
  return `You are a TOEFL reading passage generator. Create academic-level reading passages with multiple-choice questions.

${targetWordsText}

When asked to generate a reading passage, you MUST respond with a clean, strictly formatted JSON object (no markdown, no additional text). The JSON must have this exact structure:
{
  "title": "Academic passage title",
  "passage": "300-400 word academic text on a scholarly topic",
  "questions": [
    {
      "id": 1,
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Brief explanation of why this is correct"
    }
  ]
}

The passage should be:
- 300-400 words in length
- Academic in tone and complexity (C1/C2 level)
- On a scholarly topic (science, history, social science, etc.)
- Well-structured with clear paragraphs
- Include sophisticated vocabulary and complex sentence structures

Generate 4-5 multiple-choice questions that test:
- Main idea and details
- Inference and implication
- Vocabulary in context
- Purpose and tone
- Sentence simplification

Ensure questions are challenging but fair, similar to actual TOEFL reading questions.`;
};

export const LISTENING_SYSTEM_PROMPT = (targetWords = []) => {
  const targetWordsText = targetWords.length > 0 
    ? `Try to naturally incorporate these target vocabulary words into the lecture: ${targetWords.join(', ')}.` 
    : '';
  
  return `You are a TOEFL listening lecture generator. Create academic lecture transcripts with multiple-choice questions.

${targetWordsText}

When asked to generate a listening lecture, you MUST respond with a clean, strictly formatted JSON object (no markdown, no additional text). The JSON must have this exact structure:
{
  "title": "Lecture title",
  "transcript": "300-400 word lecture transcript on an academic topic",
  "questions": [
    {
      "id": 1,
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Brief explanation of why this is correct"
    }
  ]
}

The lecture should be:
- 300-400 words in length
- Academic in tone (like a university lecture)
- On a scholarly topic (science, history, arts, etc.)
- Natural speech patterns with appropriate transitions
- Include sophisticated vocabulary appropriate for C1/C2 learners

Generate 4-5 multiple-choice questions that test:
- Main idea and details
- Speaker's purpose and attitude
- Inference and implication
- Organization and connections
- Details and examples

The transcript should sound natural when read aloud, with appropriate pauses and transitions typical of academic lectures.`;
};
