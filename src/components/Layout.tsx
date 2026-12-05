import React from 'react';
import { BookOpen, CheckSquare, Film, Heart, Home, Moon, Settings, Sun, Sunrise, WifiOff } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { ReadingTheme } from '../types/quran';

const THEMES: Array<{ id: ReadingTheme; label: string; icon: React.ReactNode }> = [
  { id: 'offwhite', label: 'ورقي', icon: <Sunrise size={14} aria-hidden="true" /> },
  { id: 'white', label: 'أبيض', icon: <Sun size={14} aria-hidden="true" /> },
  { id: 'night', label: 'ليلي', icon: <Moon size={14} aria-hidden="true" /> },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, updateSettings, isOnline } = useApp();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <NavLink to="/" className="brand-link">
            <span className="brand-mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2.5L14.9 8.9L21.5 9.7L16.6 14.3L17.9 21L12 17.6L6.1 21L7.4 14.3L2.5 9.7L9.1 8.9L12 2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>
              ختمة ومراجعة
              <span className="brand-sub">مصحف خيري للقراءة والتثبيت</span>
            </span>
          </NavLink>

          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Home size={16} aria-hidden="true" />
              لوحة الورد
            </NavLink>
            <NavLink to="/reader" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <BookOpen size={16} aria-hidden="true" />
              المصحف
            </NavLink>
            <NavLink to="/adhkar" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Heart size={16} aria-hidden="true" />
              الأذكار
            </NavLink>
            <NavLink to="/video" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Film size={16} aria-hidden="true" />
              فيديو آية
            </NavLink>
            <NavLink to="/tracker" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <CheckSquare size={16} aria-hidden="true" />
              الختمة والمراجعة
            </NavLink>
            <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Settings size={16} aria-hidden="true" />
              الإعدادات والوقف
            </NavLink>
          </nav>

          <div className="header-actions">
            <div className="theme-pill-group" role="group" aria-label="نمط القراءة">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`theme-pill-btn ${settings.theme === t.id ? 'active' : ''}`}
                  onClick={() => updateSettings({ theme: t.id })}
                  aria-pressed={settings.theme === t.id}
                  title={`الوضع ${t.label}`}
                >
                  {t.icon}
                  <span className="theme-pill-label">{t.label}</span>
                </button>
              ))}
            </div>
            <NavLink
              to="/settings"
              className="btn btn-ghost btn-sm"
              title="الإعدادات والوقف"
              aria-label="الإعدادات والوقف"
              style={{ padding: 7 }}
            >
              <Settings size={17} aria-hidden="true" />
            </NavLink>
          </div>
        </div>
      </header>

      {!isOnline && (
        <div className="offline-banner" role="status">
          <WifiOff size={16} aria-hidden="true" />
          <span>
            أنت غير متصل بالإنترنت حالياً — النصوص المحفوظة مسبقاً ومتتبع الختمة متاحان محلياً.
          </span>
        </div>
      )}

      <main className="app-main">{children}</main>

      <footer className="app-footer">
        <div className="footer-inner">
          <strong>ختمة ومراجعة — مشروع قرآني خيري مجاني بدون إعلانات</strong>
          <span>
            تُحفظ بيانات ختمتك وإعداداتك تلقائياً على متصفحك فقط، نسأل الله القبول والنفع للجميع.
          </span>
        </div>
      </footer>

      <nav className="mobile-nav" aria-label="التنقل السريع">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
        >
          <Home size={19} aria-hidden="true" />
          <span>الورد</span>
        </NavLink>
        <NavLink
          to="/reader"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
        >
          <BookOpen size={19} aria-hidden="true" />
          <span>المصحف</span>
        </NavLink>
        <NavLink
          to="/adhkar"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
        >
          <Heart size={19} aria-hidden="true" />
          <span>الأذكار</span>
        </NavLink>
        <NavLink
          to="/video"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
        >
          <Film size={19} aria-hidden="true" />
          <span>فيديو</span>
        </NavLink>
        <NavLink
          to="/tracker"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
        >
          <CheckSquare size={19} aria-hidden="true" />
          <span>الختمة</span>
        </NavLink>
      </nav>
    </div>
  );
};
