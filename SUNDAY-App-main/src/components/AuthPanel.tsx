import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, User as UserIcon, Lock, ArrowRight, ArrowLeft, CheckCircle, 
  AlertCircle, Eye, EyeOff, Sparkles, Loader2 
} from 'lucide-react';
import { 
  getUserByVkId, getUserByUsername, saveUser, createSession, 
  hashPassword, initDatabase, validateVkId, validateVkIdLogin 
} from '@/hooks/useStorage';
import type { User } from '@/types';

interface AuthPanelProps {
  onLogin: () => void;
}

type AuthStep = 'vk-check' | 'register' | 'login' | 'success';

export default function AuthPanel({ onLogin }: AuthPanelProps) {
  const [step, setStep] = useState<AuthStep>('vk-check');
  const [vkId, setVkId] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [welcomeName, setWelcomeName] = useState('');
  const [typedText, setTypedText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    initDatabase();
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (welcomeName && step === 'success') {
      const fullText = `Добро пожаловать, ${welcomeName}!`;
      let index = 0;
      setTypedText('');
      
      const timer = setInterval(() => {
        if (index < fullText.length) {
          setTypedText(fullText.slice(0, index + 1));
          index++;
        } else {
          clearInterval(timer);
        }
      }, 50);

      return () => clearInterval(timer);
    }
  }, [welcomeName, step]);

  const checkVkId = async () => {
    setError('');
    
    if (!vkId.trim()) {
      setError('Введите VK ID');
      return;
    }

    const numId = parseInt(vkId);
    if (isNaN(numId) || numId <= 0) {
      setError('VK ID должен быть положительным числом');
      return;
    }

    setLoading(true);
    
    // Проверяем существование VK ID
    const isValid = await validateVkId(numId);
    if (!isValid) {
      setError('Такой VK ID не существует');
      setLoading(false);
      return;
    }
    
    const existingUser = getUserByVkId(numId);
    
    if (existingUser) {
      setError('');
      setStep('login');
    } else {
      setError('');
      setStep('register');
    }
    
    setLoading(false);
  };

  const handleRegister = async () => {
    setError('');

    if (!username.trim()) {
      setError('Придумайте имя пользователя');
      return;
    }

    if (username.length < 3) {
      setError('Имя пользователя должно быть не менее 3 символов');
      return;
    }

    if (!password) {
      setError('Придумайте пароль');
      return;
    }

    if (password.length < 6) {
      setError('Пароль должен быть не менее 6 символов');
      return;
    }

    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    const existingUser = getUserByUsername(username);
    if (existingUser) {
      setError('Это имя пользователя уже занято');
      return;
    }

    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 800));

    const newUser: User = {
      id: Date.now(),
      vk_id: parseInt(vkId),
      username: username.toLowerCase(),
      password_hash: hashPassword(password),
      lvl: 0,
      rank: 'Пользователь',
      position: 'Новичок',
      warns: 0,
      vigs: 0,
      balls: 0,
      joined_at: new Date().toISOString(),
      display_name: username,
      avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      banner_url: '',
      description: '',
      last_login: new Date().toISOString(),
      login_attempts: 0,
      locked_until: null,
      is_online: false,
      is_banned: false,
      is_ghost_mode: false,
      is_pm_closed: false
    };

    saveUser(newUser);
    createSession(newUser);
    
    setWelcomeName(username);
    setStep('success');
    
    setTimeout(() => {
      onLogin();
    }, 2500);

    setLoading(false);
  };

  const handleLogin = async () => {
    setError('');

    if (!loginUsername.trim()) {
      setError('Введите имя пользователя');
      return;
    }

    if (!loginPassword) {
      setError('Введите пароль');
      return;
    }

    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 600));

    // Проверяем привязку VK ID к логину
    const vkIdNum = parseInt(vkId);
    const isValidBinding = validateVkIdLogin(vkIdNum, loginUsername);
    
    if (!isValidBinding) {
      setError('Этот логин не привязан к указанному VK ID');
      setLoading(false);
      return;
    }

    const user = getUserByUsername(loginUsername);

    if (!user) {
      setError('Пользователь не найден');
      setLoading(false);
      return;
    }

    if (user.is_banned) {
      setError(`Аккаунт заблокирован. Причина: ${user.ban_reason || 'Нарушение правил'}`);
      setLoading(false);
      return;
    }

    if (user.password_hash !== hashPassword(loginPassword)) {
      setError('Неверный пароль');
      setLoading(false);
      return;
    }

    createSession(user);
    
    setWelcomeName(user.display_name);
    setStep('success');
    
    setTimeout(() => {
      onLogin();
    }, 2500);

    setLoading(false);
  };

  const goBack = () => {
    setError('');
    setStep('vk-check');
    setPassword('');
    setConfirmPassword('');
    setLoginPassword('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-amber-500/10 to-orange-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <motion.div 
        className="relative z-10 w-full max-w-md"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        {/* Logo */}
        <motion.div 
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-500 mb-4 shadow-2xl shadow-violet-500/25">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white via-violet-200 to-fuchsia-200 bg-clip-text text-transparent">
            Sunday App
          </h1>
          <p className="text-white/50 mt-2">Административная панель 2026</p>
        </motion.div>

        <Card className="backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl overflow-hidden">
          <CardContent className="p-6">
            <AnimatePresence mode="wait">
              {/* Step 1: VK ID Check */}
              {step === 'vk-check' && (
                <motion.div
                  key="vk-check"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-6">
                    <h2 className="text-xl font-semibold text-white mb-2">Добро пожаловать</h2>
                    <p className="text-white/60 text-sm">Введите ваш VK ID для продолжения</p>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <Input
                        ref={inputRef}
                        type="text"
                        placeholder="Ваш VK ID (например: 123456789)"
                        value={vkId}
                        onChange={(e) => setVkId(e.target.value.replace(/\D/g, ''))}
                        onKeyDown={(e) => e.key === 'Enter' && checkVkId()}
                        className="pl-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                      />
                    </div>
                  </motion.div>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                    >
                      <Alert variant="destructive" className="bg-red-500/10 border-red-500/30">
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    </motion.div>
                  )}

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <Button
                      onClick={checkVkId}
                      disabled={loading}
                      className="w-full h-12 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 text-white font-medium"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          Продолжить
                          <ArrowRight className="w-5 h-5 ml-2" />
                        </>
                      )}
                    </Button>
                  </motion.div>

                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-center text-white/40 text-xs">
                    Нажимая &quot;Продолжить&quot;, вы соглашаетесь с правилами использования
                  </motion.p>
                </motion.div>
              )}

              {/* Step 2: Register */}
              {step === 'register' && (
                <motion.div
                  key="register"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 mb-6">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={goBack}
                      className="text-white/60 hover:text-white hover:bg-white/10"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                      <h2 className="text-xl font-semibold text-white">Регистрация</h2>
                      <p className="text-white/60 text-sm">Создайте новый аккаунт</p>
                    </div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <Input
                        type="text"
                        placeholder="Придумайте имя пользователя"
                        value={username}
                        onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))}
                        className="pl-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                      />
                    </div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Придумайте пароль"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 pr-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <div className="relative">
                      <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Подтвердите пароль"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
                        className="pl-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                      />
                    </div>
                  </motion.div>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                    >
                      <Alert variant="destructive" className="bg-red-500/10 border-red-500/30">
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    </motion.div>
                  )}

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                    <Button
                      onClick={handleRegister}
                      disabled={loading}
                      className="w-full h-12 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 text-white font-medium"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          Создать аккаунт
                          <ArrowRight className="w-5 h-5 ml-2" />
                        </>
                      )}
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {/* Step 3: Login */}
              {step === 'login' && (
                <motion.div
                  key="login"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 mb-6">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={goBack}
                      className="text-white/60 hover:text-white hover:bg-white/10"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                      <h2 className="text-xl font-semibold text-white">Вход в систему</h2>
                      <p className="text-white/60 text-sm">Введите ваши данные</p>
                    </div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <Input
                        type="text"
                        placeholder="Имя пользователя"
                        value={loginUsername}
                        onChange={(e) => setLoginUsername(e.target.value)}
                        className="pl-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                      />
                    </div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <Input
                        type={showLoginPassword ? 'text' : 'password'}
                        placeholder="Пароль"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                        className="pl-10 pr-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60"
                      >
                        {showLoginPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </motion.div>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                    >
                      <Alert variant="destructive" className="bg-red-500/10 border-red-500/30">
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    </motion.div>
                  )}

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <Button
                      onClick={handleLogin}
                      disabled={loading}
                      className="w-full h-12 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 text-white font-medium"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          Войти
                          <ArrowRight className="w-5 h-5 ml-2" />
                        </>
                      )}
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {/* Step 4: Success */}
              {step === 'success' && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="text-center py-8"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                    className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 mb-6"
                  >
                    <CheckCircle className="w-10 h-10 text-white" />
                  </motion.div>
                  
                  <motion.h2
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-2xl font-bold text-white mb-2"
                  >
                    {typedText}
                    <span className="animate-pulse">|</span>
                  </motion.h2>
                  
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="text-white/60"
                  >
                    Перенаправляем в панель управления...
                  </motion.p>

                  {/* Confetti Effect */}
                  <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    {[...Array(20)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute w-2 h-2 rounded-full"
                        style={{
                          background: ['#f472b6', '#a78bfa', '#22d3ee', '#fbbf24'][i % 4],
                          left: `${50 + (Math.random() - 0.5) * 60}%`,
                          top: '50%'
                        }}
                        initial={{ opacity: 1, scale: 0 }}
                        animate={{
                          opacity: 0,
                          scale: [0, 1, 0.5],
                          x: (Math.random() - 0.5) * 300,
                          y: -100 - Math.random() * 200
                        }}
                        transition={{ duration: 1.5, delay: i * 0.05 }}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Footer */}
        <motion.p 
          className="text-center text-white/30 text-sm mt-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          Sunday App 2026 Edition
        </motion.p>
      </motion.div>
    </div>
  );
}
