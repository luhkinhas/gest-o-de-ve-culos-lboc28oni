import React, { useEffect, useState, useTransition } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Users,
  Plus,
  Search,
  Filter,
  FileText,
  DollarSign,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Edit2,
  ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { fleetApi } from '@/services/fleet'
import { formatCurrencyBRL, formatDateBR, formatCPF, formatPhone } from '@/lib/formatters'
import type { Client, Contract, Fine, SecurityDeposit } from '@/types/fleet'
import { toast } from 'sonner'

export default function ClientsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [clients, setClients] = useState<Client[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [fines, setFines] = useState<Fine[]>([])
  const [deposits, setDeposits] = useState<SecurityDeposit[]>([])

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('todos')

  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Form State
  const [formData, setFormData] = useState({
    full_name: '',
    cpf: '',
    rg: '',
    cnh: '',
    cnh_expiry: '',
    phone: '',
    email: '',
    address: '',
    references_notes: '',
    notes: '',
    status: 'ativo' as Client['status'],
  })

  const loadAll = async () => {
    try {
      const [c, ctr, fn, dep] = await Promise.all([
        fleetApi.listClients(),
        fleetApi.listContracts(),
        fleetApi.listFines(),
        fleetApi.listSecurityDeposits(),
      ])
      startTransition(() => {
        setClients(c)
        setContracts(ctr)
        setFines(fn)
        setDeposits(dep)
      })

      const paramId = searchParams.get('id')
      if (paramId) {
        const found = c.find((item) => item.id === paramId)
        if (found) setSelectedClient(found)
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar clientes.')
    }
  }

  useEffect(() => {
    document.title = 'Clientes | Gestão de Locação de Veículos'
    loadAll()
  }, [])

  const filteredClients = clients.filter((c) => {
    const term = search.toLowerCase()
    const matchesSearch =
      c.full_name.toLowerCase().includes(term) ||
      c.cpf.includes(term) ||
      (c.phone && c.phone.includes(term))
    const matchesStatus = statusFilter === 'todos' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleOpenCreate = () => {
    setEditingClient(null)
    setFormData({
      full_name: '',
      cpf: '',
      rg: '',
      cnh: '',
      cnh_expiry: '',
      phone: '',
      email: '',
      address: '',
      references_notes: '',
      notes: '',
      status: 'ativo',
    })
    setIsFormOpen(true)
  }

  const handleOpenEdit = (c: Client) => {
    setEditingClient(c)
    setFormData({
      full_name: c.full_name,
      cpf: c.cpf,
      rg: c.rg || '',
      cnh: c.cnh || '',
      cnh_expiry: c.cnh_expiry || '',
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || '',
      references_notes: c.references_notes || '',
      notes: c.notes || '',
      status: c.status,
    })
    setIsFormOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (editingClient) {
        await fleetApi.updateClient(editingClient.id, formData)
        toast.success('Cliente atualizado com sucesso!')
      } else {
        await fleetApi.createClient(formData)
        toast.success('Novo cliente cadastrado com sucesso!')
      }
      setIsFormOpen(false)
      loadAll()
    } catch (err: unknown) {
      console.error(err)
      toast.error('Erro ao salvar cliente. Verifique se o CPF já está cadastrado.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Histórico do cliente selecionado
  const clientContracts = selectedClient
    ? contracts.filter((ctr) => ctr.client === selectedClient.id)
    : []
  const clientFines = selectedClient
    ? fines.filter((f) => f.assigned_client === selectedClient.id)
    : []

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-700" />
            Cadastro e Ficha de Clientes
          </h1>
          <p className="text-sm text-slate-500">
            Acompanhe o histórico de contratos, pontualidade, CNH e cauções de cada locatário
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="bg-blue-700 hover:bg-blue-800 text-white">
          <Plus className="w-4 h-4 mr-2" />
          Cadastrar Cliente
        </Button>
      </div>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por nome, CPF ou telefone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white dark:bg-slate-900"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px] bg-white dark:bg-slate-900">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="bloqueado">Bloqueado</SelectItem>
            <SelectItem value="inativo">Inativo</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela de Clientes */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome do Locatário</TableHead>
                <TableHead>CPF</TableHead>
                <TableHead>Telefone / WhatsApp</TableHead>
                <TableHead>CNH / Validade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                    Nenhum cliente encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filteredClients.map((c) => (
                  <TableRow
                    key={c.id}
                    className={`cursor-pointer ${
                      selectedClient?.id === c.id ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                    }`}
                    onClick={() => {
                      setSelectedClient(c)
                      setSearchParams({ id: c.id })
                    }}
                  >
                    <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
                      {c.full_name}
                      {c.email && (
                        <span className="block text-xs font-normal text-slate-500">{c.email}</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatCPF(c.cpf)}</TableCell>
                    <TableCell className="text-xs">{formatPhone(c.phone)}</TableCell>
                    <TableCell className="text-xs">
                      {c.cnh ? (
                        <>
                          <span className="font-mono font-medium">{c.cnh}</span>
                          <span className="text-slate-400 block text-[11px]">
                            Val: {formatDateBR(c.cnh_expiry)}
                          </span>
                        </>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          c.status === 'ativo'
                            ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                            : c.status === 'bloqueado'
                              ? 'border-rose-500 text-rose-700 bg-rose-50'
                              : 'border-slate-400 text-slate-600 bg-slate-50'
                        }
                      >
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(c)}
                          title="Editar"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-blue-700"
                          onClick={() => {
                            setSelectedClient(c)
                            setSearchParams({ id: c.id })
                          }}
                        >
                          Ver ficha
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Ficha Individual do Cliente */}
      {selectedClient && (
        <Card className="border-blue-200 bg-white dark:bg-slate-900 shadow-md">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-xl font-bold">{selectedClient.full_name}</CardTitle>
                  <Badge variant="outline" className="capitalize">
                    {selectedClient.status}
                  </Badge>
                </div>
                <CardDescription className="mt-1">
                  CPF: {formatCPF(selectedClient.cpf)} • Telefone:{' '}
                  {formatPhone(selectedClient.phone)}
                </CardDescription>
              </div>

              <Button variant="outline" size="sm" onClick={() => handleOpenEdit(selectedClient)}>
                <Edit2 className="w-4 h-4 mr-1" />
                Editar Dados
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            <Tabs defaultValue="cadastro" className="space-y-4">
              <TabsList className="grid grid-cols-3 w-full max-w-md">
                <TabsTrigger value="cadastro">Dados Pessoais</TabsTrigger>
                <TabsTrigger value="contratos">Contratos ({clientContracts.length})</TabsTrigger>
                <TabsTrigger value="multas">Multas ({clientFines.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="cadastro" className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-xs text-slate-500 block">RG</span>
                    <span className="font-mono text-sm font-semibold">
                      {selectedClient.rg || 'Não informado'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-xs text-slate-500 block">CNH</span>
                    <span className="font-mono text-sm font-semibold">
                      {selectedClient.cnh || 'Não informado'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-xs text-slate-500 block">Validade CNH</span>
                    <span className="font-mono text-sm font-semibold">
                      {formatDateBR(selectedClient.cnh_expiry)}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-xs text-slate-500 block">E-mail</span>
                    <span className="text-sm font-semibold truncate block">
                      {selectedClient.email || 'Não informado'}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg space-y-1">
                  <span className="text-xs text-slate-500 block">Endereço Residencial</span>
                  <p className="text-xs text-slate-800 dark:text-slate-200">
                    {selectedClient.address || 'Não cadastrado'}
                  </p>
                </div>

                {selectedClient.references_notes && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg space-y-1">
                    <span className="text-xs text-slate-500 block">
                      Referências Pessoais e Emergência
                    </span>
                    <p className="text-xs text-slate-800 dark:text-slate-200">
                      {selectedClient.references_notes}
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="contratos">
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border rounded-lg">
                  {clientContracts.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      Nenhum contrato cadastrado para este cliente.
                    </div>
                  ) : (
                    clientContracts.map((c) => (
                      <div key={c.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {c.contract_number}
                          </span>
                          <p className="text-slate-500">
                            Período: {formatDateBR(c.start_date)} até {formatDateBR(c.end_date)}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-semibold">
                            {formatCurrencyBRL(c.total_value_cents)}
                          </span>
                          <Badge variant="outline" className="ml-2 capitalize">
                            {c.status}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="multas">
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border rounded-lg">
                  {clientFines.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      Nenhuma multa atribuída a este cliente.
                    </div>
                  ) : (
                    clientFines.map((f) => (
                      <div key={f.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {f.infraction}
                          </span>
                          <p className="text-slate-500">Data: {formatDateBR(f.infraction_date)}</p>
                        </div>
                        <span className="font-mono font-semibold text-rose-600">
                          {formatCurrencyBRL(f.amount_cents)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Diálogo de Cadastro / Edição */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingClient ? 'Editar Cliente' : 'Cadastrar Novo Cliente'}</DialogTitle>
            <DialogDescription>
              Dados cadastrais para contratos de locação e validação de CNH
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="fullname">Nome Completo *</Label>
              <Input
                id="fullname"
                required
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cpf">CPF *</Label>
                <Input
                  id="cpf"
                  required
                  placeholder="000.000.000-00"
                  value={formData.cpf}
                  onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="rg">RG</Label>
                <Input
                  id="rg"
                  value={formData.rg}
                  onChange={(e) => setFormData({ ...formData, rg: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cnh">Número da CNH</Label>
                <Input
                  id="cnh"
                  placeholder="Número de registro"
                  value={formData.cnh}
                  onChange={(e) => setFormData({ ...formData, cnh: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="cnh_expiry">Validade da CNH</Label>
                <Input
                  id="cnh_expiry"
                  type="date"
                  value={formData.cnh_expiry}
                  onChange={(e) => setFormData({ ...formData, cnh_expiry: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="phone">Telefone / WhatsApp *</Label>
                <Input
                  id="phone"
                  required
                  placeholder="(11) 99999-9999"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="cliente@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="address">Endereço Completo</Label>
              <Input
                id="address"
                placeholder="Rua, número, complemento, bairro, cidade - UF, CEP"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="references">Referências Pessoais / Emergência</Label>
              <Input
                id="references"
                placeholder="Contato de emergência, parentesco e telefone"
                value={formData.references_notes}
                onChange={(e) => setFormData({ ...formData, references_notes: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="status">Status do Cliente</Label>
              <Select
                value={formData.status}
                onValueChange={(val: Client['status']) => setFormData({ ...formData, status: val })}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="bloqueado">Bloqueado</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-700 hover:bg-blue-800 text-white"
              >
                {isSubmitting ? 'Salvando...' : 'Salvar Cliente'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
