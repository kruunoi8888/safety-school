import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, School, Loader2 } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';

interface LoadingScreenProps {
  isLoading: boolean;
}

export default function LoadingScreen({ isLoading }: LoadingScreenProps) {
  const { settings } = useSettings();

  return (
    <AnimatePresence>
      {isLoading && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8, ease: "easeInOut" } }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-900 overflow-hidden"
        >
          {/* Animated Background Elements */}
          <motion.div 
            animate={{ 
              scale: [1, 1.2, 1],
              rotate: [0, 90, 0],
              opacity: [0.1, 0.2, 0.1]
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500 rounded-full blur-[120px]"
          />
          <motion.div 
            animate={{ 
              scale: [1, 1.3, 1],
              rotate: [0, -90, 0],
              opacity: [0.1, 0.15, 0.1]
            }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-500 rounded-full blur-[120px]"
          />

          <div className="relative flex flex-col items-center">
            {/* Logo Animation */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ 
                type: "spring",
                stiffness: 260,
                damping: 20,
                delay: 0.2
              }}
              className="relative mb-8"
            >
              <div className="absolute inset-0 bg-emerald-500 blur-2xl opacity-20 rounded-full animate-pulse" />
                <div className="relative bg-white p-4 rounded-full shadow-2xl border border-emerald-400/30 flex items-center justify-center min-w-[112px] min-h-[112px] overflow-hidden">
                  {settings.logoUrl ? (
                    <img 
                      src={settings.logoUrl} 
                      alt="Logo" 
                      className="h-20 w-20 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Shield className="h-16 w-16 text-emerald-600" />
                  )}
                </div>
              
              {/* Spinning Ring */}
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-4 border-2 border-dashed border-emerald-500/30 rounded-full"
              />
            </motion.div>

            {/* Text Content */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-center"
            >
              <h2 className="text-2xl font-black text-white tracking-tight mb-2">
                Special Care Safety
              </h2>
              <div className="flex items-center justify-center gap-3 text-emerald-400 font-bold text-sm tracking-widest uppercase">
                <span className="w-8 h-px bg-emerald-500/30" />
                {settings.bannerTitle || 'ระบบบริหารจัดการสถานศึกษาปลอดภัย'}
                <span className="w-8 h-px bg-emerald-500/30" />
              </div>
            </motion.div>

            {/* Progress Bar */}
            <div className="mt-12 w-64 h-1.5 bg-white/10 rounded-full overflow-hidden relative">
              <motion.div 
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ 
                  duration: 2.5, 
                  ease: "easeInOut",
                  repeat: Infinity,
                  repeatDelay: 0.5
                }}
                className="absolute h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]"
              />
            </div>

            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="mt-6 flex items-center gap-2 text-slate-400 text-xs font-medium"
            >
              <Loader2 className="h-3 w-3 animate-spin" />
              กำลังเชื่อมต่อฐานข้อมูลความปลอดภัย...
            </motion.div>
          </div>

          {/* Bottom Info */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="absolute bottom-10 left-0 right-0 text-center"
          >
            <p className="text-slate-500 text-[10px] uppercase tracking-[0.2em] font-bold">
              Bureau of Special Education Administration © 2026
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
