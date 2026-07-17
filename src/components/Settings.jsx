import { useState } from 'react';
import { Settings as SettingsIcon, Server, CheckCircle, XCircle, Loader2, Save } from 'lucide-react';
import { storage } from '../utils/storage';
import { ollamaAPI } from '../utils/ollama';

export default function Settings({ userSettings, onRefresh }) {
  const [modelName, setModelName] = useState(userSettings.modelName || 'llama3.1:8b');
  const [isTesting, setIsTesting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(null); // 'connected', 'error', null
  const [availableModels, setAvailableModels] = useState([]);
  const [error, setError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const testConnection = async () => {
    setIsTesting(true);
    setConnectionStatus(null);
    setError('');
    setAvailableModels([]);

    try {
      const models = await ollamaAPI.getModels();
      setAvailableModels(models);
      setConnectionStatus('connected');
    } catch (err) {
      setConnectionStatus('error');
      setError(err.message || 'Failed to connect to Ollama. Make sure Ollama is running on localhost:11434');
      console.error('Connection test error:', err);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    storage.setUserSettings({ modelName });
    setSaveSuccess(true);
    onRefresh();
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-100 mb-2">Settings</h2>
        <p className="text-slate-400">Configure your Ollama connection and model preferences</p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Ollama Connection */}
        <div className="bg-slate-900 rounded-lg p-6 border border-slate-800">
          <div className="flex items-center gap-3 mb-6">
            <Server className="w-6 h-6 text-emerald-500" />
            <h3 className="text-xl font-semibold text-slate-100">Ollama Connection</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Model Name
              </label>
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="e.g., llama3.1:8b, llama3, mistral"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
              <p className="text-xs text-slate-400 mt-2">
                Enter the exact model name as it appears in Ollama. Common models: llama3.1:8b, llama3, mistral, codellama
              </p>
            </div>

            <button
              onClick={testConnection}
              disabled={isTesting}
              className="px-6 py-3 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-700 disabled:text-slate-400 text-slate-200 font-semibold rounded-lg transition-all flex items-center gap-2 border border-slate-700"
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Testing Connection...
                </>
              ) : (
                <>
                  <Server className="w-5 h-5" />
                  Test Connection
                </>
              )}
            </button>

            {connectionStatus === 'connected' && (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                <div className="flex items-center gap-2 text-emerald-400 mb-2">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">Connection Successful!</span>
                </div>
                {availableModels.length > 0 && (
                  <div>
                    <p className="text-sm text-slate-300 mb-2">Available Models:</p>
                    <div className="flex flex-wrap gap-2">
                      {availableModels.map((model) => (
                        <span
                          key={model.name}
                          className={`px-3 py-1 rounded text-sm ${
                            model.name === modelName
                              ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/50'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {model.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {connectionStatus === 'error' && (
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                <div className="flex items-center gap-2 text-red-400">
                  <XCircle className="w-5 h-5" />
                  <span className="font-medium">Connection Failed</span>
                </div>
                <p className="text-sm text-slate-300 mt-2">{error}</p>
                <p className="text-xs text-slate-400 mt-2">
                  Make sure Ollama is running: <code className="bg-slate-800 px-1 rounded">ollama serve</code>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Save Settings */}
        <div className="bg-slate-900 rounded-lg p-6 border border-slate-800">
          <div className="flex items-center gap-3 mb-6">
            <SettingsIcon className="w-6 h-6 text-emerald-500" />
            <h3 className="text-xl font-semibold text-slate-100">Save Configuration</h3>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleSave}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold rounded-lg transition-all flex items-center gap-2"
            >
              <Save className="w-5 h-5" />
              Save Settings
            </button>
            {saveSuccess && (
              <span className="text-emerald-400 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                Settings saved successfully!
              </span>
            )}
          </div>
        </div>

        {/* Information */}
        <div className="bg-slate-900 rounded-lg p-6 border border-slate-800">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">About TOEFL Flow</h3>
          <div className="space-y-2 text-sm text-slate-400">
            <p><strong className="text-slate-300">Version:</strong> 1.0.0</p>
            <p><strong className="text-slate-300">Architecture:</strong> Zero-backend, local-only</p>
            <p><strong className="text-slate-300">Data Storage:</strong> Browser localStorage</p>
            <p><strong className="text-slate-300">AI Provider:</strong> Local Ollama instance</p>
            <p className="mt-4 pt-4 border-t border-slate-800">
              All your data stays on your device. No information is sent to external servers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
