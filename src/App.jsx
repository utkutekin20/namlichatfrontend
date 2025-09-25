import './App.css'
import ChatWidget from './components/ChatWidget'
import AdminPanel from './components/AdminPanel'
import WidgetOnly from './pages/WidgetOnly'

function App() {
  // Admin panel için basit routing
  if (window.location.pathname === '/admin') {
    return <AdminPanel />;
  }


  // Sadece widget sayfası (daha dayanıklı kontrol)
  const path = window.location.pathname || '/';
  const search = window.location.search || '';
  const host = window.location.hostname || '';
  const isWidgetHost = /(^ai\.|\.ai\.)/i.test(host) || host === 'ai.aysiad.com.tr';
  if (
    path === '/widget' ||
    path === '/widget/' ||
    search.includes('widget=1') ||
    isWidgetHost
  ) {
    return <WidgetOnly />;
  }

  return <ChatWidget />
}

export default App
