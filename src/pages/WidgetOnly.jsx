import React, { useEffect } from 'react';
import ChatWidget from '../components/ChatWidget';

export default function WidgetOnly() {
  // Body'yi transparan ve boş hale getir
  useEffect(() => {
    const html = document.documentElement;
    // Önceki stilleri yedekle
    const prevHtmlBg = html.style.background;
    const prevBodyBg = document.body.style.background;
    const prevBodyMargin = document.body.style.margin;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyDisplay = document.body.style.display;
    const prevBodyMinHeight = document.body.style.minHeight;

    // Widget-only modda arkaplanı tamamen transparan yap
    html.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';
    // Vite template'in body düzenini etkisizleştir
    document.body.style.display = 'block';
    document.body.style.minHeight = '0';
    return () => {
      html.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.body.style.margin = prevBodyMargin;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.display = prevBodyDisplay;
      document.body.style.minHeight = prevBodyMinHeight;
    };
  }, []);

  // Sadece widget'ı içerir; transparan arka plan
  return (
    <div className="widget-host" style={{
      background: 'transparent',
      margin: 0,
      padding: 0,
      pointerEvents: 'none' // Arka plan tıklamaları geçir
    }}>
      <ChatWidget />
    </div>
  );
}


