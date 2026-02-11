'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import {
  Search,
  Plus,
  MessageSquare,
  Database,
  Play,
  CheckCircle,
  AlertCircle,
  Clock,
  User,
  Mail,
  Tag,
  ChevronRight,
  RefreshCw,
  Sparkles,
  ThumbsUp,
  Lightbulb,
  AlertTriangle,
  X,
  Cloud,
  BookOpen
} from 'lucide-react'

interface Ticket {
  id: string
  externalId?: string
  subject: string
  description: string
  status: string
  priority: string
  customerName?: string
  customerEmail?: string
  category?: string
  createdAt: Date
  updatedAt: Date
  resolvedAt?: Date
  aiResponses: TicketResponse[]
}

interface TicketResponse {
  id: string
  type: string
  content: string
  confidence?: number
  isUsed: boolean
  createdAt: Date
}

interface OdooConfig {
  id: string
  name: string
  url: string
  db: string
  username: string
  isActive: boolean
  lastSync: Date | null
  messages?: any[]
}

export default function SupportTicketApp() {
  const router = useRouter()
  const { toast } = useToast()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [isGeneratingAI, setIsGeneratingAI] = useState(false)

  // Filters
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  // SQL Import state
  const [dbType, setDbType] = useState<'mysql' | 'postgresql'>('mysql')
  const [dbHost, setDbHost] = useState('')
  const [dbPort, setDbPort] = useState('3306')
  const [dbName, setDbName] = useState('')
  const [dbUsername, setDbUsername] = useState('')
  const [dbPassword, setDbPassword] = useState('')
  const [sqlQuery, setSqlQuery] = useState('')
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)

  // Odoo state
  const [odooConfigs, setOdooConfigs] = useState<OdooConfig[]>([])
  const [isOdooDialogOpen, setIsOdooDialogOpen] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [odooUrl, setOdooUrl] = useState('')
  const [odooDb, setOdooDb] = useState('')
  const [odooUsername, setOdooUsername] = useState('')
  const [odooPassword, setOdooPassword] = useState('')
  const [odooConfigName, setOdooConfigName] = useState('')

  // Knowledge browser state
  const [isKnowledgeOpen, setIsKnowledgeOpen] = useState(false)
  const [knowledgeMessages, setKnowledgeMessages] = useState<any[]>([])
  const [isSolving, setIsSolving] = useState(false)

  useEffect(() => {
    loadTickets()
    loadOdooConfigs()
  }, [statusFilter, priorityFilter, categoryFilter])

  const loadTickets = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        priority: priorityFilter,
        category: categoryFilter,
        limit: '100'
      })

      const response = await fetch(`/api/tickets?${params}`)
      const data = await response.json()
      console.log('Loaded tickets:', data.tickets)
      setTickets(data.tickets || [])
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load tickets'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadOdooConfigs = async () => {
    try {
      const response = await fetch('/api/odoo')
      const data = await response.json()
      setOdooConfigs(data)
    } catch (error) {
      console.error('Failed to load Odoo configs:', error)
    }
  }

  const createOdooConfig = async () => {
    if (!odooUrl || !odooDb || !odooUsername || !odooPassword) {
      toast({
        variant: 'destructive',
        title: 'Missing Required Fields',
        description: 'Please fill in all Odoo connection details.'
      })
      return
    }

    try {
      const response = await fetch('/api/odoo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: odooUrl,
          db: odooDb,
          username: odooUsername,
          password: odooPassword,
          name: odooConfigName || 'Production'
        })
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'Odoo Connected Successfully',
          description: 'Configuration saved and tested.'
        })
        setOdooUrl('')
        setOdooDb('')
        setOdooUsername('')
        setOdooPassword('')
        setOdooConfigName('')
        setIsOdooDialogOpen(false)
        loadOdooConfigs()
      } else {
        throw new Error(data.error || 'Failed to connect to Odoo')
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Connection Failed',
        description: error instanceof Error ? error.message : 'Failed to connect to Odoo'
      })
    }
  }

  const syncOdooMessages = async (configId: string) => {
    setIsSyncing(true)
    try {
      const response = await fetch('/api/odoo/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          configId,
          options: {
            days: 30,
            messageTypes: ['email', 'comment', 'notification'],
            limit: 1000
          }
        })
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'Sync Completed',
          description: `Imported ${data.imported} new messages, updated ${data.updated}.`
        })
        loadOdooConfigs()
      } else {
        throw new Error(data.error || 'Failed to sync Odoo messages')
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Sync Failed',
        description: error instanceof Error ? error.message : 'Failed to sync Odoo messages'
      })
    } finally {
      setIsSyncing(false)
    }
  }

  const importTickets = async () => {
    if (!dbHost || !dbName || !dbUsername || !sqlQuery) {
      toast({
        variant: 'destructive',
        title: 'Missing Required Fields',
        description: 'Please fill in all database connection details and SQL query.'
      })
      return
    }

    setIsImporting(true)

    try {
      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dbType,
          host: dbHost,
          port: dbPort,
          database: dbName,
          username: dbUsername,
          password: dbPassword,
          sqlQuery
        })
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'Tickets Imported Successfully',
          description: `Imported ${data.imported} tickets.`
        })
        setIsImportDialogOpen(false)
        loadTickets()
      } else {
        throw new Error(data.error || 'Failed to import tickets')
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Import Failed',
        description: error instanceof Error ? error.message : 'Failed to import tickets'
      })
    } finally {
      setIsImporting(false)
    }
  }

  const generateAISuggestions = async (ticketId: string) => {
    setIsGeneratingAI(true)
    try {
      const response = await fetch(`/api/tickets/${ticketId}/ai-suggestions`, {
        method: 'POST'
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'AI Suggestions Generated',
          description: 'Successfully generated analysis, suggestions, and solutions.'
        })
        loadTickets()
        if (selectedTicket?.id === ticketId) {
          setSelectedTicket(prev => ({
            ...prev!,
            aiResponses: [...data.responses, ...(prev?.aiResponses || [])]
          }))
        }
      } else {
        throw new Error(data.error || 'Failed to generate AI suggestions')
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'AI Generation Failed',
        description: error instanceof Error ? error.message : 'Failed to generate AI suggestions'
      })
    } finally {
      setIsGeneratingAI(false)
    }
  }

  const updateTicketStatus = async (ticketId: string, status: string, priority?: string) => {
    try {
      const response = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, priority })
      })

      const updatedTicket = await response.json()

      setTickets(prev =>
        prev.map(t => t.id === ticketId ? updatedTicket : t)
      )

      if (selectedTicket?.id === ticketId) {
        setSelectedTicket(updatedTicket)
      }

      toast({
        title: 'Ticket Updated',
        description: `Status changed to ${status}${priority ? `, priority to ${priority}` : ''}`
      })
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update ticket'
      })
    }
  }

  const markResponseUsed = async (responseId: string) => {
    try {
      await fetch(`/api/ticket-responses/${responseId}/use`, {
        method: 'PATCH'
      })

      if (selectedTicket) {
        setSelectedTicket({
          ...selectedTicket,
          aiResponses: selectedTicket.aiResponses.map(r =>
            r.id === responseId ? { ...r, isUsed: true } : r
          )
        })
      }

      toast({
        title: 'Response Marked as Used',
        description: 'This response has been marked as used.'
      })
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to mark response as used'
      })
    }
  }

  const loadKnowledge = async () => {
    try {
      const response = await fetch('/api/knowledge?limit=100')
      const data = await response.json()
      setKnowledgeMessages(data.messages || [])
    } catch (error) {
      console.error('Failed to load knowledge:', error)
    }
  }

  const solveTicket = async (ticketId: string) => {
    setIsSolving(true)
    try {
      const response = await fetch(`/api/tickets/${ticketId}/solve`, {
        method: 'POST'
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'Solution Generated',
          description: `Used ${data.knowledgeUsed} knowledge base entries.`
        })
        loadTickets()
        if (selectedTicket?.id === ticketId) {
          setSelectedTicket(prev => ({
            ...prev!,
            aiResponses: [...prev!.aiResponses, data.solution]
          }))
        }
      } else {
        throw new Error(data.error || 'Failed to solve ticket')
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Solution Failed',
        description: error instanceof Error ? error.message : 'Failed to solve ticket'
      })
    } finally {
      setIsSolving(false)
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'destructive'
      case 'high': return 'default'
      case 'medium': return 'secondary'
      case 'low': return 'outline'
      default: return 'secondary'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'secondary'
      case 'in_progress': return 'default'
      case 'resolved': return 'outline'
      case 'closed': return 'outline'
      default: return 'secondary'
    }
  }

  const filteredTickets = tickets.filter(ticket => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        ticket.subject.toLowerCase().includes(query) ||
        ticket.description.toLowerCase().includes(query) ||
        ticket.customerName?.toLowerCase().includes(query) ||
        ticket.customerEmail?.toLowerCase().includes(query)
      )
    }
    return true
  })

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Support Ticket AI</h1>
              <p className="text-xs text-muted-foreground">AI-powered ticket management</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => {
              loadKnowledge()
              setIsKnowledgeOpen(true)
            }} className="gap-2">
              <BookOpen className="h-4 w-4" />
              Knowledge Base
            </Button>
            <Dialog open={isOdooDialogOpen} onOpenChange={setIsOdooDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Cloud className="h-4 w-4" />
                  Configure Odoo
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Configure Odoo Connection</DialogTitle>
                  <DialogDescription>
                    Connect to your Odoo instance to use messages as AI knowledge base.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="odoo-url">Odoo URL</Label>
                      <Input
                        id="odoo-url"
                        placeholder="https://your-odoo-instance.com"
                        value={odooUrl}
                        onChange={(e) => setOdooUrl(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="odoo-db">Database Name</Label>
                      <Input
                        id="odoo-db"
                        placeholder="your_database"
                        value={odooDb}
                        onChange={(e) => setOdooDb(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="odoo-username">Username</Label>
                      <Input
                        id="odoo-username"
                        placeholder="admin"
                        value={odooUsername}
                        onChange={(e) => setOdooUsername(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="odoo-password">Password</Label>
                      <Input
                        id="odoo-password"
                        type="password"
                        placeholder="•••••••"
                        value={odooPassword}
                        onChange={(e) => setOdooPassword(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="odoo-name">Configuration Name</Label>
                    <Input
                      id="odoo-name"
                      placeholder="Production"
                      value={odooConfigName}
                      onChange={(e) => setOdooConfigName(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={createOdooConfig}
                      disabled={!odooUrl || !odooDb || !odooUsername || !odooPassword}
                      className="flex-1"
                    >
                      <Cloud className="h-4 w-4 mr-2" />
                      Connect to Odoo
                    </Button>
                  </div>

                  {odooConfigs.length > 0 && (
                    <div className="space-y-3">
                      <Label>Existing Connections</Label>
                      <div className="space-y-2">
                        {odooConfigs.map((config) => (
                          <div key={config.id} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex-1">
                              <div className="font-semibold">{config.name}</div>
                              <div className="text-sm text-muted-foreground">{config.url}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              {config.lastSync && (
                                <span className="text-xs text-muted-foreground">
                                  Synced: {new Date(config.lastSync).toLocaleDateString()}
                                </span>
                              )}
                              <Button
                                onClick={() => syncOdooMessages(config.id)}
                                disabled={isSyncing}
                                variant="outline"
                                size="sm"
                                className="gap-1"
                              >
                                {isSyncing ? (
                                  <RefreshCw className="h-3 w-3 animate-spin" />
                                ) : (
                                  <RefreshCw className="h-3 w-3" />
                                )}
                                Sync Messages
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            {/* Knowledge Base Dialog */}
            <Dialog open={isKnowledgeOpen} onOpenChange={setIsKnowledgeOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <BookOpen className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Knowledge Base</DialogTitle>
                  <DialogDescription>
                    Browse and search through imported Odoo messages and other knowledge.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex gap-2 items-center">
                    <div className="flex-1">
                      <Label>Search Messages</Label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search knowledge base..."
                          onChange={(e) => {
                            const query = e.target.value
                            if (query.length >= 2) {
                              const filtered = knowledgeMessages.filter(msg =>
                                (msg.body || '').toLowerCase().includes(query.toLowerCase()) ||
                                (msg.subject || '').toLowerCase().includes(query.toLowerCase())
                              )
                              setKnowledgeMessages(filtered)
                            } else {
                              loadKnowledge()
                            }
                          }}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <Button
                      onClick={loadKnowledge}
                      variant="outline"
                      size="icon"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>

                  {knowledgeMessages.length === 0 ? (
                    <div className="text-center py-12">
                      <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Knowledge Available</h3>
                      <p className="text-muted-foreground mb-6">
                        Sync messages from your Odoo instance to build your knowledge base.
                      </p>
                      {odooConfigs.length === 0 && (
                        <Button onClick={() => setIsOdooDialogOpen(true)}>
                          <Cloud className="h-4 w-4 mr-2" />
                          Configure Odoo
                        </Button>
                      )}
                    </div>
                  ) : (
                    <ScrollArea className="max-h-96">
                      <div className="space-y-3">
                        {knowledgeMessages.map((msg: any) => (
                          <Card key={msg.id}>
                            <CardHeader className="pb-3">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <CardTitle className="text-base">{msg.subject || 'No Subject'}</CardTitle>
                                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    {msg.author && (
                                      <span>By {msg.author}</span>
                                    )}
                                    <span>•</span>
                                    {new Date(msg.date).toLocaleDateString()}
                                  </div>
                                </div>
                                {msg.message_type && (
                                  <Badge variant="outline" className="capitalize">
                                    {msg.message_type}
                                  </Badge>
                                )}
                              </div>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-2">
                                <div className="text-sm">
                                  <Label className="text-xs text-muted-foreground">Author</Label>
                                  <p>{msg.author || 'Unknown'}</p>
                                </div>
                                <div className="text-sm">
                                  <Label className="text-xs text-muted-foreground">Date</Label>
                                  <p>{new Date(msg.date).toLocaleString()}</p>
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Content Preview</Label>
                                  <p className="text-sm border p-2 rounded bg-muted/5 leading-relaxed">
                                    {msg.body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 500)}
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Database className="h-4 w-4" />
                  Import from SQL
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Import Tickets from SQL Database</DialogTitle>
                  <DialogDescription>
                    Connect to your SQL database and import support tickets.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="db-type">Database Type</Label>
                      <Select value={dbType} onValueChange={(v: any) => {
                        setDbType(v)
                        setDbPort(v === 'mysql' ? '3306' : '5432')
                      }}>
                        <SelectTrigger id="db-type">
                          <SelectValue placeholder="Select database type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mysql">MySQL</SelectItem>
                          <SelectItem value="postgresql">PostgreSQL</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="db-port">Port</Label>
                      <Input
                        id="db-port"
                        value={dbPort}
                        onChange={(e) => setDbPort(e.target.value)}
                        placeholder="3306"
                      />
                    </div>
                    <div>
                      <Label htmlFor="db-host">Host</Label>
                      <Input
                        id="db-host"
                        value={dbHost}
                        onChange={(e) => setDbHost(e.target.value)}
                        placeholder="localhost"
                      />
                    </div>
                    <div>
                      <Label htmlFor="db-name">Database Name</Label>
                      <Input
                        id="db-name"
                        value={dbName}
                        onChange={(e) => setDbName(e.target.value)}
                        placeholder="support_db"
                      />
                    </div>
                    <div>
                      <Label htmlFor="db-username">Username</Label>
                      <Input
                        id="db-username"
                        value={dbUsername}
                        onChange={(e) => setDbUsername(e.target.value)}
                        placeholder="root"
                      />
                    </div>
                    <div>
                      <Label htmlFor="db-password">Password</Label>
                      <Input
                        id="db-password"
                        type="password"
                        value={dbPassword}
                        onChange={(e) => setDbPassword(e.target.value)}
                        placeholder="••••••"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="sql-query">SQL Query (SELECT only)</Label>
                    <Textarea
                      id="sql-query"
                      placeholder="SELECT id, subject, description, status, priority, customer_name, customer_email, category, created_at FROM tickets ORDER BY created_at DESC LIMIT 100;"
                      value={sqlQuery}
                      onChange={(e) => setSqlQuery(e.target.value)}
                      rows={4}
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={importTickets}
                      disabled={isImporting || !dbHost || !dbName || !dbUsername || !sqlQuery}
                      className="flex-1"
                    >
                      {isImporting ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Importing...
                        </>
                      ) : (
                        <>
                          <Database className="h-4 w-4 mr-2" />
                          Import Tickets
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Button
              onClick={loadTickets}
              variant="ghost"
              size="icon"
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Sidebar - Filters */}
        <aside className="w-72 border-r bg-muted/10 p-4 hidden lg:block">
          <div className="space-y-6">
            <div>
              <Label className="mb-2">Status</Label>
              <div className="space-y-2">
                {['all', 'open', 'in_progress', 'resolved', 'closed'].map(status => (
                  <div
                    key={status}
                    className={`p-2 rounded-lg cursor-pointer transition-colors ${statusFilter === status ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                      }`}
                    onClick={() => setStatusFilter(status)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="capitalize">{status.replace('_', ' ')}</span>
                      <Badge variant={statusFilter === status ? 'secondary' : 'outline'}>
                        {tickets.filter(t => t.status === status).length}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div>
              <Label className="mb-2">Priority</Label>
              <div className="space-y-2">
                {['all', 'urgent', 'high', 'medium', 'low'].map(priority => (
                  <div
                    key={priority}
                    className={`p-2 rounded-lg cursor-pointer transition-colors ${priorityFilter === priority ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                      }`}
                    onClick={() => setPriorityFilter(priority)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="capitalize">{priority}</span>
                      <Badge variant={priorityFilter === priority ? 'secondary' : 'outline'}>
                        {tickets.filter(t => t.priority === priority).length}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div>
              <Label className="mb-2">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tickets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Main Area - Ticket List */}
        <main className="flex-1 p-4 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="space-y-3">
              {isLoading ? (
                <div className="flex items-center justify-center h-64">
                  <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Tickets Found</h3>
                  <p className="text-muted-foreground mb-6">
                    {tickets.length === 0
                      ? 'Import tickets from your SQL database to get started.'
                      : 'Try adjusting your filters or search terms.'}
                  </p>
                  {tickets.length === 0 && (
                    <Button onClick={() => setIsImportDialogOpen(true)} className="gap-2">
                      <Database className="h-4 w-4" />
                      Import Tickets from SQL
                    </Button>
                  )}
                </div>
              ) : (
                filteredTickets.map((ticket) => (
                  <Card
                    key={ticket.id}
                    className="cursor-pointer hover:border-primary transition-colors"
                    onClick={() => router.push(`/tickets/${ticket.id}`)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold line-clamp-1">{ticket.subject}</h3>
                            <Badge variant={getPriorityColor(ticket.priority)} className="capitalize">
                              {ticket.priority}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {ticket.description.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Badge variant={getStatusColor(ticket.status)} className="capitalize whitespace-nowrap">
                            {ticket.status.replace('_', ' ')}
                          </Badge>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {new Date(ticket.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-4 text-muted-foreground">
                          {ticket.customerName && (
                            <div className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {ticket.customerName}
                            </div>
                          )}
                          {ticket.category && (
                            <div className="flex items-center gap-1">
                              <Tag className="h-3 w-3" />
                              {ticket.category}
                            </div>
                          )}
                          {ticket.aiResponses && ticket.aiResponses.length > 0 && (
                            <div className="flex items-center gap-1 text-primary">
                              <Sparkles className="h-3 w-3" />
                              {ticket.aiResponses.length} AI suggestions
                            </div>
                          )}
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </main>
      </div>

    </div>
  )
}
