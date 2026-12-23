import { useState } from 'react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    console.log('Login details:', { email, password });
    alert(`Welcome! Email: ${email}`);
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--bg)' }}>
      <form onSubmit={handleLogin} style={{ background: 'var(--surface)', padding: '30px', borderRadius: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', width: '320px' }}>
        <h2 style={{ textAlign: 'center', color: 'var(--accent)', marginBottom: '20px' }}>AgriLingo AI Login</h2>
        
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>Email</label>
          <input 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required 
            placeholder="Enter your email"
            style={{ width: '100%', padding: '8px', borderRadius: '5px', border: '1px solid var(--border)', boxSizing: 'border-box', color: 'var(--text-h)', backgroundColor: 'var(--surface)' }}
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>Password</label>
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required 
            placeholder="Enter your password"
            style={{ width: '100%', padding: '8px', borderRadius: '5px', border: '1px solid var(--border)', boxSizing: 'border-box', color: 'var(--text-h)', backgroundColor: 'var(--surface)' }}
          />
        </div>

        <button type="submit" style={{ width: '100%', padding: '10px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
          Login
        </button>
      </form>
    </div>
  );
}