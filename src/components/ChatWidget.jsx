import React, { useState, useEffect, useRef } from 'react';
import DOMPurify from 'dompurify';
import './ChatWidget.css';
import namliLogo from '../assets/namlichatbot.png';

// URL'leri otomatik linke çevir
const autoLinkUrls = (text) => {
  if (!text) return '';
  // Eğer metin zaten HTML anchor içeriyorsa, linkleme yapma (dağılmayı önle)
  if (/<a\s/i.test(text)) {
    return text;
  }
  
  return text
    // \n'leri <br/> yap
    .replace(/\n/g, '<br/>')
    // www.site.com formatını linkle
    .replace(/www\.[\w.-]+\.[a-z]{2,}/gi, (match) => 
      `<a href="https://${match}" target="_blank" rel="noopener noreferrer nofollow" style="color: #2563eb; text-decoration: underline;">${match}</a>`
    )
    // site.com.tr formatını linkle (www olmadan)
    .replace(/(?<!\/\/|www\.)[\w-]+\.(?:com|org|net|edu|gov|tr|de|co\.uk|io|me)(?:\.tr)?(?:\/\S*)?/gi, (match) => 
      `<a href="https://${match}" target="_blank" rel="noopener noreferrer nofollow" style="color: #2563eb; text-decoration: underline;">${match}</a>`
    )
    // https:// veya http:// linklerini linkle
    .replace(/(https?:\/\/[\w.-]+(?:\.[\w.-]+)+[\w\-\._~:\/?#[\]@!\$&'\(\)\*\+,;=.]*)/gi, (match) => 
      `<a href="${match}" target="_blank" rel="noopener noreferrer nofollow" style="color: #2563eb; text-decoration: underline;">${match}</a>`
    );
};

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentStep, setCurrentStep] = useState('welcome');
  const [userProfile, setUserProfile] = useState({});
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const [chatHistory, setChatHistory] = useState([]); // {role, content}
  const [errorMsg, setErrorMsg] = useState('');

  const API_BASE = (import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
                   (typeof window !== 'undefined' && window.__AYS_API_BASE) ||
                   'https://namlichatbackend.onrender.com';

  const renderHtml = (text) => {
    const linked = autoLinkUrls(text);
    const sanitized = DOMPurify.sanitize(linked, {
      ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'br', 'ul', 'ol', 'li', 'p', 'span'],
      ALLOWED_ATTR: ['href', 'target', 'style', 'rel']
    });
    return { __html: sanitized };
  };

  // İlk mesajları ayarla
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setTimeout(() => {
        setMessages([
          {
            id: 1,
            sender: 'bot',
            text: 'Merhaba! Namlı Turizm AI Asistanınız olarak size nasıl yardımcı olabilirim? 🚌✈️',
            timestamp: new Date(),
            type: 'welcome'
          }
        ]);
      }, 500);
    }
  }, [isOpen]);

  // Mesajları otomatik scroll
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Voice-to-text setup
  useEffect(() => {
    if ('webkitSpeechRecognition' in window) {
      const recognition = new window.webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'tr-TR';
      
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };
      
      recognition.onerror = () => {
        setIsListening(false);
      };
      
      recognition.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current = recognition;
    }
  }, []);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const newMessage = {
      id: Date.now(),
      sender: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newMessage]);
    const currentInput = input;
    setInput('');
    setIsTyping(true);
    setErrorMsg('');

    // Güncel chatHistory'yi oluştur
    const updatedHistory = [...chatHistory, { role: 'user', content: currentInput }];
    setChatHistory(updatedHistory);

    try {
      const response = await fetch(`${API_BASE}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: currentInput, history: updatedHistory.slice(-6) }),
      });
      const data = await response.json();
      
      // AI yanıtından metin + suggestions'ı ayır
      let answer = data.answer;
      let suggestions = [];
      const suggestionsMatch = answer.match(/suggestions:\s*\[(.*?)\]/);
      if (suggestionsMatch) {
        suggestions = JSON.parse(`[${suggestionsMatch[1]}]`);
        answer = answer.replace(suggestionsMatch[0], '').trim();
      }
      
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'bot',
        text: answer,
        timestamp: new Date(),
        suggestions
      }]);
      
      // Assistant cevabını da history'ye ekle
      setChatHistory([...updatedHistory, { role: 'assistant', content: answer }]);
      
    } catch (e) {
      setErrorMsg('Bağlantı hatası oluştu. Lütfen daha sonra tekrar deneyiniz.');
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'bot',
        text: 'Şu anda bir hata oluştu, lütfen tekrar deneyin.',
        timestamp: new Date(),
      }]);
    }
    setIsTyping(false);
  };

  const generateBotResponse = (userInput) => {
    const responses = {
      default: "Size yardımcı olmak için buradayım. Daha spesifik bir soru sorabilir misiniz?",
      tour: "50'den fazla tur programımız var! Hangi bölgeye tur arıyorsunuz?",
      service: "Öğrenci servisi, personel servisi, VIP transfer hizmetlerimiz mevcut. Hangisi hakkında bilgi istersiniz?",
      contact: "İletişim bilgilerimiz: Tel: 0258 263 33 77, E-posta: seyahat@namliturizm.com"
    };

    let responseText = responses.default;
    
    if (userInput.toLowerCase().includes('tur') || userInput.toLowerCase().includes('gezi')) {
      responseText = responses.tour;
    } else if (userInput.toLowerCase().includes('servis') || userInput.toLowerCase().includes('transfer')) {
      responseText = responses.service;
    } else if (userInput.toLowerCase().includes('iletişim') || userInput.toLowerCase().includes('telefon')) {
      responseText = responses.contact;
    }

    return {
      id: Date.now(),
      sender: 'bot',
      text: responseText,
      timestamp: new Date(),
      suggestions: ['Turlar', 'Servis Hizmetleri', 'İletişim']
    };
  };

  const handleSuggestionClick = (suggestion) => {
    setInput(suggestion);
    sendMessage();
  };

  const clearChat = () => {
    setMessages([]);
    setChatHistory([]);
    setErrorMsg('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('tr-TR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const MemberCard = ({ member }) => (
    <div className="member-card">
      <div className="member-header">
        <div className="member-logo">
          <img src="/api/placeholder/40/40" alt="Logo" />
        </div>
        <div className="member-info">
          <h4>{member.name}</h4>
          <p className="member-slogan">{member.slogan}</p>
        </div>
      </div>
      <div className="member-details">
        <span className="member-location">📍 {member.location}</span>
        <span className="member-sector">🏢 {member.sector}</span>
      </div>
      <div className="member-actions">
        <button className="contact-btn">📞 İletişim Kur</button>
        <button className="calendar-btn">📅 Randevu Al</button>
      </div>
    </div>
  );

  const TypingIndicator = () => (
    <div className="typing-indicator">
      <div className="typing-dots">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <span className="typing-text">Yazıyor...</span>
    </div>
  );

  return (
    <>
      {/* Chat Button (sadece kapalıyken göster) */}
      {!isOpen && (
        <div className="chat-button" onClick={() => setIsOpen(true)} aria-label="Namlı Turizm AI Asistanı" title="Namlı Turizm AI Asistanı">
          {/* Kreatif kulaklıklı asistan ikonu */}
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style={{flexShrink: 0}}>
            {/* Gradient tanımları */}
            <defs>
              <linearGradient id="headphoneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="white" stopOpacity="1"/>
                <stop offset="100%" stopColor="white" stopOpacity="0.7"/>
              </linearGradient>
            </defs>
            
            {/* Ana kulaklık bandı - modern curved tasarım */}
            <path d="M4 12C4 7 7.5 3 12 3s8 4 8 9" stroke="url(#headphoneGrad)" strokeWidth="2" strokeLinecap="round" fill="none"/>
            
            {/* Sol kulaklık - 3D efektli */}
            <rect x="2" y="11" width="5" height="8" rx="2.5" fill="white" opacity="0.9"/>
            <rect x="2.5" y="11.5" width="4" height="7" rx="2" fill="rgba(255,255,255,0.3)"/>
            
            {/* Sağ kulaklık - 3D efektli */}
            <rect x="17" y="11" width="5" height="8" rx="2.5" fill="white" opacity="0.9"/>
            <rect x="17.5" y="11.5" width="4" height="7" rx="2" fill="rgba(255,255,255,0.3)"/>
            
            {/* Mikrofon kolu */}
            <path d="M7 15C7 15 9 17 11 17" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
            <circle cx="11.5" cy="17" r="1.5" fill="white"/>
            
            {/* Ses dalgaları - animasyonlu */}
            <path d="M14 14.5c0.5 0 1-0.5 1-1s-0.5-1-1-1" stroke="white" strokeWidth="1" strokeLinecap="round" opacity="0.6">
              <animate attributeName="opacity" values="0;0.6;0" dur="2s" repeatCount="indefinite"/>
            </path>
            <path d="M15.5 16c1 0 2-1 2-2s-1-2-2-2" stroke="white" strokeWidth="1" strokeLinecap="round" opacity="0.4">
              <animate attributeName="opacity" values="0;0.4;0" dur="2s" begin="0.5s" repeatCount="indefinite"/>
            </path>
            
            {/* Merkez AI göstergesi - parlayan */}
            <circle cx="12" cy="9" r="2" fill="white" opacity="0.3">
              <animate attributeName="opacity" values="0.3;0.8;0.3" dur="2s" repeatCount="indefinite"/>
            </circle>
            <circle cx="12" cy="9" r="1" fill="white"/>
          </svg>
          <span className="chat-label">Namlı Turizm AI Asistanı</span>
        </div>
      )}

      {/* Chat Widget */}
      {isOpen && (
        <div className="chat-widget">
          <div className="chat-header">
            <div className="assistant-info">
              <div className="assistant-avatar">
                <img src={namliLogo} alt="Namlı Turizm Asistanı" />
              </div>
              <div className="assistant-details">
                <h3>Namlı Turizm Asistanı</h3>
                <span className="status">Çevrimiçi</span>
              </div>
            </div>
            <div className="header-actions">
              <button className="icon-btn" aria-label="Sohbeti temizle" title="Sohbeti temizle" onClick={clearChat}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M3 6h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M8 6v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
              <button className="close-btn" aria-label="Kapat" onClick={() => setIsOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          </div>

          <div className="chat-messages">
            {chatHistory.length === 0 && (
              <div className="suggestions">
                <button className="suggestion-btn" onClick={() => handleSuggestionClick('Turlarınız hakkında bilgi alabilir miyim?')}>🗺️ Turlar</button>
                <button className="suggestion-btn" onClick={() => handleSuggestionClick('Öğrenci servisi hakkında bilgi')}>🚌 Servis</button>
                <button className="suggestion-btn" onClick={() => handleSuggestionClick('Havalimanı transferi yapıyor musunuz?')}>✈️ Transfer</button>
                <button className="suggestion-btn" onClick={() => handleSuggestionClick('Araç kiralama fiyatları')}>🚗 Araç Kiralama</button>
                <button className="suggestion-btn" onClick={() => handleSuggestionClick('İletişim bilgileri')}>📞 İletişim</button>
              </div>
            )}
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.sender}`}>
                {message.sender === 'bot' && (
                  <div className="message-avatar">
                    <img src={namliLogo} alt="Bot" />
                  </div>
                )}
                <div className="message-content">
                  <div className="message-bubble">
                    <div dangerouslySetInnerHTML={renderHtml(message.text)} />
                    {message.suggestions && (
                      <div className="suggestions">
                        {message.suggestions.map((suggestion, index) => (
                          <button 
                            key={index}
                            className="suggestion-btn"
                            onClick={() => handleSuggestionClick(suggestion)}
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="message-time">{formatTime(message.timestamp)}</span>
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="message bot">
                <div className="message-avatar">
                  <img src={namliLogo} alt="Bot" />
                </div>
                <div className="message-content">
                  <TypingIndicator />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {errorMsg && (
            <div className="info-bar error" role="alert">
              {errorMsg}
            </div>
          )}

          <div className="info-bar" aria-live="polite">
            Bu sohbet Namlı Turizm tarafından kayıt altına alınabilir. KVKK metnine web sitemizden ulaşabilirsiniz.
          </div>

          <div className="chat-input">
            <div className="input-container">
              <button 
                className={`voice-btn ${isListening ? 'listening' : ''}`}
                onClick={startListening}
                disabled={isListening}
                aria-label="Sesle yaz"
              >
                🎤
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Mesajınızı yazın..."
                className="message-input"
                aria-label="Mesajınızı yazın"
              />
              <button 
                className="send-btn"
                onClick={sendMessage}
                disabled={isTyping || !input.trim()}
                aria-label="Gönder"
              >
                📤
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatWidget;

