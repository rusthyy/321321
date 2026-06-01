import React from "react";
import { SlidersHorizontal, RefreshCw, Zap, LogOut } from "lucide-react";

interface HeaderProps {
  useSupabase: boolean;
  onRefresh: () => void;
  isRefreshing: boolean;
  unpaidDebtsCount: number;
  onLogout?: () => void;
}

export default function Header({ useSupabase, onRefresh, isRefreshing, unpaidDebtsCount, onLogout }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#0A0A0A]/90 backdrop-blur-md border-b border-[#222222] px-6 py-4 flex justify-between items-center gap-4">
      {/* Brand Logo & Slogan */}
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 bg-white rounded-lg flex items-center justify-center border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.1)]">
          <span className="font-sans font-extrabold text-black text-lg tracking-wider">P</span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-sans font-semibold text-base md:text-lg text-white tracking-[0.18em]">
              PLATA PODS
            </h1>
            <span className="text-[9px] uppercase px-2 py-0.5 rounded-full bg-[#111] text-white border border-[#222] font-mono tracking-[0.1em]">
              PREMIUM
            </span>
          </div>
          <p className="font-sans text-[9px] font-medium text-[#A0A0A0] tracking-[0.22em] mt-0.5 uppercase">
            Sleek. Simple. Yours.
          </p>
        </div>
      </div>

      {/* Connection status and Action logs */}
      <div className="flex items-center gap-3">
        {unpaidDebtsCount > 0 && (
          <div className="hidden sm:flex items-center gap-2 bg-red-950/20 border border-red-500/20 px-3 py-1.5 rounded-full text-[10px] text-red-400 font-medium tracking-wide">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse"></span>
            {unpaidDebtsCount} {unpaidDebtsCount === 1 ? 'Fiado pendente' : 'Fiados pendentes'}
          </div>
        )}

        <div className="flex items-center gap-2 bg-[#111] border border-[#222] px-3.5 py-1.5 rounded-xl text-[10px] tracking-wide select-none">
          <span className={`inline-block h-1.5 w-1.5 rounded-full ${useSupabase ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-[#C0C0C0] shadow-[0_0_8px_#C0C0C0]'}`}></span>
          <span className="text-[#A0A0A0] font-mono lowercase">
            {useSupabase ? "supabase online" : "local server host"}
          </span>
        </div>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Sincronizar"
          className="p-2 bg-[#111111] border border-[#222] hover:bg-white hover:text-black hover:border-white text-white rounded-xl transition-all duration-300 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>

        {onLogout && (
          <button
            onClick={onLogout}
            title="Sair do Sistema"
            className="md:hidden p-2 bg-[#111111] border border-[#222] hover:bg-red-500 hover:text-white hover:border-red-500 text-[#A0A0A0] rounded-xl transition-all duration-300 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </header>
  );
}
