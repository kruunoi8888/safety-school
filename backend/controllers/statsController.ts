import { Request, Response, NextFunction } from 'express';
import { supabase } from '../../database/supabase.ts';

export const getStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { count: totalSchools } = await supabase.from('schools').select('*', { count: 'exact', head: true });
    const { count: totalIncidents } = await supabase.from('incidents').select('*', { count: 'exact', head: true });
    const { data: schools } = await supabase.from('schools').select('type');
    
    let incidentsResult = await supabase.from('incidents').select('category, incident_date, status, involved_person, schools(province)');
    
    if (incidentsResult.error && (incidentsResult.error.message.includes('column') || incidentsResult.error.message.includes('involved_person'))) {
      console.warn('Missing involved_person column in incidents table. Retrying without it.');
      incidentsResult = await supabase.from('incidents').select('category, incident_date, status, schools(province)');
    }

    const incidents = incidentsResult.data || [];
    
    const typeStats = Object.entries(
      (schools || []).reduce((acc: Record<string, number>, curr: any) => {
        acc[curr.type] = (acc[curr.type] || 0) + 1;
        return acc;
      }, {})
    ).map(([type, count]) => ({ type, count: count as number }));

    const categoryStats = Object.entries(
      (incidents || []).reduce((acc: Record<string, number>, curr: any) => {
        if (curr.category) {
          acc[curr.category] = (acc[curr.category] || 0) + 1;
        }
        return acc;
      }, {})
    ).map(([category, count]) => ({ category, count: count as number }));

    const victimStats = Object.entries(
      (incidents || []).reduce((acc: Record<string, number>, curr: any) => {
        const person = curr.involved_person;
        if (person === 'นักเรียน' || person === 'ครูและบุคลากร' || person === 'สถานศึกษา') {
          acc[person] = (acc[person] || 0) + 1;
        }
        return acc;
      }, {})
    ).map(([type, count]) => ({ type, count: count as number }));

    const statusStats = Object.entries(
      (incidents || []).reduce((acc: Record<string, number>, curr: any) => {
        acc[curr.status] = (acc[curr.status] || 0) + 1;
        return acc;
      }, {})
    ).map(([status, count]) => ({ status, count: count as number }));

    const monthlyStats = Object.entries(
      (incidents || []).reduce((acc: Record<string, number>, curr: any) => {
        const date = new Date(curr.incident_date);
        const month = date.toLocaleString('th-TH', { month: 'short' });
        acc[month] = (acc[month] || 0) + 1;
        return acc;
      }, {})
    ).map(([month, count]) => ({ month, count: count as number }));

    const provinceStats = Object.entries(
      (incidents || []).reduce((acc: Record<string, number>, curr: any) => {
        const schoolData = Array.isArray(curr.schools) ? curr.schools[0] : curr.schools;
        const province = schoolData?.province || 'ไม่ระบุ';
        acc[province] = (acc[province] || 0) + 1;
        return acc;
      }, {})
    )
      .map(([province, count]) => ({ province, count: count as number }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const resolvedCount = (incidents || []).filter((i: any) => i.status === 'resolved').length;
    const pendingCount = (incidents || []).filter((i: any) => i.status === 'pending').length;
    const successRate = totalIncidents ? Math.round((resolvedCount / (totalIncidents as number)) * 100) : 0;
    
    res.json({
      totalSchools: totalSchools || 0,
      totalIncidents: totalIncidents || 0,
      resolvedCount,
      pendingCount,
      successRate,
      typeStats,
      categoryStats,
      victimStats,
      statusStats,
      monthlyStats,
      provinceStats
    });
  } catch (error) {
    next(error);
  }
};
