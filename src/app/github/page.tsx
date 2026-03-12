'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { RefreshCw, Github, Plus, AlertCircle, CheckCircle2, Clock, XCircle, Trash2, ArrowLeft } from "lucide-react"

interface GithubRepository {
    id: number
    url: string
    syncStatus: 'PENDING' | 'SYNCING' | 'COMPLETED' | 'FAILED'
    lastSyncedCommit?: string
    lastSyncTime?: string
}

export default function GithubSettingsPage() {
    const router = useRouter()
    const [repositories, setRepositories] = useState<GithubRepository[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isAdding, setIsAdding] = useState(false)
    const [newUrl, setNewUrl] = useState('')
    const [newPat, setNewPat] = useState('')
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        fetchRepositories()
        // Poll for status updates
        const interval = setInterval(fetchRepositories, 5000)
        return () => clearInterval(interval)
    }, [])

    const fetchRepositories = async () => {
        try {
            const response = await fetch('http://localhost:8080/api/github/repositories')
            if (response.ok) {
                const data = await response.json()
                setRepositories(data)
            }
        } catch (err) {
            console.error('Failed to fetch repositories:', err)
        } finally {
            setIsLoading(false)
        }
    }

    const handleAddRepository = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newUrl) return

        setIsAdding(true)
        setError(null)

        try {
            const response = await fetch('http://localhost:8080/api/github/repositories', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    url: newUrl,
                    personalAccessToken: newPat
                }),
            })

            if (!response.ok) {
                throw new Error('Failed to add repository')
            }

            setNewUrl('')
            setNewPat('')
            await fetchRepositories()
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred')
        } finally {
            setIsAdding(false)
        }
    }

    const handleSync = async (id: number) => {
        try {
            await fetch(`http://localhost:8080/api/github/repositories/${id}/sync`, {
                method: 'POST',
            })
            await fetchRepositories()
        } catch (err) {
            console.error('Failed to trigger sync:', err)
        }
    }

    const handleCancelSync = async (id: number) => {
        try {
            await fetch(`http://localhost:8080/api/github/repositories/${id}/cancel`, {
                method: 'POST',
            })
            await fetchRepositories()
        } catch (err) {
            console.error('Failed to cancel sync:', err)
        }
    }

    const handleDeleteRepository = async (id: number, url: string) => {
        if (!confirm(`Remove "${url}" from connected repositories?\n\nThis will delete the repository and any synced data.`)) return
        try {
            await fetch(`http://localhost:8080/api/github/repositories/${id}`, {
                method: 'DELETE',
            })
            await fetchRepositories()
        } catch (err) {
            console.error('Failed to delete repository:', err)
        }
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'COMPLETED':
                return <CheckCircle2 className="w-4 h-4 text-green-500" />
            case 'FAILED':
                return <AlertCircle className="w-4 h-4 text-red-500" />
            case 'SYNCING':
                return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />
            default:
                return <Clock className="w-4 h-4 text-gray-500" />
        }
    }

    return (
        <div className="container mx-auto p-6 max-w-5xl space-y-8">
            <div>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push('/')}
                    className="mb-4 -ml-2 gap-2 text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Home
                </Button>
                <h1 className="text-3xl font-bold tracking-tight">GitHub Integration</h1>
                <p className="text-muted-foreground mt-2">
                    Connect your GitHub repositories to provide code context for the AI Copilot.
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Github className="w-5 h-5" />
                        Add Repository
                    </CardTitle>
                    <CardDescription>
                        Add a public or private GitHub repository to index its code.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleAddRepository} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="url">Repository URL</Label>
                                <Input
                                    id="url"
                                    placeholder="https://github.com/owner/repo"
                                    value={newUrl}
                                    onChange={(e) => setNewUrl(e.target.value)}
                                    disabled={isAdding}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="pat">Personal Access Token (Optional)</Label>
                                <Input
                                    id="pat"
                                    type="password"
                                    placeholder="Required for private repositories"
                                    value={newPat}
                                    onChange={(e) => setNewPat(e.target.value)}
                                    disabled={isAdding}
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="text-sm text-red-500 flex items-center gap-2">
                                <AlertCircle className="w-4 h-4" />
                                {error}
                            </div>
                        )}

                        <Button type="submit" disabled={!newUrl || isAdding}>
                            {isAdding ? (
                                <>
                                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                    Adding...
                                </>
                            ) : (
                                <>
                                    <Plus className="w-4 h-4 mr-2" />
                                    Add Repository
                                </>
                            )}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Connected Repositories</CardTitle>
                    <CardDescription>
                        Manage and sync your connected repositories.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="text-center py-8 text-muted-foreground">Loading repositories...</div>
                    ) : repositories.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No repositories connected yet.
                        </div>
                    ) : (
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Repository</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Last Sync</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {repositories.map((repo) => (
                                        <TableRow key={repo.id}>
                                            <TableCell className="font-medium">{repo.url}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {getStatusIcon(repo.syncStatus)}
                                                    <span className="capitalize">{repo.syncStatus.toLowerCase()}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {repo.lastSyncTime
                                                    ? new Date(repo.lastSyncTime).toLocaleString()
                                                    : 'Never'
                                                }
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {repo.syncStatus === 'SYNCING' ? (
                                                        <Button
                                                            variant="destructive"
                                                            size="sm"
                                                            onClick={() => handleCancelSync(repo.id)}
                                                        >
                                                            <XCircle className="w-4 h-4 mr-2" />
                                                            Cancel
                                                        </Button>
                                                    ) : (
                                                        <>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleSync(repo.id)}
                                                            >
                                                                <RefreshCw className="w-4 h-4 mr-2" />
                                                                {repo.syncStatus === 'FAILED' || repo.syncStatus === 'PENDING' ? 'Try Again' : 'Sync'}
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                                                onClick={() => handleDeleteRepository(repo.id, repo.url)}
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
