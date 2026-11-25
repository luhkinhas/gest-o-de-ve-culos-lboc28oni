import React, { useState } from 'react'
import { Settings, Shield, User, Bell, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/context/AuthContext'
import { toast } from 'sonner'

export default function SettingsPage() {
  const { user } = useAuth()
  const [companyName, setCompanyName] = useState('AutoLocadora Gestão de Frota Ltda')
  const [cnpj, setCnpj] = useState('12.345.678/0001-90')
  const [phone, setPhone] = useState('(11) 98765-4321')
  const [email, setEmail] = useState('contato@autolocadora.com.br')

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    toast.success('Configurações da empresa salvas com sucesso!')
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-blue-700" />
          Configurações do Sistema
        </h1>
        <p className="text-sm text-slate-500">
          Dados da empresa emissora, contas bancárias e parâmetros operacionais
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Dados da Empresa Locadora</CardTitle>
            <CardDescription>
              Informações impressas em contratos de locação, recibos e laudos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="companyName">Razão Social / Nome Fantasia</Label>
                  <Input
                    id="companyName"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cnpj">CNPJ</Label>
                  <Input id="cnpj" value={cnpj} onChange={(e) => setCnpj(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="phone">Telefone / WhatsApp Comercial</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">E-mail de Contato</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button type="submit" className="bg-blue-700 hover:bg-blue-800 text-white">
                  Salvar Alterações
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-700" />
              Usuário Atual
            </CardTitle>
            <CardDescription>Perfil e permissões ativas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div>
              <span className="text-slate-500 block">Nome do Operador</span>
              <span className="font-semibold text-sm">{user?.name || 'Administrador Geral'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">E-mail de Login</span>
              <span className="font-mono">{user?.email || 'parhadmrh@gmail.com'}</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-1">Nível de Acesso</span>
              <Badge className="capitalize bg-blue-700">{user?.role || 'administrador'}</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
