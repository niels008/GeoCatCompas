'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import ReactMarkdown from 'react-markdown';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  User,
  Mail,
  Tag,
  Calendar,
  MessageSquare,
  Sparkles,
  RefreshCw,
  ChevronRight,
  ArrowLeft,
  ThumbsUp,
  AlertTriangle,
  Lightbulb,
  CheckCircle,
  Clock,
} from 'lucide-react';

interface Ticket {
  id: string;
  externalId?: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  customerName?: string;
  customerEmail?: string;
  category?: string;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  aiResponses: TicketResponse[];
}

interface TicketResponse {
  id: string;
  type: string;
  content: string;
  confidence?: number;
  isUsed: boolean;
  createdAt: Date;
}

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const ticketId = params.id as string;

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'chat'>('info');

  // Chat state
  const [chatMessages, setChatMessages] = useState<
    Array<{ role: 'user' | 'assistant'; content: string; codeCitations?: string[] }>
  >([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadTicket();
  }, [ticketId]);

  // Auto-scroll chat to bottom when messages change
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, isChatLoading]);

  const loadTicket = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/tickets/${ticketId}`);
      if (!response.ok) {
        throw new Error('Ticket not found');
      }
      const data = await response.json();
      setTicket(data);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load ticket',
      });
      router.push('/');
    } finally {
      setIsLoading(false);
    }
  };

  const sendChatMessage = async (message?: string) => {
    const raw = message !== undefined ? message : chatInput;
    if (!raw || !raw.trim() || !ticketId) return;

    const userMessage = raw.trim();
    setChatMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const response = await fetch(`/api/tickets/${ticketId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          history: chatMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await response.json();

      if (data.success) {
        setChatMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.response, codeCitations: data.codeContextUsed },
        ]);
        // Refresh ticket to get new AI responses
        loadTicket();
      } else {
        throw new Error(data.error || 'Failed to send message');
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Chat Error',
        description: error instanceof Error ? error.message : 'Failed to send message',
      });
    } finally {
      setIsChatLoading(false);
    }
  };

  const markResponseUsed = async (responseId: string) => {
    try {
      const response = await fetch(`/api/tickets/${ticketId}/responses/${responseId}/use`, {
        method: 'POST',
      });

      if (response.ok) {
        toast({
          title: 'Response marked as used',
          description: 'Thank you for your feedback!',
        });
        loadTicket();
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to mark response as used',
      });
    }
  };

  const updateTicketStatus = async (status: string) => {
    try {
      const response = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        const updatedTicket = await response.json();
        setTicket(updatedTicket);
        toast({
          title: 'Status updated',
          description: `Ticket marked as ${status}`,
        });
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update ticket status',
      });
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'destructive';
      case 'high':
        return 'default';
      case 'medium':
        return 'secondary';
      case 'low':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'secondary';
      case 'in_progress':
        return 'default';
      case 'resolved':
        return 'outline';
      case 'closed':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-12 w-12 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading ticket details...</p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-16 w-16 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-semibold mb-2">Ticket not found</h2>
          <p className="text-muted-foreground mb-6">
            The ticket you're looking for doesn't exist or has been removed.
          </p>
          <Button onClick={() => router.push('/')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Tickets
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="font-bold text-lg">Ticket Details</h1>
              <p className="text-xs text-muted-foreground">
                View ticket information and chat with AI
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Label
                htmlFor="status-select"
                className="hidden sm:block text-xs uppercase text-muted-foreground font-semibold"
              >
                Status
              </Label>
              <Select value={ticket.status} onValueChange={updateTicketStatus}>
                <SelectTrigger id="status-select" className="w-[140px] h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Side by Side Layout */}
      <main className="flex-1">
        <div className="w-full px-4 lg:px-6 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column - Ticket Info (70%) */}
            <div className="lg:col-span-8 space-y-6">
              <div className="space-y-6 pr-4 pb-6">
                {/* Ticket Summary Card */}
                <Card className="p-6">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">{ticket.subject}</h2>
                      <div className="flex items-center gap-2">
                        <Badge variant={getPriorityColor(ticket.priority)}>{ticket.priority}</Badge>
                        <Badge variant={getStatusColor(ticket.status)}>
                          {ticket.status.replace('_', ' ')}
                        </Badge>
                        {ticket.category && (
                          <Badge variant="outline" className="flex items-center gap-1">
                            <Tag className="h-3 w-3" />
                            {ticket.category}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        <span>Created {new Date(ticket.createdAt).toLocaleDateString()}</span>
                      </div>
                      {ticket.resolvedAt && (
                        <div className="flex items-center gap-1 text-green-600 font-medium">
                          <CheckCircle className="h-4 w-4" />
                          <span>Resolved {new Date(ticket.resolvedAt).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {ticket.customerName && (
                      <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                        <div className="bg-primary/10 p-2 rounded-full text-primary">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase font-bold text-muted-foreground">
                            Customer
                          </p>
                          <p className="font-medium text-sm">{ticket.customerName}</p>
                        </div>
                      </div>
                    )}
                    {ticket.customerEmail && (
                      <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                        <div className="bg-primary/10 p-2 rounded-full text-primary">
                          <Mail className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase font-bold text-muted-foreground">
                            Email
                          </p>
                          <p className="font-medium text-sm truncate max-w-[200px]">
                            {ticket.customerEmail}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </Card>

                {/* Description Card */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    Issue Description
                  </h3>
                  <div className="bg-muted/10 p-4 rounded-xl border">
                    <div className="text-sm prose prose-sm max-w-none dark:prose-invert">
                      <ReactMarkdown
                        components={{
                          a: ({ node, ...props }) => (
                            <a
                              {...props}
                              className="text-primary underline font-medium hover:text-primary/80 break-all transition-colors"
                              target="_blank"
                              rel="noopener noreferrer"
                            />
                          ),
                          p: ({ children }) => (
                            <p className="mb-4 last:mb-0 leading-relaxed">{children}</p>
                          ),
                          strong: ({ children }) => (
                            <span className="font-bold text-foreground">{children}</span>
                          ),
                          code: ({ children }) => (
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">
                              {children}
                            </code>
                          ),
                        }}
                      >
                        {
                          ticket.description
                            .replace(/<br\s*\/?>/gi, '\n')
                            .replace(/<p[^>]*>/gi, '')
                            .replace(/<\/p>/gi, '\n\n')
                            .replace(
                              /<a\s+(?:[^>]*?\s+)?href="([^"]*)"[^>]*>(.*?)<\/a>/gi,
                              '[$2]($1)',
                            )
                            .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
                            .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
                            .replace(/<[^>]*>/g, '') // Strip remaining tags
                        }
                      </ReactMarkdown>
                    </div>
                  </div>
                </Card>

                {/* Examples and AI History */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2 px-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    AI Insights & Examples
                  </h3>

                  <div className="grid grid-cols-1 gap-4">
                    {/* Example Resolution Case */}
                    <div className="p-5 rounded-xl bg-yellow-50/50 border border-yellow-200">
                      <div className="flex items-center gap-2 mb-3">
                        <AlertTriangle className="h-4 w-4 text-yellow-600" />
                        <h4 className="text-sm font-bold text-yellow-900 uppercase tracking-tight">
                          Resolution Blueprint: Shared Issue Pattern
                        </h4>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="space-y-2">
                          <p>
                            <span className="font-bold">Pattern:</span> PDF generation memory drift
                          </p>
                          <p>
                            <span className="font-bold">Root Cause:</span> Concurrency spikes in
                            headless browser workers
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="font-bold">Recommended Mitigation:</p>
                          <ul className="list-disc list-inside space-y-0.5 text-yellow-800">
                            <li>Implement worker recycling</li>
                            <li>Queue intensive batch requests</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Past AI Responses */}
                    {ticket.aiResponses && ticket.aiResponses.length > 0 ? (
                      ticket.aiResponses.map((response) => (
                        <Card
                          key={response.id}
                          className={`p-4 border-l-4 ${
                            response.isUsed
                              ? 'border-l-green-500 bg-green-50/10'
                              : 'border-l-primary'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-[10px] uppercase">
                                {response.type}
                              </Badge>
                              {response.confidence && (
                                <span className="text-[11px] text-muted-foreground font-medium">
                                  {Math.round(response.confidence * 100)}% Match
                                </span>
                              )}
                            </div>
                            {response.isUsed && (
                              <Badge className="bg-green-500 hover:bg-green-500 text-[10px]">
                                Applied
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm text-foreground/90 leading-relaxed mb-1">
                            <ReactMarkdown
                              components={{
                                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                ul: ({ children }) => (
                                  <ul className="list-disc ml-4 mb-2 space-y-1">{children}</ul>
                                ),
                                ol: ({ children }) => (
                                  <ol className="list-decimal ml-4 mb-2 space-y-1">{children}</ol>
                                ),
                                li: ({ children }) => (
                                  <li className="marker:text-primary">{children}</li>
                                ),
                                strong: ({ children }) => (
                                  <span className="font-bold text-primary">{children}</span>
                                ),
                                code: ({ children }) => (
                                  <code className="bg-muted px-1 rounded text-xs">{children}</code>
                                ),
                              }}
                            >
                              {response.content}
                            </ReactMarkdown>
                          </div>
                          {!response.isUsed && response.type !== 'chat' && (
                            <Button
                              onClick={() => markResponseUsed(response.id)}
                              variant="link"
                              size="sm"
                              className="h-auto p-0 mt-2 text-xs"
                            >
                              Mark as Applied to Solution
                            </Button>
                          )}
                        </Card>
                      ))
                    ) : (
                      <div className="p-8 text-center border-2 border-dashed rounded-xl grayscale opacity-50">
                        <Sparkles className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-xs text-muted-foreground">
                          Detailed findings will appear here during session
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - AI Chat (30%) - STICKY */}
            <div className="lg:col-span-4 sticky top-20 h-[calc(100vh-100px)] flex flex-col bg-muted/10 rounded-2xl border overflow-hidden shadow-sm">
              <div className="p-4 border-b bg-background flex items-center justify-between shadow-sm z-10">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                  <h3 className="font-bold text-sm">GeoCat Compass Assistant</h3>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  Context Aware
                </Badge>
              </div>

              <div className="flex-1 relative min-h-0">
                <ScrollArea className="h-full w-full">
                  <div ref={chatScrollRef} className="p-4 space-y-4">
                    {chatMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
                        <div className="p-3 bg-primary/5 rounded-full">
                          <MessageSquare className="h-6 w-6 text-primary/50" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium">How can I help with this ticket?</p>
                          <p className="text-[11px] text-muted-foreground px-4">
                            I have full access to current ticket data and our resolution knowledge
                            base.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2 justify-center px-4">
                          {['Analyze cause', 'Similar issues?', 'Suggested reply'].map((t) => (
                            <Button
                              key={t}
                              variant="outline"
                              size="sm"
                              className="text-[11px] h-7 px-3"
                              onClick={() => sendChatMessage(t)}
                            >
                              {t}
                            </Button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      chatMessages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl p-3 text-sm ${
                              msg.role === 'user'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-background border shadow-sm text-foreground'
                            }`}
                          >
                            {msg.role === 'user' ? (
                              <p className="leading-relaxed">{msg.content}</p>
                            ) : (
                              <div className="max-w-none">
                                <ReactMarkdown
                                  components={{
                                    p: ({ children }) => (
                                      <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>
                                    ),
                                    ul: ({ children }) => (
                                      <ul className="list-disc ml-4 mb-2 space-y-1">{children}</ul>
                                    ),
                                    ol: ({ children }) => (
                                      <ol className="list-decimal ml-4 mb-2 space-y-1">
                                        {children}
                                      </ol>
                                    ),
                                    li: ({ children }) => (
                                      <li className="marker:text-primary">{children}</li>
                                    ),
                                    strong: ({ children }) => (
                                      <span className="font-bold text-primary">{children}</span>
                                    ),
                                    code: ({ children }) => (
                                      <code className="bg-muted px-1 rounded text-xs">
                                        {children}
                                      </code>
                                    ),
                                  }}
                                >
                                  {msg.content}
                                </ReactMarkdown>

                                {msg.codeCitations && msg.codeCitations.length > 0 && (
                                  <div className="mt-3 pt-3 border-t border-border/50">
                                    <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase mb-2 flex items-center gap-1">
                                      <Sparkles className="h-3 w-3" />
                                      Referenced Source Code
                                    </p>
                                    <div className="flex flex-wrap gap-1">
                                      {Array.from(new Set(msg.codeCitations)).map((citation, i) => (
                                        <Badge
                                          key={i}
                                          variant="secondary"
                                          className="text-[10px] font-mono bg-primary/5 text-primary-foreground/80 border-primary/20"
                                        >
                                          {citation.split('/').pop() || citation}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                            <p
                              className={`text-[9px] mt-1.5 opacity-60 ${msg.role === 'user' ? 'text-right' : ''}`}
                            >
                              {new Date().toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                    {isChatLoading && (
                      <div className="flex justify-start">
                        <div className="max-w-[85%] rounded-2xl p-3 bg-background border shadow-sm">
                          <div className="flex gap-1 items-center h-4">
                            <span className="w-1 h-1 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                            <span className="w-1 h-1 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                            <span className="w-1 h-1 bg-primary rounded-full animate-bounce"></span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>

              <div className="p-4 bg-background border-t">
                <div className="relative">
                  <Input
                    placeholder="Ask GeoCat Compass..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendChatMessage();
                      }
                    }}
                    disabled={isChatLoading}
                    className="pr-12 h-11 text-sm rounded-xl focus-visible:ring-primary shadow-sm"
                  />
                  <Button
                    onClick={() => sendChatMessage()}
                    disabled={!chatInput.trim() || isChatLoading}
                    size="icon"
                    className="absolute right-1.5 top-1.5 h-8 w-8 rounded-lg"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2 text-center">
                  AI relies on current Odoo knowledge base and ticket history.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
