import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../firebase';

const Auth = ({ user }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      alert(error.message);
    }
    setLoading(false);
  };

  const handleSignOut = () => signOut(auth);

  if (user) {
    return (
      <div className="auth-user">
        <span className="user-email">👤 {user.email.split('@')[0]}</span>
        <button onClick={handleSignOut} className="sign-out-btn">Sign Out</button>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-modal">
        <div className="auth-header">
          <div className="auth-logo">🧠</div>
          <h2>Smart Doc Intel</h2>
          <p>AI-powered document intelligence</p>
        </div>
        <form onSubmit={handleAuth} className="auth-form">
          <div className="input-group">
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="auth-input"
            />
          </div>
          <div className="input-group">
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="auth-input"
            />
          </div>
          <button type="submit" disabled={loading} className="auth-button">
            {loading ? (
              <><div className="spinner-small"></div> Processing...</>
            ) : (
              isLogin ? '🔑 Sign In' : '✨ Create Account'
            )}
          </button>
        </form>
        <div className="auth-switch">
          <p onClick={() => setIsLogin(!isLogin)} className="switch-text">
            {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;