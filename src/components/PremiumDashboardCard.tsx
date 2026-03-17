import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface PremiumDashboardCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  className?: string;
  onClick?: () => void;
  isActive?: boolean;
}

export default function PremiumDashboardCard({ 
  title, 
  value, 
  icon: Icon, 
  color, 
  className,
  onClick,
  isActive = true
}: PremiumDashboardCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={onClick ? { y: -5 } : {}}
      onClick={onClick}
      className={cn(
        "relative overflow-hidden p-6 rounded-3xl shadow-sm transition-all border-2",
        onClick && "cursor-pointer",
        !isActive && "opacity-40 grayscale-[0.5] hover:opacity-100 hover:grayscale-0",
        isActive && "ring-4 ring-offset-2",
        isActive && color.includes('indigo') && "ring-indigo-100",
        isActive && color.includes('emerald') && "ring-emerald-100",
        isActive && color.includes('amber') && "ring-amber-100",
        isActive && color.includes('teal') && "ring-teal-100",
        color,
        className
      )}
    >
      {/* Decorative background element */}
      <div className="absolute -right-2 -top-2 w-24 h-24 bg-white/20 rounded-full blur-2xl" />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4 text-white">
          <div className="p-3 bg-white/20 backdrop-blur-md rounded-2xl shadow-sm">
            <Icon className="h-7 w-7 text-white" />
          </div>
          <div className="opacity-60 text-[10px] font-black tracking-widest uppercase">สังกัด</div>
        </div>
        
        <h3 className="text-4xl font-black mb-1 tracking-tight text-white">{value}</h3>
        <p className="font-bold text-sm leading-tight text-white/90">{title}</p>
      </div>
    </motion.div>
  );
}
