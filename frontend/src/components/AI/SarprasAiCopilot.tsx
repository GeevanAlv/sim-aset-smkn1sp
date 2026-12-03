import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Button,
  Input,
  Avatar,
  Typography,
  Space,
  Tag,
  Tooltip,
} from 'antd';
import {
  RobotOutlined,
  SendOutlined,
  CloseOutlined,
  ThunderboltOutlined,
  ClearOutlined,
  HolderOutlined,
} from '@ant-design/icons';
import api from '../../api';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  time: string;
}

const DEFAULT_SUGGESTIONS = [
  'Berapa total nilai investasi aset?',
  'BHP apa yang stoknya menipis?',
  'Aset apa saja yang sedang rusak?',
  'Status peminjaman hari ini',
];

const SarprasAiCopilot: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Halo! Saya adalah **Sarpras AI Copilot** SMK Negeri 1 Simpang Pematang. Ada yang bisa saya bantu terkait data aset, stok bahan praktik, atau riwayat pemeliharaan hari ini?',
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);

  // Position states for dragging
  const [bubblePos, setBubblePos] = useState<{ x: number; y: number } | null>(null);
  const [chatPos, setChatPos] = useState<{ x: number; y: number } | null>(null);
  const [isDraggingBubble, setIsDraggingBubble] = useState<boolean>(false);
  const [isDraggingChat, setIsDraggingChat] = useState<boolean>(false);
  const [isMobileScreen, setIsMobileScreen] = useState<boolean>(() => typeof window !== 'undefined' && window.innerWidth < 640);

  const bubbleRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Default positions on mount / window resize
  useEffect(() => {
    const initPositions = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setIsMobileScreen(vw < 640);

      if (!bubblePos) {
        setBubblePos({ x: Math.max(16, vw - 76), y: Math.max(16, vh - 76) });
      }
      if (!chatPos) {
        const chatW = Math.min(380, vw - 32);
        const chatH = Math.min(540, vh - 48);
        setChatPos({ x: Math.max(16, vw - chatW - 24), y: Math.max(16, vh - chatH - 24) });
      }
    };

    initPositions();
    window.addEventListener('resize', initPositions);
    return () => window.removeEventListener('resize', initPositions);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // ── Drag Logic for Floating Bubble ──
  const handleBubblePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return; // only left click
    const startX = e.clientX;
    const startY = e.clientY;
    const startBubbleX = bubblePos ? bubblePos.x : window.innerWidth - 76;
    const startBubbleY = bubblePos ? bubblePos.y : window.innerHeight - 76;
    let hasMoved = false;

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;

      if (!hasMoved && Math.hypot(dx, dy) > 5) {
        hasMoved = true;
        setIsDraggingBubble(true);
      }

      if (hasMoved) {
        const bubbleWidth = bubbleRef.current?.offsetWidth || 52;
        const bubbleHeight = bubbleRef.current?.offsetHeight || 52;
        const maxX = window.innerWidth - bubbleWidth - 10;
        const maxY = window.innerHeight - bubbleHeight - 10;

        const nextX = Math.max(10, Math.min(maxX, startBubbleX + dx));
        const nextY = Math.max(10, Math.min(maxY, startBubbleY + dy));
        setBubblePos({ x: nextX, y: nextY });
      }
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      setTimeout(() => setIsDraggingBubble(false), 50);

      if (!hasMoved) {
        // Simple click without drag -> open chat window
        setIsOpen(true);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // ── Drag Logic for Chat Window Header ──
  const handleChatHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore if clicking action buttons in header
    if ((e.target as HTMLElement).closest('button')) return;
    if (e.button !== 0) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const startChatX = chatPos ? chatPos.x : window.innerWidth - 400;
    const startChatY = chatPos ? chatPos.y : window.innerHeight - 560;

    setIsDraggingChat(true);

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;

      const chatWidth = chatRef.current?.offsetWidth || 380;
      const chatHeight = chatRef.current?.offsetHeight || 540;
      const maxX = window.innerWidth - chatWidth - 10;
      const maxY = window.innerHeight - chatHeight - 10;

      const nextX = Math.max(10, Math.min(maxX, startChatX + dx));
      const nextY = Math.max(10, Math.min(maxY, startChatY + dy));
      setChatPos({ x: nextX, y: nextY });
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      setIsDraggingChat(false);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const res = await api.post('/api/ai/copilot-chat', {
        message: text,
      });

      if (res.data?.success) {
        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: res.data.reply,
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, aiMsg]);

        if (res.data.suggestions && res.data.suggestions.length > 0) {
          setSuggestions(res.data.suggestions);
        }
      } else {
        throw new Error('Gagal memproses pesan');
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        text: 'Maaf, terjadi gangguan saat menghubungi server AI. Pastikan backend aktif.',
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: 'Percakapan telah dibersihkan. Silakan tanyakan hal lain seputar sarana dan prasarana SMKN 1 Simpang Pematang.',
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setSuggestions(DEFAULT_SUGGESTIONS);
  };

  // Simple Markdown-like renderer for bold and bullet points
  const renderFormattedText = (raw: string) => {
    const lines = raw.split('\n');
    return lines.map((line, idx) => {
      if (line.startsWith('* ') || line.startsWith('- ')) {
        const content = line.substring(2);
        return (
          <div key={idx} style={{ display: 'flex', gap: 6, margin: '2px 0 2px 8px' }}>
            <span style={{ color: '#2563eb' }}>•</span>
            <span>{renderInlineBold(content)}</span>
          </div>
        );
      }

      return (
        <div key={idx} style={{ margin: line ? '2px 0' : '6px 0' }}>
          {renderInlineBold(line)}
        </div>
      );
    });
  };

  const renderInlineBold = (str: string) => {
    const parts = str.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <>
      {/* ── Keyframe Animation untuk Hover Glow yang Halus & Estetik ── */}
      <style>{`
        .ai-copilot-bubble {
          transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.25s ease;
        }
        .ai-copilot-bubble:hover {
          transform: translateY(-2px) scale(1.05);
          box-shadow: 0 16px 32px -4px rgba(15, 23, 42, 0.4), 0 0 20px rgba(168, 85, 247, 0.25), inset 0 1px 1px rgba(255, 255, 255, 0.35) !important;
          border-color: rgba(255, 255, 255, 0.35) !important;
        }
        .ai-copilot-bubble:active {
          transform: scale(0.96);
        }
      `}</style>

      {/* ── Floating Action Bubble (Estetik, Minimalis & Elegan ala Modern Tech) ── */}
      {!isOpen && (
        <Tooltip title="Sarpras AI Copilot (Klik untuk chat / Tahan & seret untuk geser)" placement="left">
          <div
            ref={bubbleRef}
            className="ai-copilot-bubble"
            onPointerDown={handleBubblePointerDown}
            style={{
              position: 'fixed',
              left: bubblePos ? `${bubblePos.x}px` : undefined,
              top: bubblePos ? `${bubblePos.y}px` : undefined,
              right: bubblePos ? undefined : (isMobileScreen ? 14 : 24),
              bottom: bubblePos ? undefined : (isMobileScreen ? 72 : 24),
              width: 50,
              height: 50,
              borderRadius: '50%',
              zIndex: 9999,
              cursor: isDraggingBubble ? 'grabbing' : 'grab',
              userSelect: 'none',
              touchAction: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              // Obsidian Glass Finish yang mewah dan kontras di semua background
              background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              boxShadow: isDraggingBubble
                ? '0 20px 40px -4px rgba(15, 23, 42, 0.5), 0 0 25px rgba(147, 197, 253, 0.3)'
                : '0 10px 25px -3px rgba(15, 23, 42, 0.35), 0 4px 6px -2px rgba(15, 23, 42, 0.15), inset 0 1px 1px 0 rgba(255, 255, 255, 0.25)',
              transform: isDraggingBubble ? 'scale(1.08)' : undefined,
            }}
          >
            {/* Elegant Mathematical AI Starburst SVG (Simetris, Halus & Bersih) */}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
              <defs>
                <linearGradient id="aiStarburstGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#93c5fd" />
                  <stop offset="50%" stopColor="#c084fc" />
                  <stop offset="100%" stopColor="#f472b6" />
                </linearGradient>
              </defs>
              <path
                d="M12 2C12 7.52285 7.52285 12 2 12C7.52285 12 12 16.4771 12 22C12 16.4771 16.4771 12 22 12C16.4771 12 12 7.52285 12 2Z"
                fill="url(#aiStarburstGrad)"
              />
            </svg>

            {/* Subtle Active Status Dot */}
            <span
              style={{
                position: 'absolute',
                top: 3,
                right: 3,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#10b981',
                border: '1.5px solid #0f172a',
                boxShadow: '0 0 6px #10b981',
              }}
            />
          </div>
        </Tooltip>
      )}

      {/* ── Chat Window Panel (Bottom Sheet di HP, Floating Window di Desktop) ── */}
      {isOpen && (
        <div
          ref={chatRef}
          style={{
            position: 'fixed',
            left: isMobileScreen ? 0 : (chatPos ? `${chatPos.x}px` : undefined),
            top: isMobileScreen ? 'auto' : (chatPos ? `${chatPos.y}px` : undefined),
            right: isMobileScreen ? 0 : (chatPos ? undefined : 28),
            bottom: 0,
            width: isMobileScreen ? '100vw' : 380,
            maxWidth: '100vw',
            height: isMobileScreen ? '85vh' : 540,
            maxHeight: isMobileScreen ? '85vh' : 'calc(100vh - 30px)',
            background: '#ffffff',
            borderRadius: isMobileScreen ? '20px 20px 0 0' : 16,
            boxShadow: isMobileScreen
              ? '0 -10px 40px rgba(0,0,0,0.25)'
              : (isDraggingChat ? '0 24px 50px rgba(0,0,0,0.28)' : '0 20px 40px rgba(0,0,0,0.18)'),
            display: 'flex',
            flexDirection: 'column',
            zIndex: 9999,
            overflow: 'hidden',
            border: isMobileScreen ? 'none' : '1px solid #e2e8f0',
            borderTop: isMobileScreen ? '1px solid #e2e8f0' : undefined,
            transition: isMobileScreen ? 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)' : (isDraggingChat ? 'box-shadow 0.2s' : 'box-shadow 0.2s'),
          }}
        >
          {/* Header - Drag Handle di Desktop / Sheet Pull Bar di HP */}
          <div
            onPointerDown={!isMobileScreen ? handleChatHeaderPointerDown : undefined}
            title={!isMobileScreen ? "Tahan dan seret header ini untuk memindahkan jendela chat" : undefined}
            style={{
              background: '#0f172a',
              color: '#ffffff',
              padding: isMobileScreen ? '10px 16px 12px 16px' : '12px 16px',
              display: 'flex',
              flexDirection: 'column',
              cursor: isMobileScreen ? 'default' : (isDraggingChat ? 'grabbing' : 'grab'),
              userSelect: 'none',
              touchAction: 'none',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {/* Mobile Sheet Pull Bar Indicator */}
            {isMobileScreen && (
              <div
                style={{
                  width: 38,
                  height: 4,
                  borderRadius: 2,
                  background: 'rgba(255,255,255,0.25)',
                  margin: '0 auto 8px auto',
                }}
              />
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {!isMobileScreen && <HolderOutlined style={{ fontSize: 13, opacity: 0.45 }} />}
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <defs>
                      <linearGradient id="aiHeaderGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#93c5fd" />
                        <stop offset="50%" stopColor="#c084fc" />
                        <stop offset="100%" stopColor="#f472b6" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M12 2C12 7.52285 7.52285 12 2 12C7.52285 12 12 16.4771 12 22C12 16.4771 16.4771 12 22 12C16.4771 12 12 7.52285 12 2Z"
                      fill="url(#aiHeaderGrad)"
                    />
                  </svg>
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, letterSpacing: '0.2px' }}>Sarpras AI Copilot</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                    <span
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        background: '#10b981',
                        display: 'inline-block',
                        boxShadow: '0 0 5px #10b981',
                      }}
                    />
                    Online • SMKN 1 Simpang Pematang
                  </div>
                </div>
              </div>

              <Space size={4}>
                <Tooltip title="Bersihkan riwayat percakapan">
                  <Button
                    type="text"
                    size="small"
                    icon={<ClearOutlined style={{ color: '#ffffff', opacity: 0.85 }} />}
                    onClick={handleClearChat}
                  />
                </Tooltip>
                <Tooltip title="Tutup jendela chat">
                  <Button
                    type="text"
                    size="small"
                    icon={<CloseOutlined style={{ color: '#ffffff' }} />}
                    onClick={() => setIsOpen(false)}
                  />
                </Tooltip>
              </Space>
            </div>
          </div>

          {/* Message List */}
          <div
            style={{
              flex: 1,
              padding: 16,
              overflowY: 'auto',
              background: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {messages.map((m) => {
              const isAi = m.sender === 'ai';
              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isAi ? 'flex-start' : 'flex-end',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '85%',
                      padding: '10px 14px',
                      borderRadius: isAi ? '14px 14px 14px 4px' : '14px 14px 4px 14px',
                      background: isAi ? '#ffffff' : '#1a3a6b',
                      color: isAi ? '#1e293b' : '#ffffff',
                      fontSize: 13,
                      lineHeight: 1.5,
                      boxShadow: isAi
                        ? '0 2px 6px rgba(0,0,0,0.05)'
                        : '0 2px 6px rgba(26, 58, 107, 0.25)',
                      border: isAi ? '1px solid #f1f5f9' : 'none',
                    }}
                  >
                    {renderFormattedText(m.text)}
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      color: '#94a3b8',
                      marginTop: 3,
                      padding: '0 4px',
                    }}
                  >
                    {m.time}
                  </span>
                </div>
              );
            })}

            {isLoading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                <Avatar size={24} icon={<RobotOutlined />} style={{ background: '#2563eb' }} />
                <div
                  style={{
                    background: '#ffffff',
                    padding: '8px 12px',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#64748b',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
                  }}
                >
                  AI sedang membaca database...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          {suggestions.length > 0 && !isLoading && (
            <div
              style={{
                padding: '6px 12px',
                background: '#f1f5f9',
                display: 'flex',
                gap: 6,
                overflowX: 'auto',
                whiteSpace: 'nowrap',
              }}
            >
              {suggestions.map((sug, sIdx) => (
                <Tag
                  key={sIdx}
                  onClick={() => handleSendMessage(sug)}
                  style={{
                    cursor: 'pointer',
                    borderRadius: 12,
                    padding: '2px 8px',
                    fontSize: 11,
                    background: '#ffffff',
                    borderColor: '#cbd5e1',
                    color: '#334155',
                  }}
                >
                  {sug}
                </Tag>
              ))}
            </div>
          )}

          {/* Input Box */}
          <div
            style={{
              padding: 12,
              background: '#ffffff',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <Input
              placeholder="Tanyakan aset, stok BHP, atau perbaikan..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onPressEnter={() => handleSendMessage()}
              disabled={isLoading}
              style={{ borderRadius: 20 }}
            />
            <Button
              type="primary"
              shape="circle"
              icon={<SendOutlined />}
              onClick={() => handleSendMessage()}
              loading={isLoading}
              style={{
                background: '#1a3a6b',
                borderColor: '#1a3a6b',
                flexShrink: 0,
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default SarprasAiCopilot;
