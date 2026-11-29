import { useState } from 'react';
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const isLogin = mode === 'login';

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      if (isLogin) {
        const { error } = await signIn(email.trim(), password);
        if (error) throw error;
      } else {
        const { data, error } = await signUp(email.trim(), password, fullName);
        if (error) throw error;
        if (!data?.session) {
          setInfoMsg('Conta criada! Verifique seu e-mail para confirmar o cadastro e entrar.');
          setMode('login');
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Não foi possível autenticar. Verifique suas credenciais.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-main)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        backgroundColor: 'var(--bg-surface)',
        borderRadius: '24px',
        padding: '32px 24px',
        border: '1px solid var(--border-light)',
        boxShadow: '0 12px 40px rgba(39, 10, 51, 0.06)',
        animation: 'fadeIn 0.3s ease',
      }}>
        {/* Marca */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <img
            src="/logo-applime.png"
            alt="Applime"
            style={{ width: 64, height: 64, borderRadius: 18, marginBottom: 10, boxShadow: '0 8px 24px rgba(39,10,51,0.14)' }}
          />
          <h1 style={{
            color: 'var(--applime-dark-purple)',
            fontSize: '2rem',
            fontWeight: 900,
            letterSpacing: '-1px',
            marginBottom: '6px',
          }}>
            applime<span style={{ color: 'var(--applime-sage)', fontWeight: 400 }}>store</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.4 }}>
            {isLogin
              ? 'Entre uma vez e acesse IntelMe, Greena e Treinuu.'
              : 'Crie sua conta única para todos os aplicativos.'}
          </p>
        </div>

        {/* Seletor Entrar / Criar conta */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '6px',
          backgroundColor: 'var(--bg-main)',
          padding: '4px',
          borderRadius: '14px',
          marginBottom: '22px',
        }}>
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMsg(''); setInfoMsg(''); }}
            style={{
              padding: '9px 12px',
              borderRadius: '10px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.82rem',
              fontWeight: 700,
              backgroundColor: isLogin ? 'var(--bg-surface)' : 'transparent',
              color: isLogin ? 'var(--applime-dark-purple)' : 'var(--text-muted)',
              boxShadow: isLogin ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setErrorMsg(''); setInfoMsg(''); }}
            style={{
              padding: '9px 12px',
              borderRadius: '10px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.82rem',
              fontWeight: 700,
              backgroundColor: !isLogin ? 'var(--bg-surface)' : 'transparent',
              color: !isLogin ? 'var(--applime-dark-purple)' : 'var(--text-muted)',
              boxShadow: !isLogin ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            Criar conta
          </button>
        </div>

        {/* Alertas */}
        {errorMsg && (
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            padding: '12px',
            borderRadius: '12px',
            backgroundColor: 'rgba(226, 75, 74, 0.08)',
            border: '1px solid rgba(226, 75, 74, 0.2)',
            color: '#C53030',
            fontSize: '0.8rem',
            fontWeight: 600,
            marginBottom: '16px',
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            padding: '12px',
            borderRadius: '12px',
            backgroundColor: 'rgba(61, 123, 128, 0.1)',
            border: '1px solid rgba(61, 123, 128, 0.25)',
            color: 'var(--applime-ocean)',
            fontSize: '0.8rem',
            fontWeight: 600,
            marginBottom: '16px',
          }}>
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!isLogin && (
            <div>
              <label style={labelStyle}>Nome</label>
              <div style={inputWrapperStyle}>
                <User size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Como quer ser chamado"
                  required={!isLogin}
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          <div>
            <label style={labelStyle}>E-mail</label>
            <div style={inputWrapperStyle}>
              <Mail size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                required
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Senha</label>
            <div style={inputWrapperStyle}>
              <Lock size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                minLength={6}
                required
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '2px',
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              marginTop: '6px',
              width: '100%',
              padding: '13px 16px',
              borderRadius: '14px',
              border: 'none',
              backgroundColor: 'var(--applime-ocean)',
              color: '#FFFFFF',
              fontSize: '0.9rem',
              fontWeight: 800,
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.7 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'opacity 0.2s',
            }}
          >
            <span>{submitting ? 'Aguarde...' : isLogin ? 'Entrar no Applime' : 'Criar conta'}</span>
            {!submitting && <ArrowRight size={16} />}
          </button>
        </form>
      </div>
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontSize: '0.72rem',
  fontWeight: 700,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.4px',
  marginBottom: '6px',
};

const inputWrapperStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  backgroundColor: 'var(--bg-main)',
  border: '1px solid var(--border-light)',
  borderRadius: '12px',
  padding: '0 12px',
};

const inputStyle = {
  flex: 1,
  border: 'none',
  outline: 'none',
  background: 'transparent',
  padding: '12px 0',
  fontSize: '0.88rem',
  color: 'var(--applime-dark-purple)',
  width: '100%',
};
