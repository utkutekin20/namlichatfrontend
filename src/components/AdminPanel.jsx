import React, { useEffect, useState, useCallback, useMemo } from 'react';

function AdminPanel() {
  // State Management
  const [chats, setChats] = useState([]);
  const [yeniUyeler, setYeniUyeler] = useState([]);
  const [aysiadData, setAysiadData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [scrapeLoading, setScrapeLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [darkMode, setDarkMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalContent, setModalContent] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: '', type: 'info' });
  const [filters, setFilters] = useState({});

  // Data Fetching
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [chatsRes, uyelerRes, aysiadRes] = await Promise.all([
          fetch('https://namlichatbackend.onrender.com/api/admin/chats'),
          fetch('https://namlichatbackend.onrender.com/api/admin/yeni-uyeler'),
          fetch('https://namlichatbackend.onrender.com/api/aysiad-info')
        ]);

        const [chatsData, uyelerData, aysiadDataRes] = await Promise.all([
          chatsRes.json(),
          uyelerRes.json(),
          aysiadRes.json()
        ]);

        setChats(chatsData.chats || []);
        setYeniUyeler(uyelerData.yeniUyeler || []);
        setAysiadData(aysiadDataRes.data || []);
      } catch (error) {
        showNotification('Veri yükleme hatası: ' + error.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Notification System
  const showNotification = useCallback((message, type = 'info') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: 'info' });
    }, 5000);
  }, []);

  // Web scraping manuel güncelleme
  const handleUpdateAysiadData = async () => {
    setScrapeLoading(true);
    try {
      const response = await fetch('https://namlichatbackend.onrender.com/api/admin/update-aysiad-data', {
        method: 'POST'
      });
      const result = await response.json();
      
      if (result.success) {
        showNotification('Namlı Turizm bilgileri başarıyla güncellendi!', 'success');
        const aysiadResponse = await fetch('https://namlichatbackend.onrender.com/api/aysiad-info');
        const aysiadData = await aysiadResponse.json();
        setAysiadData(aysiadData.data || []);
      } else {
        showNotification('Güncelleme hatası: ' + result.message, 'error');
      }
    } catch (error) {
      showNotification('Güncelleme hatası: ' + error.message, 'error');
    } finally {
      setScrapeLoading(false);
    }
  };

  // Export Functions
  const exportToCSV = useCallback((data, filename) => {
    if (!data || data.length === 0) {
      showNotification('Dışa aktarılacak veri bulunamadı', 'warning');
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => 
        typeof row[header] === 'string' ? `"${row[header]}"` : row[header]
      ).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    showNotification('Dosya başarıyla indirildi', 'success');
  }, [showNotification]);

  // Filtered Data
  const filteredChats = useMemo(() => {
    return chats.filter(chat => {
      const matchesSearch = chat.userMessage.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           chat.assistantResponse.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesDateFilter = !filters.startDate || !filters.endDate || 
        (new Date(chat.createdAt) >= new Date(filters.startDate) && 
         new Date(chat.createdAt) <= new Date(filters.endDate));
      
      return matchesSearch && matchesDateFilter;
    });
  }, [chats, searchTerm, filters]);

  const filteredUyeler = useMemo(() => {
    return yeniUyeler.filter(uye => {
      const matchesSearch = uye.ad_soyad.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           uye.sirket.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           uye.sektor.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = filterStatus === 'all' || uye.status === filterStatus;
      
      return matchesSearch && matchesStatus;
    });
  }, [yeniUyeler, searchTerm, filterStatus]);

  // Statistics
  const stats = useMemo(() => {
    const today = new Date();
    const todayChats = chats.filter(chat => {
      const chatDate = new Date(chat.createdAt);
      return chatDate.toDateString() === today.toDateString();
    }).length;

    const thisWeekChats = chats.filter(chat => {
      const chatDate = new Date(chat.createdAt);
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      return chatDate >= weekAgo;
    }).length;

    const pendingMembers = yeniUyeler.filter(uye => !uye.status || uye.status === 'pending').length;

    return {
      totalChats: chats.length,
      todayChats,
      thisWeekChats,
      totalMembers: yeniUyeler.length,
      pendingMembers,
      totalContent: aysiadData.length
    };
  }, [chats, yeniUyeler, aysiadData]);

  // Theme Configuration
  const theme = {
    bg: darkMode ? '#0f172a' : '#f8fafc',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    text: darkMode ? '#f1f5f9' : '#1f2937',
    textSecondary: darkMode ? '#94a3b8' : '#6b7280',
    border: darkMode ? '#334155' : '#e5e7eb',
    primary: '#004aad',
    primaryLight: '#1e40af',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6'
  };

  // Styles
  const styles = {
    container: {
      minHeight: '100vh',
      backgroundColor: theme.bg,
      color: theme.text,
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      transition: 'all 0.3s ease'
    },
    header: {
      background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.primaryLight} 100%)`,
      color: 'white',
      padding: '20px 32px',
      boxShadow: '0 4px 20px rgba(0, 74, 173, 0.15)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backdropFilter: 'blur(10px)'
    },
    headerContent: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      maxWidth: '1400px',
      margin: '0 auto'
    },
    title: {
      fontSize: '28px',
      fontWeight: '700',
      margin: 0,
      display: 'flex',
      alignItems: 'center',
      gap: '12px'
    },
    headerControls: {
      display: 'flex',
      alignItems: 'center',
      gap: '16px'
    },
    themeToggle: {
      background: 'rgba(255, 255, 255, 0.15)',
      border: 'none',
      borderRadius: '10px',
      padding: '10px 16px',
      color: 'white',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '500',
      transition: 'all 0.2s ease',
      backdropFilter: 'blur(10px)'
    },
    main: {
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '32px'
    },
    tabNav: {
      display: 'flex',
      gap: '8px',
      marginBottom: '32px',
      backgroundColor: theme.cardBg,
      padding: '8px',
      borderRadius: '16px',
      boxShadow: darkMode ? '0 4px 20px rgba(0, 0, 0, 0.3)' : '0 4px 20px rgba(0, 0, 0, 0.08)',
      border: `1px solid ${theme.border}`,
      overflowX: 'auto'
    },
    tab: (isActive) => ({
      padding: '14px 24px',
      borderRadius: '12px',
      border: 'none',
      backgroundColor: isActive ? theme.primary : 'transparent',
      color: isActive ? 'white' : theme.text,
      cursor: 'pointer',
      fontWeight: isActive ? '600' : '500',
      fontSize: '14px',
      transition: 'all 0.3s ease',
      whiteSpace: 'nowrap',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      position: 'relative',
      overflow: 'hidden'
    }),
    dashboardGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: '24px',
      marginBottom: '32px'
    },
    statCard: {
      backgroundColor: theme.cardBg,
      borderRadius: '20px',
      padding: '28px',
      boxShadow: darkMode ? '0 8px 32px rgba(0, 0, 0, 0.3)' : '0 8px 32px rgba(0, 0, 0, 0.08)',
      border: `1px solid ${theme.border}`,
      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
      position: 'relative',
      overflow: 'hidden'
    },
    statIcon: {
      width: '56px',
      height: '56px',
      borderRadius: '16px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '28px',
      marginBottom: '20px',
      position: 'relative',
      zIndex: 2
    },
    statValue: {
      fontSize: '36px',
      fontWeight: '800',
      margin: '12px 0',
      color: theme.text,
      position: 'relative',
      zIndex: 2
    },
    statLabel: {
      fontSize: '14px',
      color: theme.textSecondary,
      fontWeight: '600',
      position: 'relative',
      zIndex: 2
    },
    searchBar: {
      display: 'flex',
      gap: '16px',
      marginBottom: '24px',
      flexWrap: 'wrap',
      alignItems: 'center'
    },
    searchInput: {
      flex: 1,
      minWidth: '300px',
      padding: '14px 20px',
      borderRadius: '12px',
      border: `2px solid ${theme.border}`,
      backgroundColor: theme.cardBg,
      color: theme.text,
      fontSize: '14px',
      outline: 'none',
      transition: 'all 0.3s ease',
      boxShadow: darkMode ? '0 4px 20px rgba(0, 0, 0, 0.2)' : '0 4px 20px rgba(0, 0, 0, 0.05)'
    },
    button: (variant = 'primary') => {
      const variants = {
        primary: { bg: theme.primary, color: 'white' },
        success: { bg: theme.success, color: 'white' },
        warning: { bg: theme.warning, color: 'white' },
        danger: { bg: theme.danger, color: 'white' },
        secondary: { bg: theme.cardBg, color: theme.text, border: `2px solid ${theme.border}` }
      };
      
      return {
        padding: '12px 24px',
        borderRadius: '10px',
        border: 'none',
        backgroundColor: variants[variant].bg,
        color: variants[variant].color,
        fontSize: '14px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        ...(variants[variant].border && { border: variants[variant].border })
      };
    },
    tableContainer: {
      backgroundColor: theme.cardBg,
      borderRadius: '16px',
      overflow: 'hidden',
      boxShadow: darkMode ? '0 8px 32px rgba(0, 0, 0, 0.3)' : '0 8px 32px rgba(0, 0, 0, 0.08)',
      border: `1px solid ${theme.border}`
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse'
    },
    tableHeader: {
      background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.primaryLight} 100%)`,
      color: 'white'
    },
    tableHeaderCell: {
      padding: '20px',
      textAlign: 'left',
      fontWeight: '600',
      fontSize: '14px',
      letterSpacing: '0.5px'
    },
    tableRow: (index) => ({
      backgroundColor: index % 2 === 0 ? theme.cardBg : (darkMode ? '#1e293b' : '#f8fafc'),
      borderBottom: `1px solid ${theme.border}`,
      transition: 'all 0.2s ease'
    }),
    tableCell: {
      padding: '20px',
      verticalAlign: 'top',
      fontSize: '14px',
      maxWidth: '300px',
      wordWrap: 'break-word'
    },
    badge: (color) => ({
      backgroundColor: color,
      color: 'white',
      padding: '6px 14px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '600',
      display: 'inline-block',
      textTransform: 'uppercase',
      letterSpacing: '0.5px'
    }),
    emptyState: {
      textAlign: 'center',
      padding: '60px 24px',
      color: theme.textSecondary
    },
    loadingSpinner: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '400px',
      fontSize: '18px',
      color: theme.textSecondary
    }
  };

  // Components
  const StatCard = ({ icon, value, label, color, trend, onClick }) => {
    const [isHovered, setIsHovered] = useState(false);
    
    return (
      <div 
        style={{
          ...styles.statCard,
          transform: isHovered ? 'translateY(-8px) scale(1.02)' : 'translateY(0) scale(1)',
          boxShadow: isHovered 
            ? (darkMode ? '0 20px 40px rgba(0, 0, 0, 0.4)' : '0 20px 40px rgba(0, 0, 0, 0.15)')
            : styles.statCard.boxShadow
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onClick}
      >
        {/* Background Gradient */}
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '100px',
          height: '100px',
          background: `linear-gradient(135deg, ${color}20 0%, ${color}05 100%)`,
          borderRadius: '50%',
          transform: 'translate(30px, -30px)'
        }} />
        
        <div style={{...styles.statIcon, backgroundColor: color + '15', color: color}}>
          {icon}
        </div>
        <div style={styles.statValue}>{value}</div>
        <div style={styles.statLabel}>{label}</div>
        
        {trend && (
          <div style={{
            marginTop: '12px',
            fontSize: '12px',
            color: trend > 0 ? theme.success : theme.danger,
            fontWeight: '600'
          }}>
            {trend > 0 ? '↗️' : '↘️'} {Math.abs(trend)}%
          </div>
        )}
      </div>
    );
  };

  const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;

    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        backdropFilter: 'blur(5px)'
      }}>
        <div style={{
          backgroundColor: theme.cardBg,
          borderRadius: '20px',
          padding: '32px',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '80vh',
          overflow: 'auto',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.25)',
          border: `1px solid ${theme.border}`
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px',
            borderBottom: `2px solid ${theme.border}`,
            paddingBottom: '16px'
          }}>
            <h3 style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: theme.text }}>{title}</h3>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '28px',
                cursor: 'pointer',
                color: theme.textSecondary,
                padding: '4px',
                borderRadius: '8px',
                transition: 'all 0.2s ease'
              }}
            >
              ×
            </button>
          </div>
          {children}
        </div>
      </div>
    );
  };

  const NotificationToast = () => {
    if (!notification.show) return null;

    const typeStyles = {
      success: { backgroundColor: theme.success, icon: '✅' },
      error: { backgroundColor: theme.danger, icon: '❌' },
      warning: { backgroundColor: theme.warning, icon: '⚠️' },
      info: { backgroundColor: theme.info, icon: 'ℹ️' }
    };

    const style = typeStyles[notification.type] || typeStyles.info;

    return (
      <div style={{
        position: 'fixed',
        top: '24px',
        right: '24px',
        backgroundColor: style.backgroundColor,
        color: 'white',
        padding: '16px 24px',
        borderRadius: '12px',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        maxWidth: '400px',
        animation: 'slideInRight 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
      }}>
        <span style={{ fontSize: '18px' }}>{style.icon}</span>
        <span style={{ flex: 1, fontSize: '14px', fontWeight: '500' }}>{notification.message}</span>
        <button
          onClick={() => setNotification({ show: false, message: '', type: 'info' })}
          style={{
            background: 'none',
            border: 'none',
            color: 'white',
            fontSize: '20px',
            cursor: 'pointer',
            padding: '0',
            lineHeight: 1,
            opacity: 0.8,
            transition: 'opacity 0.2s ease'
          }}
        >
          ×
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingSpinner}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
            <div>Veriler yükleniyor...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Notification Toast */}
      <NotificationToast />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <h1 style={styles.title}>
            🏢 Namlı Turizm Admin Panel
          </h1>
          <div style={styles.headerControls}>
            <div style={{ fontSize: '14px', opacity: 0.9 }}>
              Son güncelleme: {new Date().toLocaleTimeString('tr-TR')}
            </div>
            <button 
              style={styles.themeToggle}
              onClick={() => setDarkMode(!darkMode)}
              onMouseEnter={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.25)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.15)'}
            >
              {darkMode ? '☀️ Açık Tema' : '🌙 Koyu Tema'}
            </button>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Tab Navigation */}
        <nav style={styles.tabNav}>
          {[
            { id: 'dashboard', icon: '📊', label: 'Dashboard' },
            { id: 'chats', icon: '💬', label: `Chat Geçmişi (${chats.length})` },
            { id: 'yeni-uyeler', icon: '👥', label: `Yeni Üyeler (${yeniUyeler.length})` },
            { id: 'namli-data', icon: '📰', label: `Namlı Turizm Bilgileri (${aysiadData.length})` },
            { id: 'settings', icon: '⚙️', label: 'Ayarlar' },
            { id: 'analytics', icon: '📈', label: 'Analitik' }
          ].map(tab => (
            <button
              key={tab.id}
              style={styles.tab(activeTab === tab.id)}
              onClick={() => setActiveTab(tab.id)}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.backgroundColor = darkMode ? '#334155' : '#f1f5f9';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.backgroundColor = 'transparent';
                }
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div>
            <div style={styles.dashboardGrid}>
              <StatCard
                icon="💬"
                value={stats.totalChats}
                label="Toplam Chat"
                color={theme.primary}
                trend={15}
                onClick={() => setActiveTab('chats')}
              />
              <StatCard
                icon="📅"
                value={stats.todayChats}
                label="Bugünkü Chat"
                color={theme.success}
                trend={8}
                onClick={() => setActiveTab('chats')}
              />
              <StatCard
                icon="👥"
                value={stats.totalMembers}
                label="Toplam Üye"
                color={theme.info}
                trend={-3}
                onClick={() => setActiveTab('yeni-uyeler')}
              />
              <StatCard
                icon="⏳"
                value={stats.pendingMembers}
                label="Bekleyen Başvuru"
                color={theme.warning}
                trend={12}
                onClick={() => setActiveTab('yeni-uyeler')}
              />
              <StatCard
                icon="📰"
                value={stats.totalContent}
                label="İçerik Sayısı"
                color={theme.danger}
                trend={5}
                onClick={() => setActiveTab('aysiad-data')}
              />
              <StatCard
                icon="📊"
                value={stats.thisWeekChats}
                label="Bu Hafta Chat"
                color="#8b5cf6"
                trend={22}
                onClick={() => setActiveTab('analytics')}
              />
            </div>

            {/* Recent Activity */}
            <div style={styles.tableContainer}>
              <div style={{padding: '24px', borderBottom: `2px solid ${theme.border}`}}>
                <h3 style={{margin: 0, fontSize: '20px', fontWeight: '700'}}>📋 Son Aktiviteler</h3>
              </div>
              <div style={{padding: '24px'}}>
                {chats.slice(0, 8).map((chat, index) => (
                  <div key={chat._id} style={{
                    padding: '20px',
                    borderBottom: index < 7 ? `1px solid ${theme.border}` : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    borderRadius: '8px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = darkMode ? '#334155' : '#f8fafc'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                  >
                    <div style={{flex: 1}}>
                      <div style={{fontWeight: '600', marginBottom: '8px', fontSize: '15px'}}>
                        {chat.userMessage.substring(0, 120)}...
                      </div>
                      <div style={{fontSize: '13px', color: theme.textSecondary}}>
                        {new Date(chat.createdAt).toLocaleString('tr-TR')}
                      </div>
                    </div>
                    <div style={{...styles.badge(theme.primary), marginLeft: '16px'}}>
                      Chat
                    </div>
                  </div>
                ))}
                {chats.length === 0 && (
                  <div style={styles.emptyState}>
                    <div style={{fontSize: '64px', marginBottom: '16px'}}>📭</div>
                    <div style={{fontSize: '18px', fontWeight: '600', marginBottom: '8px'}}>Henüz aktivite bulunmuyor</div>
                    <div>Chat widget kullanılmaya başlandığında aktiviteler burada görünecek</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Chat Geçmişi Tab */}
        {activeTab === 'chats' && (
          <div>
            <div style={styles.searchBar}>
              <input
                type="text"
                placeholder="🔍 Chat içeriğinde ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={styles.searchInput}
                onFocus={(e) => e.target.style.borderColor = theme.primary}
                onBlur={(e) => e.target.style.borderColor = theme.border}
              />
              <button
                style={styles.button('success')}
                onClick={() => exportToCSV(filteredChats, 'chat_gecmisi')}
              >
                📥 CSV İndir
              </button>
              <button
                style={styles.button('secondary')}
                onClick={() => {
                  setModalContent('chatFilters');
                  setShowModal(true);
                }}
              >
                🔍 Gelişmiş Filtre
              </button>
            </div>

            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead style={styles.tableHeader}>
                  <tr>
                    <th style={styles.tableHeaderCell}>📅 Tarih & Saat</th>
                    <th style={styles.tableHeaderCell}>👤 Kullanıcı Mesajı</th>
                    <th style={styles.tableHeaderCell}>🤖 Asistan Yanıtı</th>
                    <th style={styles.tableHeaderCell}>⚡ İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredChats.map((chat, index) => (
                    <tr key={chat._id} style={styles.tableRow(index)}>
                      <td style={styles.tableCell}>
                        <div style={{fontWeight: '600', fontSize: '14px'}}>
                          {new Date(chat.createdAt).toLocaleDateString('tr-TR')}
                        </div>
                        <div style={{fontSize: '12px', color: theme.textSecondary, marginTop: '4px'}}>
                          {new Date(chat.createdAt).toLocaleTimeString('tr-TR')}
                        </div>
                      </td>
                      <td style={styles.tableCell}>
                        <div style={{
                          backgroundColor: darkMode ? '#374151' : '#f3f4f6',
                          padding: '16px',
                          borderRadius: '12px',
                          marginBottom: '8px',
                          border: `1px solid ${theme.border}`,
                          lineHeight: '1.5'
                        }}>
                          {chat.userMessage}
                        </div>
                      </td>
                      <td style={styles.tableCell}>
                        <div style={{
                          backgroundColor: theme.primary + '10',
                          padding: '16px',
                          borderRadius: '12px',
                          border: `1px solid ${theme.primary}30`,
                          lineHeight: '1.5'
                        }}>
                          {chat.assistantResponse}
                        </div>
                      </td>
                      <td style={styles.tableCell}>
                        <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
                          <button style={{
                            ...styles.badge(theme.primary),
                            border: 'none',
                            cursor: 'pointer',
                            padding: '8px 12px'
                          }}>
                            📋 Detay
                          </button>
                          <button style={{
                            ...styles.badge(theme.danger),
                            border: 'none',
                            cursor: 'pointer',
                            padding: '8px 12px'
                          }}>
                            🗑️ Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredChats.length === 0 && (
                <div style={styles.emptyState}>
                  <div style={{fontSize: '64px', marginBottom: '16px'}}>💬</div>
                  <div style={{fontSize: '18px', fontWeight: '600', marginBottom: '8px'}}>
                    {searchTerm ? 'Arama kriterinize uygun chat bulunamadı' : 'Henüz chat geçmişi bulunmuyor'}
                  </div>
                  <div>Chat widget aktif olduğunda konuşmalar burada görünecek</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Yeni Üye Başvuruları Tab */}
        {activeTab === 'yeni-uyeler' && (
          <div>
            <div style={styles.searchBar}>
              <input
                type="text"
                placeholder="🔍 Üye bilgilerinde ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={styles.searchInput}
                onFocus={(e) => e.target.style.borderColor = theme.primary}
                onBlur={(e) => e.target.style.borderColor = theme.border}
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{
                  ...styles.searchInput,
                  flex: 'none',
                  minWidth: '150px',
                  cursor: 'pointer'
                }}
              >
                <option value="all">Tüm Başvurular</option>
                <option value="pending">Bekleyen</option>
                <option value="approved">Onaylanan</option>
                <option value="rejected">Reddedilen</option>
              </select>
              <button
                style={styles.button('success')}
                onClick={() => exportToCSV(filteredUyeler, 'yeni_uyeler')}
              >
                📥 Excel İndir
              </button>
              <button
                style={styles.button('primary')}
                onClick={() => {
                  setModalContent('bulkActions');
                  setShowModal(true);
                }}
              >
                ⚡ Toplu İşlem
              </button>
            </div>

            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead style={styles.tableHeader}>
                  <tr>
                    <th style={styles.tableHeaderCell}>
                      <input type="checkbox" style={{marginRight: '8px'}} />
                      📅 Başvuru Tarihi
                    </th>
                    <th style={styles.tableHeaderCell}>👤 Kişi Bilgileri</th>
                    <th style={styles.tableHeaderCell}>🏢 Şirket & Sektör</th>
                    <th style={styles.tableHeaderCell}>📞 İletişim Bilgileri</th>
                    <th style={styles.tableHeaderCell}>🏷️ Durum</th>
                    <th style={styles.tableHeaderCell}>⚡ İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUyeler.map((uye, index) => (
                    <tr key={uye._id} style={styles.tableRow(index)}>
                      <td style={styles.tableCell}>
                        <input 
                          type="checkbox" 
                          style={{marginRight: '12px'}}
                          checked={selectedItems.includes(uye._id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedItems([...selectedItems, uye._id]);
                            } else {
                              setSelectedItems(selectedItems.filter(id => id !== uye._id));
                            }
                          }}
                        />
                        <div>
                          <div style={{fontWeight: '600', fontSize: '14px'}}>
                            {new Date(uye.kayit_tarihi).toLocaleDateString('tr-TR')}
                          </div>
                          <div style={{fontSize: '12px', color: theme.textSecondary, marginTop: '4px'}}>
                            {new Date(uye.kayit_tarihi).toLocaleTimeString('tr-TR')}
                          </div>
                        </div>
                      </td>
                      <td style={styles.tableCell}>
                        <div style={{fontWeight: '700', fontSize: '16px', marginBottom: '4px'}}>
                          {uye.ad_soyad}
                        </div>
                        <div style={{fontSize: '13px', color: theme.textSecondary}}>
                          ID: {uye._id.substring(0, 8)}...
                        </div>
                      </td>
                      <td style={styles.tableCell}>
                        <div style={{fontWeight: '600', marginBottom: '8px'}}>
                          {uye.sirket}
                        </div>
                        <span style={styles.badge(theme.primary)}>
                          {uye.sektor}
                        </span>
                      </td>
                      <td style={styles.tableCell}>
                        <div style={{fontSize: '13px', lineHeight: '1.6'}}>
                          {uye.telefonlar && uye.telefonlar.length > 0 && (
                            <div style={{marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px'}}>
                              <span style={{fontSize: '16px'}}>📞</span>
                              <span>{uye.telefonlar[0]}</span>
                            </div>
                          )}
                          {uye.emailler && uye.emailler.length > 0 && (
                            <div style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                              <span style={{fontSize: '16px'}}>✉️</span>
                              <span>{uye.emailler[0]}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td style={styles.tableCell}>
                        <span style={styles.badge(
                          !uye.status || uye.status === 'pending' ? theme.warning :
                          uye.status === 'approved' ? theme.success : theme.danger
                        )}>
                          {!uye.status || uye.status === 'pending' ? 'Bekleyen' :
                           uye.status === 'approved' ? 'Onaylı' : 'Reddedildi'}
                        </span>
                      </td>
                      <td style={styles.tableCell}>
                        <div style={{display: 'flex', gap: '8px', flexDirection: 'column'}}>
                          <button style={{
                            ...styles.badge(theme.success),
                            border: 'none',
                            cursor: 'pointer',
                            padding: '8px 12px'
                          }}>
                            ✅ Onayla
                          </button>
                          <button style={{
                            ...styles.badge(theme.danger),
                            border: 'none',
                            cursor: 'pointer',
                            padding: '8px 12px'
                          }}>
                            ❌ Reddet
                          </button>
                          <button style={{
                            ...styles.badge(theme.info),
                            border: 'none',
                            cursor: 'pointer',
                            padding: '8px 12px'
                          }}>
                            👁️ Detay
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredUyeler.length === 0 && (
                <div style={styles.emptyState}>
                  <div style={{fontSize: '64px', marginBottom: '16px'}}>👥</div>
                  <div style={{fontSize: '18px', fontWeight: '600', marginBottom: '8px'}}>
                    {searchTerm ? 'Arama kriterinize uygun üye bulunamadı' : 'Henüz yeni üye başvurusu bulunmuyor'}
                  </div>
                  <div>Üye başvuruları geldiğinde burada görünecek</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Namlı Turizm Bilgileri Tab */}
        {activeTab === 'namli-data' && (
          <div>
            <div style={{marginBottom: '32px', textAlign: 'center'}}>
              <button
                onClick={handleUpdateAysiadData}
                disabled={scrapeLoading}
                style={{
                  ...styles.button('success'),
                  fontSize: '16px',
                  padding: '20px 40px',
                  borderRadius: '16px',
                  boxShadow: '0 8px 25px rgba(16, 185, 129, 0.3)',
                  opacity: scrapeLoading ? 0.7 : 1,
                  cursor: scrapeLoading ? 'not-allowed' : 'pointer'
                }}
              >
                {scrapeLoading ? '🔄 Güncelleniyor...' : '🌐 Web Sitesinden Veri Çek'}
              </button>
              <p style={{marginTop: '16px', color: theme.textSecondary, fontSize: '14px', lineHeight: '1.6'}}>
                Namlı Turizm web sitesinden güncel bilgileri otomatik olarak çeker ve chat widget için hazırlar
              </p>
            </div>

            <div style={{
              display: 'grid',
              gap: '24px',
              gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))'
            }}>
              {aysiadData.map((item, index) => (
                <div key={index} style={{
                  backgroundColor: theme.cardBg,
                  border: `1px solid ${theme.border}`,
                  borderRadius: '20px',
                  padding: '28px',
                  boxShadow: darkMode ? '0 8px 32px rgba(0, 0, 0, 0.3)' : '0 8px 32px rgba(0, 0, 0, 0.08)',
                  transition: 'all 0.3s ease',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-4px)';
                  e.target.style.boxShadow = darkMode ? '0 12px 40px rgba(0, 0, 0, 0.4)' : '0 12px 40px rgba(0, 0, 0, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = darkMode ? '0 8px 32px rgba(0, 0, 0, 0.3)' : '0 8px 32px rgba(0, 0, 0, 0.08)';
                }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '20px'
                  }}>
                    <h4 style={{
                      margin: 0,
                      color: theme.primary,
                      fontSize: '18px',
                      fontWeight: '700',
                      lineHeight: '1.4',
                      flex: 1
                    }}>
                      {item.title}
                    </h4>
                    <span style={{...styles.badge(theme.primary), marginLeft: '12px'}}>
                      {item.category}
                    </span>
                  </div>
                  <p style={{
                    margin: '20px 0',
                    color: theme.text,
                    lineHeight: '1.7',
                    fontSize: '14px'
                  }}>
                    {item.content.substring(0, 250)}
                    {item.content.length > 250 && '...'}
                  </p>
                  <div style={{
                    fontSize: '12px',
                    color: theme.textSecondary,
                    borderTop: `2px solid ${theme.border}`,
                    paddingTop: '20px',
                    marginTop: '20px'
                  }}>
                    <div style={{marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px'}}>
                      <span style={{fontSize: '14px'}}>🔗</span>
                      <strong>Kaynak:</strong> 
                      <span style={{wordBreak: 'break-all'}}>{item.url}</span>
                    </div>
                    <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                      <span style={{fontSize: '14px'}}>🕒</span>
                      <strong>Son Güncelleme:</strong> 
                      <span>{new Date(item.lastUpdated).toLocaleString('tr-TR')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {aysiadData.length === 0 && (
              <div style={styles.emptyState}>
                <div style={{fontSize: '64px', marginBottom: '16px'}}>📰</div>
                <div style={{fontSize: '18px', fontWeight: '600', marginBottom: '8px'}}>
                  Henüz Namlı Turizm bilgisi bulunmuyor
                </div>
                <div style={{marginBottom: '24px'}}>
                  "Web Sitesinden Veri Çek" butonuna tıklayarak bilgileri yükleyebilirsiniz.
                </div>
                <button
                  onClick={handleUpdateAysiadData}
                  style={styles.button('primary')}
                >
                  🌐 Şimdi Veri Çek
                </button>
              </div>
            )}
          </div>
        )}

        {/* Ayarlar Tab */}
        {activeTab === 'settings' && (
          <div>
            <div style={styles.tableContainer}>
              <div style={{padding: '32px', borderBottom: `2px solid ${theme.border}`}}>
                <h3 style={{margin: 0, fontSize: '24px', fontWeight: '700'}}>⚙️ Sistem Ayarları</h3>
                <p style={{margin: '8px 0 0 0', color: theme.textSecondary}}>
                  Chat widget ve admin paneli ayarlarını buradan yönetebilirsiniz
                </p>
              </div>
              <div style={{padding: '32px'}}>
                <div style={{
                  display: 'grid',
                  gap: '32px',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))'
                }}>
                  {/* Chat Widget Ayarları */}
                  <div style={{
                    backgroundColor: darkMode ? '#374151' : '#f9fafb',
                    padding: '28px',
                    borderRadius: '16px',
                    border: `2px solid ${theme.border}`
                  }}>
                    <h4 style={{margin: '0 0 20px 0', color: theme.text, fontSize: '18px', fontWeight: '600'}}>
                      💬 Chat Widget Ayarları
                    </h4>
                    <div style={{marginBottom: '20px'}}>
                      <label style={{display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600'}}>
                        Widget Pozisyonu
                      </label>
                      <select style={{
                        ...styles.searchInput,
                        width: '100%',
                        cursor: 'pointer'
                      }}>
                        <option>Sağ Alt</option>
                        <option>Sol Alt</option>
                        <option>Sağ Üst</option>
                        <option>Sol Üst</option>
                      </select>
                    </div>
                    <div style={{marginBottom: '20px'}}>
                      <label style={{display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600'}}>
                        Widget Rengi
                      </label>
                      <input 
                        type="color" 
                        defaultValue={theme.primary}
                        style={{
                          width: '100%',
                          height: '40px',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer'
                        }}
                      />
                    </div>
                    <div style={{marginBottom: '20px'}}>
                      <label style={{display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600'}}>
                        Hoş Geldin Mesajı
                      </label>
                      <textarea 
                        style={{
                          ...styles.searchInput,
                          minHeight: '100px',
                          resize: 'vertical',
                          width: '100%'
                        }}
                        placeholder="Merhaba! Namlı Turizm hakkında size nasıl yardımcı olabilirim?"
                        defaultValue="Merhaba! Namlı Turizm hakkında size nasıl yardımcı olabilirim?"
                      />
                    </div>
                  </div>

                  {/* Bildirim Ayarları */}
                  <div style={{
                    backgroundColor: darkMode ? '#374151' : '#f9fafb',
                    padding: '28px',
                    borderRadius: '16px',
                    border: `2px solid ${theme.border}`
                  }}>
                    <h4 style={{margin: '0 0 20px 0', color: theme.text, fontSize: '18px', fontWeight: '600'}}>
                      🔔 Bildirim Ayarları
                    </h4>
                    {[
                      { id: 'newChat', label: 'Yeni chat bildirimleri', checked: true },
                      { id: 'newMember', label: 'Yeni üye başvuru bildirimleri', checked: true },
                      { id: 'email', label: 'Email bildirimleri', checked: false },
                      { id: 'sms', label: 'SMS bildirimleri', checked: false },
                      { id: 'daily', label: 'Günlük özet raporu', checked: true }
                    ].map(setting => (
                      <div key={setting.id} style={{marginBottom: '16px'}}>
                        <label style={{
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '12px', 
                          fontSize: '14px',
                          cursor: 'pointer',
                          padding: '8px',
                          borderRadius: '8px',
                          transition: 'background-color 0.2s ease'
                        }}
                        onMouseEnter={(e) => e.target.style.backgroundColor = darkMode ? '#4b5563' : '#e5e7eb'}
                        onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                        >
                          <input 
                            type="checkbox" 
                            defaultChecked={setting.checked}
                            style={{
                              width: '16px',
                              height: '16px',
                              accentColor: theme.primary
                            }}
                          />
                          {setting.label}
                        </label>
                      </div>
                    ))}
                  </div>

                  {/* Kullanıcı Yetkileri */}
                  <div style={{
                    backgroundColor: darkMode ? '#374151' : '#f9fafb',
                    padding: '28px',
                    borderRadius: '16px',
                    border: `2px solid ${theme.border}`
                  }}>
                    <h4 style={{margin: '0 0 20px 0', color: theme.text, fontSize: '18px', fontWeight: '600'}}>
                      👥 Kullanıcı Yetkileri
                    </h4>
                    <div style={{marginBottom: '20px'}}>
                      <label style={{display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600'}}>
                        Admin Kullanıcıları
                      </label>
                      <div style={{
                        fontSize: '14px', 
                        color: theme.textSecondary,
                        backgroundColor: theme.cardBg,
                        padding: '12px',
                        borderRadius: '8px',
                        border: `1px solid ${theme.border}`
                      }}>
                        admin@aysiad.org.tr
                      </div>
                    </div>
                    <button style={{
                      ...styles.button('primary'),
                      width: '100%',
                      justifyContent: 'center'
                    }}>
                      ➕ Yeni Admin Ekle
                    </button>
                  </div>

                  {/* Veri Yönetimi */}
                  <div style={{
                    backgroundColor: darkMode ? '#374151' : '#f9fafb',
                    padding: '28px',
                    borderRadius: '16px',
                    border: `2px solid ${theme.border}`
                  }}>
                    <h4 style={{margin: '0 0 20px 0', color: theme.text, fontSize: '18px', fontWeight: '600'}}>
                      📊 Veri Yönetimi
                    </h4>
                    <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                      <button style={{
                        ...styles.button('warning'),
                        justifyContent: 'center'
                      }}>
                        📥 Tüm Verileri Yedekle
                      </button>
                      <button style={{
                        ...styles.button('info'),
                        justifyContent: 'center'
                      }}>
                        📊 Veritabanı İstatistikleri
                      </button>
                      <button style={{
                        ...styles.button('danger'),
                        justifyContent: 'center'
                      }}>
                        🗑️ Eski Verileri Temizle
                      </button>
                    </div>
                  </div>

                  {/* API Ayarları */}
                  <div style={{
                    backgroundColor: darkMode ? '#374151' : '#f9fafb',
                    padding: '28px',
                    borderRadius: '16px',
                    border: `2px solid ${theme.border}`
                  }}>
                    <h4 style={{margin: '0 0 20px 0', color: theme.text, fontSize: '18px', fontWeight: '600'}}>
                      🔑 API Ayarları
                    </h4>
                    <div style={{marginBottom: '20px'}}>
                      <label style={{display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600'}}>
                        API Anahtarı
                      </label>
                      <input 
                        type="password"
                        style={styles.searchInput}
                        placeholder="••••••••••••••••"
                        defaultValue="sk-1234567890abcdef"
                      />
                    </div>
                    <div style={{marginBottom: '20px'}}>
                      <label style={{display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600'}}>
                        Rate Limit (dakika başına)
                      </label>
                      <input 
                        type="number"
                        style={styles.searchInput}
                        defaultValue="60"
                        min="1"
                        max="1000"
                      />
                    </div>
                  </div>

                  {/* Güvenlik Ayarları */}
                  <div style={{
                    backgroundColor: darkMode ? '#374151' : '#f9fafb',
                    padding: '28px',
                    borderRadius: '16px',
                    border: `2px solid ${theme.border}`
                  }}>
                    <h4 style={{margin: '0 0 20px 0', color: theme.text, fontSize: '18px', fontWeight: '600'}}>
                      🔒 Güvenlik Ayarları
                    </h4>
                    <div style={{marginBottom: '16px'}}>
                      <label style={{
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '12px', 
                        fontSize: '14px',
                        cursor: 'pointer'
                      }}>
                        <input type="checkbox" defaultChecked />
                        İki faktörlü kimlik doğrulama
                      </label>
                    </div>
                    <div style={{marginBottom: '16px'}}>
                      <label style={{
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '12px', 
                        fontSize: '14px',
                        cursor: 'pointer'
                      }}>
                        <input type="checkbox" defaultChecked />
                        Oturum zaman aşımı (30 dk)
                      </label>
                    </div>
                    <div style={{marginBottom: '20px'}}>
                      <label style={{
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '12px', 
                        fontSize: '14px',
                        cursor: 'pointer'
                      }}>
                        <input type="checkbox" />
                        IP kısıtlaması
                      </label>
                    </div>
                    <button style={{
                      ...styles.button('danger'),
                      width: '100%',
                      justifyContent: 'center'
                    }}>
                      🔄 Şifreyi Sıfırla
                    </button>
                  </div>
                </div>

                {/* Kaydet Butonu */}
                <div style={{
                  marginTop: '40px',
                  padding: '32px',
                  backgroundColor: theme.success + '10',
                  borderRadius: '16px',
                  border: `2px solid ${theme.success}30`,
                  textAlign: 'center'
                }}>
                  <button style={{
                    ...styles.button('success'),
                    fontSize: '18px',
                    padding: '20px 48px',
                    borderRadius: '12px',
                    boxShadow: '0 8px 25px rgba(16, 185, 129, 0.3)'
                  }}>
                    💾 Tüm Ayarları Kaydet
                  </button>
                  <p style={{marginTop: '16px', fontSize: '14px', color: theme.textSecondary}}>
                    Değişiklikler kaydedildikten sonra sistem yeniden başlatılacak
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Analitik Tab */}
        {activeTab === 'analytics' && (
          <div>
            <div style={{
              display: 'grid',
              gap: '24px',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              marginBottom: '32px'
            }}>
              {/* Chat Trend Chart */}
              <div style={styles.tableContainer}>
                <div style={{padding: '24px', borderBottom: `2px solid ${theme.border}`}}>
                  <h4 style={{margin: 0, fontSize: '18px', fontWeight: '600'}}>📈 Chat Trendi (Son 7 Gün)</h4>
                </div>
                <div style={{padding: '24px'}}>
                  <div style={{display: 'flex', alignItems: 'end', gap: '8px', height: '200px'}}>
                    {[12, 18, 15, 22, 28, 25, 30].map((value, index) => (
                      <div key={index} style={{flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                        <div
                          style={{
                            backgroundColor: theme.primary,
                            width: '100%',
                            height: `${(value / 30) * 160}px`,
                            borderRadius: '4px 4px 0 0',
                            transition: 'all 0.3s ease',
                            marginBottom: '8px'
                          }}
                        />
                        <div style={{fontSize: '12px', color: theme.textSecondary}}>
                          {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'][index]}
                        </div>
                        <div style={{fontSize: '14px', fontWeight: '600', color: theme.text}}>
                          {value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Üye Başvuru Durumu */}
              <div style={styles.tableContainer}>
                <div style={{padding: '24px', borderBottom: `2px solid ${theme.border}`}}>
                  <h4 style={{margin: 0, fontSize: '18px', fontWeight: '600'}}>👥 Üye Başvuru Durumu</h4>
                </div>
                <div style={{padding: '24px'}}>
                  <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                    {[
                      { label: 'Onaylanan', value: 45, color: theme.success },
                      { label: 'Bekleyen', value: 23, color: theme.warning },
                      { label: 'Reddedilen', value: 8, color: theme.danger }
                    ].map((item, index) => (
                      <div key={index} style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                        <div style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          backgroundColor: item.color
                        }} />
                        <div style={{flex: 1, fontSize: '14px', fontWeight: '500'}}>{item.label}</div>
                        <div style={{fontSize: '16px', fontWeight: '700', color: item.color}}>{item.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Detaylı İstatistikler */}
            <div style={styles.tableContainer}>
              <div style={{padding: '24px', borderBottom: `2px solid ${theme.border}`}}>
                <h4 style={{margin: 0, fontSize: '18px', fontWeight: '600'}}>📊 Detaylı İstatistikler</h4>
              </div>
              <div style={{padding: '24px'}}>
                <div style={{
                  display: 'grid',
                  gap: '24px',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))'
                }}>
                  {[
                    { title: 'Ortalama Yanıt Süresi', value: '2.3 saniye', icon: '⚡', color: theme.success },
                    { title: 'En Aktif Saat', value: '14:00 - 16:00', icon: '🕐', color: theme.info },
                    { title: 'Toplam Mesaj', value: '1,247', icon: '💬', color: theme.primary },
                    { title: 'Kullanıcı Memnuniyeti', value: '%94.2', icon: '😊', color: theme.success },
                    { title: 'En Çok Sorulan', value: 'Üyelik Bilgileri', icon: '❓', color: theme.warning },
                    { title: 'Sistem Uptime', value: '%99.8', icon: '🟢', color: theme.success }
                  ].map((stat, index) => (
                    <div key={index} style={{
                      backgroundColor: darkMode ? '#374151' : '#f9fafb',
                      padding: '20px',
                      borderRadius: '12px',
                      border: `1px solid ${theme.border}`,
                      textAlign: 'center'
                    }}>
                      <div style={{fontSize: '32px', marginBottom: '8px'}}>{stat.icon}</div>
                      <div style={{fontSize: '24px', fontWeight: '700', color: stat.color, marginBottom: '4px'}}>
                        {stat.value}
                      </div>
                      <div style={{fontSize: '14px', color: theme.textSecondary}}>
                        {stat.title}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={
          modalContent === 'chatFilters' ? 'Gelişmiş Chat Filtreleri' :
          modalContent === 'bulkActions' ? 'Toplu İşlemler' :
          'Modal'
        }
      >
        {modalContent === 'chatFilters' && (
          <div style={{display: 'grid', gap: '16px'}}>
            <div>
              <label style={{display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600'}}>
                Tarih Aralığı
              </label>
              <div style={{display: 'flex', gap: '12px'}}>
                <input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={(e) => setFilters({...filters, startDate: e.target.value})}
                  style={styles.searchInput}
                />
                <input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={(e) => setFilters({...filters, endDate: e.target.value})}
                  style={styles.searchInput}
                />
              </div>
            </div>
            <div style={{display: 'flex', gap: '12px', marginTop: '20px'}}>
              <button
                onClick={() => {
                  setFilters({});
                  setShowModal(false);
                }}
                style={styles.button('secondary')}
              >
                Temizle
              </button>
              <button
                onClick={() => setShowModal(false)}
                style={styles.button('primary')}
              >
                Uygula
              </button>
            </div>
          </div>
        )}
        
        {modalContent === 'bulkActions' && (
          <div style={{display: 'grid', gap: '16px'}}>
            <p style={{margin: 0, color: theme.textSecondary}}>
              {selectedItems.length} öğe seçildi
            </p>
            <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
              <button style={styles.button('success')}>
                ✅ Seçilenleri Onayla
              </button>
              <button style={styles.button('danger')}>
                ❌ Seçilenleri Reddet
              </button>
              <button style={styles.button('info')}>
                📧 Email Gönder
              </button>
              <button style={styles.button('warning')}>
                📥 Seçilenleri Dışa Aktar
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        
        @media (max-width: 768px) {
          .dashboard-grid {
            grid-template-columns: 1fr !important;
          }
          
          .search-bar {
            flex-direction: column !important;
          }
          
          .search-input {
            min-width: auto !important;
          }
          
          .table-container {
            overflow-x: auto;
          }
          
          .tab-nav {
            overflow-x: auto;
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          
          .tab-nav::-webkit-scrollbar {
            display: none;
          }
        }
        
        @media (max-width: 480px) {
          .main {
            padding: 16px !important;
          }
          
          .header {
            padding: 16px !important;
          }
          
          .title {
            font-size: 20px !important;
          }
        }
      `}</style>
    </div>
  );
}

export default AdminPanel;

