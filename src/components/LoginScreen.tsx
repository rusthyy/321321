import React, { useState } from "react";
import { Key, User, Lock, Eye, EyeOff, AlertTriangle, KeyRound, Check } from "lucide-react";

interface LoginScreenProps {
  onLoginSuccess: (username: string) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !password.trim()) {
      setErrorMsg("Por favor, informe o usuário e a senha.");
      return;
    }

    setIsLoading(true);

    // Simulate a secure modern verification check
    setTimeout(() => {
      const normalizedUser = username.trim().toLowerCase();
      const normalizedPass = password.trim();

      // Default credentials are admin / adminPZ as requested by the user
      if (
        (normalizedUser === "admin" && (normalizedPass === "adminPZ" || normalizedPass === "adminpz")) ||
        (normalizedUser === "gustavo" && (normalizedPass === "adminPZ" || normalizedPass === "adminpz"))
      ) {
        // Save to localStorage so they are NOT logged out on refresh!
        localStorage.setItem("plata_pods_logged_in", "true");
        localStorage.setItem("plata_pods_username", normalizedUser);
        onLoginSuccess(normalizedUser);
      } else {
        setErrorMsg("Credenciais inválidas! Tente Usuário: admin / Senha: adminPZ");
        setIsLoading(false);
      }
    }, 850);
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-center items-center p-6 relative overflow-hidden select-none">
      
      {/* Dynamic Background Glowing Accents */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-white/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 w-60 h-60 bg-zinc-800/20 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-sm space-y-6 relative z-10">
        
        {/* Plata Pods Logo Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="h-14 w-14 bg-white rounded-2xl flex flex-col justify-center items-center font-sans border border-white/20 shadow-[0_8px_32px_rgba(255,255,255,0.12)]">
            <span className="font-black text-sm text-black uppercase tracking-tight">Pl</span>
            <span className="font-black text-xs text-black uppercase tracking-tight mt-[-2px]">at</span>
          </div>
          <div>
            <h1 className="font-sans font-extrabold text-xl md:text-2xl tracking-widest text-white uppercase leading-none mt-2">
              Plata Pods
            </h1>
            <span className="text-[10px] text-[#808080] font-mono tracking-[0.25em] uppercase block mt-1.5">
              SISTEMA DE GESTÃO
            </span>
          </div>
        </div>

        {/* Login Form Wrapper */}
        <div className="bg-[#111] border border-[#222] p-6 rounded-3xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] space-y-5">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-sm font-sans font-semibold text-white uppercase tracking-wider">Acesso Restrito</h2>
            <p className="text-[11px] text-[#8A8A8A]">Identifique-se para gerenciar estoque e realizar vendas.</p>
          </div>

          {/* Form alert */}
          {errorMsg && (
            <div className="p-3 bg-red-950/20 border border-red-500/15 text-red-400 text-xs rounded-xl flex items-center gap-2 animate-shake">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Username field */}
            <div className="space-y-1.5">
              <label className="block text-[9px] uppercase font-mono text-[#808080] tracking-wider pl-1">Usuário</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-[#555]" />
                <input
                  type="text"
                  placeholder="Seu usuário"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black border border-[#222] text-xs pl-10 pr-3 py-3 rounded-xl text-white focus:outline-none focus:border-white transition-all duration-300 font-sans"
                  disabled={isLoading}
                  autoFocus
                />
              </div>
            </div>

            {/* Password field */}
            <div className="space-y-1.5">
              <label className="block text-[9px] uppercase font-mono text-[#808080] tracking-wider pl-1">Senha de Acesso</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[#555]" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Sua senha secreta"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black border border-[#222] text-xs pl-10 pr-10 py-3 rounded-xl text-white focus:outline-none focus:border-white transition-all duration-300 font-sans"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 px-1 text-[#555] hover:text-[#A0A0A0]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 mt-2 bg-white text-black hover:bg-[#E0E0E0] active:scale-[0.98] font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
                  Conectando...
                </>
              ) : (
                <>
                  <KeyRound className="h-3.5 w-3.5" />
                  Entrar no Painel
                </>
              )}
            </button>
          </form>

          {/* Quick instructions / Help */}
          <div className="pt-3 border-t border-[#222]/50 text-center">
            <span className="text-[10px] text-[#606060] leading-relaxed block">
              Acesso exclusivo: usuário <strong>admin</strong> e senha <strong>adminPZ</strong>
            </span>
          </div>

        </div>

        {/* Secure indication footer */}
        <div className="text-center">
          <p className="text-[9px] text-[#444] font-mono uppercase tracking-wider">
            Plata Pods Loja • Conexão Criptografada SSL
          </p>
        </div>

      </div>
    </div>
  );
}
