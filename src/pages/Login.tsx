import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Car, Lock, Mail, ShieldAlert, ArrowRight, Loader2, KeyRound } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('parhadmrh@gmail.com')
  const [password, setPassword] = useState('Skip@Pass')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Recuperação de senha
  const [isForgotOpen, setIsForgotOpen] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('parhadmrh@gmail.com')
  const [isForgotSubmitting, setIsForgotSubmitting] = useState(false)

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsForgotSubmitting(true)
    try {
      await pb.collection('users').requestPasswordReset(forgotEmail)
      toast.success('Instruções de redefinição enviadas para o e-mail!')
      setIsForgotOpen(false)
    } catch {
      toast.info(
        'Caso o envio de e-mail não esteja configurado no servidor SMTP, contate o administrador do sistema para redefinir as credenciais diretamente no Skip Cloud.',
        { duration: 7000 },
      )
      setIsForgotOpen(false)
    } finally {
      setIsForgotSubmitting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email, password)
      toast.success('Login realizado com sucesso!')
      navigate('/')
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Falha ao autenticar. Verifique e-mail e senha.'
      setError(msg.includes('400') ? 'E-mail ou senha incorretos.' : msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-700 text-white shadow-lg shadow-blue-700/20">
            <Car className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AutoLocadora Gestão
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sistema Profissional de Gestão de Locação de Veículos
          </p>
        </div>

        <Card className="border-slate-200/80 shadow-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl">Acessar o sistema</CardTitle>
            <CardDescription>
              Entre com suas credenciais para gerenciar frota, contratos e financeiro
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <ShieldAlert className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">E-mail corporativo</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="nome@empresa.com"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Senha de acesso</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email)
                      setIsForgotOpen(true)
                    }}
                    className="text-xs text-blue-700 hover:underline font-medium"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Entrando no sistema...
                    </>
                  ) : (
                    <>
                      Acessar painel
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 text-center space-y-1">
              <p>Credenciais iniciais do administrador configuradas:</p>
              <p className="font-mono text-slate-700 dark:text-slate-300 font-semibold">
                parhadmrh@gmail.com / Skip@Pass
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Perfis de acesso: Administrador, Financeiro e Operacional
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Modal de Recuperação de Senha */}
        <Dialog open={isForgotOpen} onOpenChange={setIsForgotOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-blue-700" />
                Recuperação de Senha
              </DialogTitle>
              <DialogDescription>
                Informe seu e-mail cadastrado. Um link de redefinição seguro será emitido pelo
                sistema de autenticação.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleForgotPassword} className="space-y-4 py-2">
              <div className="space-y-1">
                <Label htmlFor="resetEmail">E-mail cadastrado</Label>
                <Input
                  id="resetEmail"
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="seu-email@empresa.com"
                />
              </div>

              <div className="p-3 bg-blue-50 dark:bg-slate-800/60 rounded-lg text-xs text-blue-900 dark:text-blue-200 space-y-1">
                <p className="font-semibold">Informação de Acesso:</p>
                <p>
                  Por política de segurança, o acesso é restrito e concedido por convite do
                  administrador (parhadmrh@gmail.com). Em caso de indisponibilidade de SMTP, a senha
                  pode ser redefinida pelo painel administrativo.
                </p>
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setIsForgotOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isForgotSubmitting}
                  className="bg-blue-700 hover:bg-blue-800 text-white"
                >
                  {isForgotSubmitting ? 'Enviando...' : 'Solicitar redefinição'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
