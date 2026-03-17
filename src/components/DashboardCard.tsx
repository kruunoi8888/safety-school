import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface DashboardCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  trend?: {
    value: string;
    isUp: boolean;
  };
  className?: string;
}

export default function DashboardCard({ title, value, icon: Icon, color, trend, className }: DashboardCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all", className)}
    >
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
          <h3 className="text-3xl font-bold text-slate-900">{value}</h3>
          {trend && (
            <div className="mt-2 flex items-center space-x-1">
              <span className={cn("text-xs font-bold", trend.isUp ? "text-emerald-600" : "text-red-600")}>
                {trend.isUp ? "+" : "-"}{trend.value}
              </span>
              <span className="text-xs text-slate-400">จากเดือนที่แล้ว</span>
            </div>
          )}
        </div>
        <div className={cn("p-3 rounded-xl", color)}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </motion.div>
  );
}
