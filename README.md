# TOEFL Flow MVP

<div align="center">

AI-assisted rapid MVP built in Windsurf to solve a personal TOEFL preparation problem.

The goal of this project was to validate a product idea and build a usable local-first tool as quickly as possible, rather than demonstrate frontend engineering expertise.

[React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=white)
[Vite](https://img.shields.io/badge/Vite-5.3.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)
[Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4.6-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
[Ollama](https://img.shields.io/badge/Ollama-Local-000000?style=for-the-badge&logo=ollama&logoColor=white)

</div>

## ✨ Features

- **🎯 Dashboard & Vocabulary Builder**
  - AI-powered word analysis with definitions, C1/C2 synonyms, collocations, and academic examples
  - Track vocabulary progress with "In Progress" and "Mastered" status
  - Automatic vocabulary upgrade system - words become "Mastered" after 3 correct uses
  - Real-time search and filtering of vocabulary list

- **📝 TOEFL Practice Simulator**
  - Writing practice with 20-minute countdown timer
  - Speaking practice with 45-second countdown timer
  - 15+ built-in TOEFL-style prompts for both writing and speaking
  - Active vocabulary target system - suggests words to use during practice
  - Real-time vocabulary usage tracking

- **📖 Reading Practice**
  - AI-generated academic reading passages (300-400 words)
  - Multiple-choice questions testing comprehension, inference, vocabulary
  - Instant feedback with detailed explanations
  - Target vocabulary integration in generated passages

- **🎧 Listening Practice**
  - AI-generated academic lecture transcripts
  - Built-in text-to-speech audio playback with play/pause controls
  - Multiple-choice questions after audio completion
  - Transcript display after listening
  - Fallback sample data for testing without AI

- **🤖 Local AI Evaluation**
  - Automated feedback based on official ETS rubrics
  - Detailed scoring (0-30 scale)
  - Grammar fixes with explanations
  - Vocabulary enhancements with C1/C2 alternatives
  - Target vocabulary usage verification
  - General feedback on strengths and areas for improvement

- **⚙️ Settings & Configuration**
  - Configure Ollama model name
  - Test connection to local Ollama instance
  - View available models
  - Connection status indicators

- **🔒 Zero-Backend Architecture**
  - All data stored locally in browser localStorage
  - No external API calls except to local Ollama
  - Complete privacy - your data never leaves your device

- **🎨 Minimalist Cyber-Dark Theme**
  - Beautiful UI with slate-950 background
  - Emerald-500 accents for success states
  - Amber-500 timers for countdowns
  - Responsive sidebar navigation
  - Progress tracking in sidebar

## 📋 Prerequisites

- **Node.js** (v16 or higher) and npm installed
- **Ollama** running locally on `http://localhost:11434`
- An Ollama model downloaded (recommended: `llama3.1:8b`, `llama3`, or `mistral`)

## 🚀 Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd C1Project
```

2. **Install dependencies**
```bash
npm install
```

3. **Start Ollama** (if not already running)
```bash
ollama serve
```

4. **Download a model** (if needed)
```bash
ollama pull llama3.1:8b
```

5. **Start the development server**
```bash
npm run dev
```

6. **Open your browser** to the URL shown (typically `http://localhost:5173`)

## 🏗️ Project Structure

```
C1Project/
├── src/
│   ├── components/
│   │   ├── Dashboard.jsx          # Vocabulary management and AI analysis
│   │   ├── PracticeSimulator.jsx  # Writing/Speaking practice with evaluation
│   │   ├── ReadingPractice.jsx    # Reading passages with questions
│   │   ├── ListeningPractice.jsx  # Audio lectures with questions
│   │   └── Settings.jsx           # Ollama configuration
│   ├── utils/
│   │   ├── ollama.js              # Ollama API integration and system prompts
│   │   └── storage.js             # localStorage management
│   ├── App.jsx                    # Main app with sidebar navigation
│   ├── main.jsx                   # React entry point
│   └── index.css                  # Global styles
├── public/                        # Static assets
├── index.html                     # HTML template
├── vite.config.js                 # Vite configuration with CORS proxy
├── tailwind.config.js             # Tailwind CSS configuration
└── package.json                   # Dependencies and scripts
```

## ⚙️ Configuration

### Ollama Setup

The app includes a Settings page where you can:

- **Configure your Ollama model name** - Enter the exact model name as it appears in Ollama
- **Test the connection** - Verify your local Ollama instance is accessible
- **View available models** - See all models installed on your system

### Recommended Models

- `llama3.1:8b` - Best balance of speed and quality
- `llama3` - Good alternative if 8b is too large
- `mistral` - Faster but slightly less accurate
- `codellama` - Good for technical vocabulary

### CORS Proxy

The app uses Vite's built-in proxy to handle CORS issues:

```javascript
// vite.config.js
proxy: {
  '/api/ollama': {
    target: 'http://localhost:11434',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/ollama/, '')
  }
}
```

## 🏛️ Architecture

### Data Storage (localStorage)

The app uses browser localStorage to persist all data:

- **`userSettings`**: Model configuration and preferences
- **`vocabList`**: Vocabulary words with definitions, synonyms, collocations, examples, status, and usage count
- **`practiceHistory`**: Record of all practice sessions (Writing, Speaking, Reading, Listening) with scores and feedback
- **`cumulativeStats`**: Total words added and total sessions completed

### Ollama Integration

All AI interactions go through the local Ollama instance:

- **API Calls**: Proxied through Vite to avoid CORS issues
- **JSON Parsing**: Robust parser that handles markdown code blocks and conversational text
- **System Prompts**: Specialized prompts for each task (vocabulary, evaluation, reading, listening)
- **Fallback Data**: Sample data included for testing without AI

### System Prompts

The app uses specialized system prompts for different tasks:

- **LEXICON_SYSTEM_PROMPT**: For vocabulary analysis and word definitions
- **EVALUATION_SYSTEM_PROMPT**: For TOEFL response evaluation based on ETS rubrics
- **READING_SYSTEM_PROMPT**: For generating academic reading passages with questions
- **LISTENING_SYSTEM_PROMPT**: For generating lecture transcripts with questions

### Component Architecture

1. **App.jsx**: Main container with sidebar navigation and state management
2. **Dashboard.jsx**: Vocabulary CRUD operations with AI-powered analysis
3. **PracticeSimulator.jsx**: TOEFL Writing/Speaking practice with timer and evaluation
4. **ReadingPractice.jsx**: Reading comprehension with AI-generated passages
5. **ListeningPractice.jsx**: Audio lectures with text-to-speech and questions
6. **Settings.jsx**: Ollama configuration and connection testing

## 🛠️ Tech Stack

- **React 18.3.1** - UI framework with hooks
- **Vite 5.3.4** - Build tool and dev server
- **Tailwind CSS 3.4.6** - Utility-first CSS framework
- **Lucide React 0.263.1** - Beautiful icon library
- **Ollama API** - Local AI inference
- **Web Speech API** - Text-to-speech for listening practice

## 📝 Available Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
```

## 🔒 Privacy

**All data is stored locally in your browser.** No information is sent to external servers. The only network requests are to your local Ollama instance running on `localhost:11434`.

- ✅ No cloud services
- ✅ No analytics tracking
- ✅ No data collection
- ✅ Complete offline capability (after initial setup)

## 🐛 Troubleshooting

### Ollama Connection Issues

If you see connection errors:

1. **Verify Ollama is running**:
```bash
ollama serve
```

2. **Check Ollama is accessible**:
```bash
curl http://localhost:11434/api/tags
```

3. **Verify model is installed**:
```bash
ollama list
```

4. **Test connection in the app** - Use the Settings page to test the connection

### AI Parsing Errors

If the AI fails to parse responses:

- The app includes fallback sample data for testing
- Try a different model (llama3.1:8b works best)
- Check the console for detailed error logs

### Text-to-Speech Issues

If audio doesn't play in Listening Practice:

- Ensure your browser supports the Web Speech API
- Check browser permissions for audio
- Try a different browser (Chrome/Edge work best)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Built with [React](https://react.dev/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)
- Icons by [Lucide](https://lucide.dev/)
- Powered by [Ollama](https://ollama.ai/)
- Inspired by TOEFL preparation needs

---

<div align="center">

**Built with ❤️ for TOEFL learners**

</div>
