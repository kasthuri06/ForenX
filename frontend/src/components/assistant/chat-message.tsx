'use client';

import { Bot, User, BookOpen } from 'lucide-react';
import { formatConfidence } from '@/lib/utils';
import type { ChatSource } from '@/types';

interface Props {
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
  confidence?: number;
  timestamp: Date;
}

export function ChatMessageBubble({ role, content, sources, confidence, timestamp }: Props) {
  const isUser = role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0 mt-1">
          <Bot className="w-4 h-4 text-white" />
        </div>
      )}

      <div className={`max-w-[80%] flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-1.5`}>
        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
          isUser ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-muted rounded-tl-sm'
        }`}>
          {content}
        </div>

        {!isUser && confidence !== undefined && (
          <p className="text-xs text-muted-foreground px-1">
            Confidence: {formatConfidence(confidence)}
          </p>
        )}

        {!isUser && sources && sources.length > 0 && (
          <div className="w-full space-y-1">
            <p className="text-xs font-medium text-muted-foreground px-1">Evidence sources:</p>
            {sources.map((src, i) => (
              <div key={i} className="flex items-start gap-1.5 p-2 bg-indigo-500/5 border border-indigo-500/10 rounded-lg text-xs">
                <BookOpen className="w-3 h-3 text-indigo-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">{src.document_name}</p>
                  <p className="text-muted-foreground line-clamp-2">{src.relevant_excerpt}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground px-1">
          {timestamp.toLocaleTimeString()}
        </p>
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center flex-shrink-0 mt-1">
          <User className="w-4 h-4 text-white" />
        </div>
      )}
    </div>
  );
}
