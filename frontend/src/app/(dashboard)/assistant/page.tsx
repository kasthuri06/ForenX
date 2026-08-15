'use client';

import { Suspense, useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, AlertTriangle, BookOpen, Loader2, MessageSquare } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/api';
import { formatConfidence, formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { ChatResponse, ChatSource } from '@/types';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
  confidence?: number;
  timestamp: Date;
}

const SUGGESTED_QUESTIONS = [
  'What is the cause of death based on the autopsy?',
  'What are the key forensic findings in this case?',
  'Summarize the timeline of events',
  'What anomalies have been detected?',
  'What is the estimated time of death?',
  'What are the toxicology findings?',
  'What are the investigative recommendations?',
];

export default function AssistantPage() {
  return (
    <Suspense fallback={
      <DashboardLayout title="AI Investigation Assistant">
        <div className="flex items-center justify-center h-64 text-muted-foreground">Loading…</div>
      </DashboardLayout>
    }>
      <AssistantPageInner />
    </Suspense>
  );
}

function AssistantPageInner() {
  const searchParams = useSearchParams();
  const [caseId, setCaseId] = useState(searchParams.get('case') || '');
  const [sessionId] = useState(() => uuidv4());
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: cases } = useQuery({ queryKey: ['cases-dropdown'], queryFn: () => apiClient.listCases({ page_size: 100 }) });

  const sendMutation = useMutation({
    mutationFn: (msg: string) => apiClient.sendChatMessage(caseId, msg, sessionId),
    onSuccess: (data: ChatResponse) => {
      setMessages(prev => [...prev, {
        id: uuidv4(),
        role: 'assistant',
        content: data.response,
        sources: data.sources,
        confidence: data.confidence,
        timestamp: new Date(data.timestamp),
      }]);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to get response');
      setMessages(prev => prev.filter(m => m.id !== 'loading'));
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || !caseId) return;

    const userMsg: Message = { id: uuidv4(), role: 'user', content: msg, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    sendMutation.mutate(msg);
  };

  return (
    <DashboardLayout title="AI Investigation Assistant">
      <div className="flex flex-col h-[calc(100vh-10rem)] gap-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">AI Investigation Assistant</h2>
            <p className="text-muted-foreground text-sm">Ask questions about your case — answers based only on uploaded evidence</p>
          </div>
          <Select value={caseId} onValueChange={v => { setCaseId(v); setMessages([]); }}>
            <SelectTrigger className="w-full sm:w-80">
              <SelectValue placeholder="Select a case..." />
            </SelectTrigger>
            <SelectContent>
              {cases?.cases.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.case_number} — {c.title.slice(0, 35)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Disclaimer */}
        <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-400">
            This assistant answers <strong>only</strong> from uploaded case evidence. It will not hallucinate or invent information. All responses include source citations and confidence scores.
          </p>
        </div>

        {!caseId ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="w-16 h-16 mx-auto opacity-20 mb-4" />
              <p>Select a case to start investigating</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 gap-4 overflow-hidden min-h-0">
            {/* Chat Area */}
            <div className="flex-1 flex flex-col min-w-0">
              <ScrollArea className="flex-1 border rounded-lg bg-background">
                <div className="p-4 space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <Bot className="w-12 h-12 mx-auto opacity-20 mb-3" />
                      <p className="text-sm font-medium">ForenX Assistant Ready</p>
                      <p className="text-xs mt-1">Ask any question about the case evidence</p>
                      <div className="flex flex-wrap gap-2 justify-center mt-4">
                        {SUGGESTED_QUESTIONS.slice(0, 3).map(q => (
                          <button
                            key={q}
                            onClick={() => handleSend(q)}
                            className="text-xs px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 transition-colors"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <>
                      <AnimatePresence>
                        {messages.map(msg => (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            {msg.role === 'assistant' && (
                              <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0 mt-1">
                                <Bot className="w-4 h-4 text-white" />
                              </div>
                            )}

                            <div className={`max-w-[80%] space-y-2 ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                              <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                                msg.role === 'user'
                                  ? 'bg-indigo-600 text-white rounded-tr-sm'
                                  : 'bg-muted rounded-tl-sm'
                              }`}>
                                {msg.content}
                              </div>

                              {msg.role === 'assistant' && (
                                <div className="space-y-1 w-full">
                                  {msg.confidence !== undefined && (
                                    <p className="text-xs text-muted-foreground">
                                      Confidence: {formatConfidence(msg.confidence)}
                                    </p>
                                  )}
                                  {msg.sources && msg.sources.length > 0 && (
                                    <div className="space-y-1">
                                      <p className="text-xs font-medium text-muted-foreground">Sources cited:</p>
                                      {msg.sources.map((src, i) => (
                                        <div key={i} className="flex items-start gap-1.5 p-2 bg-indigo-500/5 border border-indigo-500/10 rounded-lg">
                                          <BookOpen className="w-3 h-3 text-indigo-400 flex-shrink-0 mt-0.5" />
                                          <div>
                                            <p className="text-xs font-medium">{src.document_name}</p>
                                            <p className="text-xs text-muted-foreground line-clamp-2">{src.relevant_excerpt}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}

                              <p className="text-xs text-muted-foreground">{msg.timestamp.toLocaleTimeString()}</p>
                            </div>

                            {msg.role === 'user' && (
                              <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center flex-shrink-0 mt-1">
                                <User className="w-4 h-4 text-white" />
                              </div>
                            )}
                          </motion.div>
                        ))}
                      </AnimatePresence>

                      {sendMutation.isPending && (
                        <div className="flex gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0">
                            <Bot className="w-4 h-4 text-white" />
                          </div>
                          <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-muted flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                            <span className="text-sm text-muted-foreground">Analyzing case evidence...</span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  <div ref={bottomRef} />
                </div>
              </ScrollArea>

              {/* Input */}
              <div className="flex gap-2 mt-3">
                <Input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder="Ask about this case..."
                  className="flex-1"
                  disabled={sendMutation.isPending}
                />
                <Button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || sendMutation.isPending}
                  className="bg-indigo-600 hover:bg-indigo-700"
                  size="icon"
                >
                  {sendMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {/* Suggested Questions Sidebar */}
            <div className="w-56 flex-shrink-0 hidden lg:block">
              <Card className="h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground uppercase tracking-wide">Suggested Questions</CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-0 space-y-2">
                  {SUGGESTED_QUESTIONS.map(q => (
                    <button
                      key={q}
                      onClick={() => handleSend(q)}
                      disabled={sendMutation.isPending}
                      className="w-full text-left text-xs px-3 py-2 rounded-lg bg-muted/50 hover:bg-indigo-500/10 hover:text-indigo-400 transition-colors border border-transparent hover:border-indigo-500/20 disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
