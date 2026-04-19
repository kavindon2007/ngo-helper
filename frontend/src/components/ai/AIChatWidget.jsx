import { useState, useRef, useEffect } from 'react'
import { Brain, Send, Loader2, Bot, User, X, ChevronDown, Sparkles } from 'lucide-react'
import { aiService } from '@/services/api'
import { cn, formatRelativeTime } from '@/lib/utils'

export function AIChatWidget({ contextZone }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I'm your AI Disaster Coordinator. I have access to current zone data, volunteer status, and crisis memory. How can I help coordinate the response?`,
      ts: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend(e) {
    e?.preventDefault()
    if (!input.trim() || loading) return
    const userMsg = { role: 'user', content: input.trim(), ts: new Date() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await aiService.chat(userMsg.content, { zoneId: contextZone?.id, zoneName: contextZone?.name })
      setMessages(prev => [...prev, { role: 'assistant', content: res.response || res.message || JSON.stringify(res), ts: new Date() }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ AI service temporarily unavailable. Please ensure the backend is running and Gemini API key is configured. Error: ${err.message}`,
        ts: new Date(),
        error: true,
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* FAB button */}
      <button
        id="ai-chat-toggle"
        onClick={() => setOpen(v => !v)}
        className={cn(
          'fixed bottom-6 right-6 w-14 h-14 rounded-2xl shadow-lg transition-all duration-300 z-40',
          'flex items-center justify-center',
          open
            ? 'bg-white/10 border border-white/20 text-white'
            : 'bg-amber-500 text-navy-950 shadow-glow-amber hover:bg-amber-400 hover:scale-110'
        )}
        aria-label="Toggle AI assistant"
      >
        {open ? <X className="w-5 h-5" /> : <Brain className="w-6 h-6" />}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-6 w-[380px] max-w-[calc(100vw-48px)] glass-card z-40 flex flex-col shadow-2xl animate-slide-up">
          {/* Header */}
          <div className="flex items-center gap-3 p-4 border-b border-white/8">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">AI Crisis Coordinator</div>
              <div className="text-xs text-crisis-green flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-crisis-green inline-block" />
                Gemini powered · Online
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="ml-auto text-slate-500 hover:text-white transition-colors">
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {contextZone && (
            <div className="px-4 py-2 bg-amber-500/10 border-b border-white/8 text-xs text-amber-400">
              Context: {contextZone.name} zone
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-80">
            {messages.map((m, i) => (
              <div key={i} className={cn('flex gap-2', m.role === 'user' ? 'flex-row-reverse' : 'flex-row')}>
                <div className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs',
                  m.role === 'user' ? 'bg-amber-500 text-navy-950' : 'bg-white/10 text-slate-300'
                )}>
                  {m.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>
                <div className={cn(
                  'max-w-[80%] p-3 rounded-xl text-sm leading-relaxed',
                  m.role === 'user'
                    ? 'bg-amber-500/20 text-amber-100 rounded-tr-none'
                    : 'bg-white/5 text-slate-200 rounded-tl-none',
                  m.error && 'border border-crisis-red/30 bg-crisis-red/10 text-crisis-red'
                )}>
                  {m.content}
                  <div className="text-[10px] text-slate-500 mt-1">{formatRelativeTime(m.ts)}</div>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2 items-center">
                <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5 text-slate-300" />
                </div>
                <div className="bg-white/5 p-3 rounded-xl rounded-tl-none">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="flex gap-2 p-4 border-t border-white/8">
            <input
              id="ai-chat-input"
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about the crisis situation…"
              className="input-field flex-1 text-sm py-2"
              disabled={loading}
            />
            <button
              id="ai-chat-send"
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-primary px-3 py-2 text-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
