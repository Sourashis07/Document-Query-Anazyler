import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// Simple Auth Component
const Auth = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Simple mock auth - just store email in localStorage
    localStorage.setItem('user', JSON.stringify({ email, uid: 'demo-user' }));
    onLogin({ email, uid: 'demo-user' });
  };

  return (
    <div className="auth-container">
      <div className="auth-modal">
        <h2>🧠 Smart Doc Intel</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">
            {isLogin ? 'Sign In' : 'Sign Up'}
          </button>
        </form>
        <p onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? 'Need an account? Sign Up' : 'Have an account? Sign In'}
        </p>
      </div>
    </div>
  );
};

function App() {
  const [user, setUser] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [references, setReferences] = useState([]);
  const [docUrl, setDocUrl] = useState(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    // Check for stored user
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleUpload = async () => {
    if (!file || !user) return;
    setLoading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("userId", user.uid);

    try {
      const res = await axios.post(`${API_URL}/upload`, formData);
      console.log("Uploaded:", res.data);
      
      if (file.type === 'application/pdf') {
        setDocUrl(URL.createObjectURL(file));
      }
    } catch (err) {
      console.error(err);
      alert("Upload failed. Please try again.");
    }
    setLoading(false);
  };

  const handleQuery = async () => {
    if (!query || !user) return;
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/query`, {
        query,
        top_k: 3,
        userId: user.uid
      });
      setAnswer(res.data.answer);
      setReferences(res.data.references || []);
    } catch (err) {
      console.error(err);
      alert("Query failed. Please upload a document first.");
    }
    setLoading(false);
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copied!');
  };

  const handleSignOut = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  if (!user) {
    return <Auth onLogin={setUser} />;
  }

  return (
    <div className={`app-container ${dark ? "dark" : ""}`}>
      <div className="bg-animation"></div>
      
      <header className="top-bar">
        <div className="brand">
          <div className="logo">🧠</div>
          <h1>Smart Doc Intel</h1>
        </div>
        
        <div className="controls">
          <div className="upload-section">
            <label className="file-upload-label">
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setFile(e.target.files[0])}
                className="file-input-hidden"
              />
              <div className="file-upload-btn">
                📁 {file ? file.name.substring(0, 20) + '...' : 'Choose PDF'}
              </div>
            </label>
            <button onClick={handleUpload} disabled={loading || !file} className="upload-btn">
              {loading ? 'Processing...' : '⬆️ Upload'}
            </button>
          </div>

          <div className="auth-user">
            <span>👤 {user.email}</span>
            <button onClick={handleSignOut} className="sign-out-btn">Sign Out</button>
          </div>
          
          <button className="mode-toggle" onClick={() => setDark(!dark)}>
            <span className="mode-icon">{dark ? "☀️" : "🌙"}</span>
          </button>
        </div>
      </header>

      <main className="main-layout">
        <section className="pdf-preview">
          {docUrl ? (
            <div className="pdf-container">
              <div className="pdf-header">
                <h3>📄 Document Preview</h3>
                <span className="file-name">{file?.name}</span>
              </div>
              <iframe src={docUrl} title="PDF Preview" className="pdf-iframe"></iframe>
            </div>
          ) : (
            <div className="placeholder">
              <div className="placeholder-icon">📄</div>
              <h3>Upload Your Document</h3>
              <p>Select a PDF file to preview and start asking questions</p>
            </div>
          )}
        </section>

        <section className="answers">
          <div className="search-section">
            <div className="search-container-main">
              <input
                type="text"
                placeholder="Ask anything about your document..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleQuery()}
                className="query-input-main"
              />
              <button onClick={handleQuery} disabled={loading || !query.trim()} className="search-btn-main">
                🔍
              </button>
            </div>
          </div>

          <div className="answer-section">
            <h2>🤖 AI Response</h2>
            <div className="answer-box">
              {answer ? (
                <div className="answer-content">
                  <div className="answer-text">{answer}</div>
                  <div className="answer-actions">
                    <button className="action-btn-small" onClick={() => handleCopy(answer)}>
                      📋 Copy
                    </button>
                    <button className="action-btn-small" onClick={handleQuery}>
                      🔄 Regenerate
                    </button>
                  </div>
                </div>
              ) : (
                <div className="no-answer">
                  <p>Ask a question to get intelligent insights</p>
                </div>
              )}
            </div>
          </div>

          {references.length > 0 && (
            <div className="references-section">
              <h2>📚 Sources ({references.length})</h2>
              <div className="references-list">
                {references.map((r, i) => (
                  <div key={i} className="reference-item">
                    <div className="reference-header">
                      <strong>{r.filename}</strong>
                      <span className="chunk-id">Section {r.chunk_id}</span>
                    </div>
                    <div className="reference-text">{r.text}</div>
                    <div className="reference-actions">
                      <button className="action-btn-small" onClick={() => handleCopy(r.text)}>
                        📋 Copy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;