// ═══════════════════════════════════════════════════════════
// حالة الدخول المركزية — بديل AuthProvider من فلاتر
//
// ده الـ Context الوحيد في التطبيق كله. كل حاجة تانية
// الشاشات بتديرها بنفسها (useState + useEffect) — عشان
// الكود يفضل بسيط وكل صفحة مسؤولة عن بياناتها بس.
//
// AuthGate في الراوتر بيسمع للحالة دي ويقرر:
//   loading → شاشة البداية | مسجل → التبويبات | خارج → الدخول
// ═══════════════════════════════════════════════════════════

import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // status: 'loading' | 'authenticated' | 'unauthenticated'
  const [status, setStatus] = useState('loading');
  const [userId, setUserId] = useState(null);
  const [email, setEmail] = useState(null);
  const [profile, setProfile] = useState(null); // { full_name, chronic_conditions }

  // أول تشغيل: هل فيه جلسة دخول محفوظة على الجهاز؟
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (data.session) {
          setUserId(data.session.user.id);
          setEmail(data.session.user.email ?? null);
          setStatus('authenticated');
        } else {
          setStatus('unauthenticated');
        }
      })
      .catch(() => setStatus('unauthenticated'));

    // وبعدين بنسمع لأي تغيير: دخول جديد أو خروج
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUserId(session.user.id);
        setEmail(session.user.email ?? null);
        setStatus('authenticated');
      } else {
        setUserId(null);
        setEmail(null);
        setProfile(null);
        setStatus('unauthenticated');
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // لما المستخدم يدخل بنحمّل بياناته من جدول profiles مرة واحدة
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    authService
      .fetchProfile(userId)
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // تسجيل خروج — بيمسح الجلسة والبروفايل مع بعض
  async function signOut() {
    await authService.signOut();
    setProfile(null);
    setUserId(null);
    setEmail(null);
    setStatus('unauthenticated');
  }

  const value = {
    status,
    userId,
    email,
    profile,
    fullName: profile?.full_name || '',
    conditions: profile?.chronic_conditions || [],
    setProfile,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook صغير عشان أي شاشة تقرا حالة الدخول بسهولة
export function useAuth() {
  return useContext(AuthContext);
}
