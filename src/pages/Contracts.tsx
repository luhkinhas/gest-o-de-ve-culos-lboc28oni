import React, { useEffect, useState, useTransition } from 'react'
import {
  FileText,
  Plus,
  Search,
  Calendar,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  XCircle,
  Printer,
  ChevronRight,
  ShieldCheck,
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
import { fleetApi } from '@/services/fleet'
import { formatCurrencyBRL, formatDateBR } from '@/lib/formatters'
import type { Contract, Vehicle, Client, Receivable, ContractEvent } from '@/types/fleet'
import { toast } from 'sonner'

export default function ContractsPage() {
  const [contracts, setContracts] = useState<Contract[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null)
  const [contractReceivables, setContractReceivables] = useState<Receivable[]>([])
  const [contractEvents, setContractEvents] = useState<ContractEvent[]>([])

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('todos')

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isRenewOpen, setIsRenewOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Form de Novo Contrato
  const [formContract, setFormContract] = useState({
    client: '',
    vehicle: '',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    first_due_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    frequency: 'semanal' as Contract['frequency'],
    installment_count: 4,
    installment_value_cents: 75000,
    security_deposit_cents: 120000,
    mileage_limit_km: 2500,
    excess_km_rate_cents: 120,
    terms: 'Contrato padrão de locação com devolução de combustível no mesmo nível.',
  })

  // Form de Renovação
  const [renewEndDate, setRenewEndDate] = useState('')
  const [renewInstallments, setRenewInstallments] = useState(4)

  const loadData = async () => {
    try {
      const [ctr, v, c] = await Promise.all([
        fleetApi.listContracts(),
        fleetApi.listVehicles(),
        fleetApi.listClients(),
      ])
      startTransition(() => {
        setContracts(ctr)
        setVehicles(v)
        setClients(c)
      })
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar contratos.')
    }
  }

  useEffect(() => {
    document.title = 'Contratos | Gestão de Locação de Veículos'
    loadData()
  }, [])

  const loadContractDetails = async (contract: Contract) => {
    setSelectedContract(contract)
    try {
      const [rec, ev] = await Promise.all([
        fleetApi.listReceivables(`contract = "${contract.id}"`),
        fleetApi.listContractEvents(contract.id),
      ])
      setContractReceivables(rec)
      setContractEvents(ev)
    } catch (err) {
      console.error(err)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const res = await fleetApi.createContract(formContract)
      toast.success(
        `Contrato ${res.contract_number} criado com sucesso! ${res.receivables_created} parcelas geradas automaticamente.`,
      )
      setIsCreateOpen(false)
      loadData()
    } catch (err: unknown) {
      console.error(err)
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao gerar contrato. Verifique se o veículo já possui contrato ativo no período.'
      toast.error(
        msg.includes('conflito') || msg.includes('ativo no período')
          ? 'Este veículo já possui um contrato ativo no período informado!'
          : msg,
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedContract) return
    setIsSubmitting(true)
    try {
      await fleetApi.updateContractAction(selectedContract.id, 'renovar', {
        end_date: renewEndDate,
        additional_installments: renewInstallments,
      })
      toast.success('Contrato renovado e novas parcelas geradas!')
      setIsRenewOpen(false)
      loadData()
      loadContractDetails(selectedContract)
    } catch (err: unknown) {
      console.error(err)
      const msg = err instanceof Error ? err.message : 'Falha na renovação.'
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEndContract = async (contractId: string) => {
    if (
      !confirm('Deseja realmente encerrar este contrato? O veículo voltará ao status Disponível.')
    )
      return
    try {
      await fleetApi.updateContractAction(contractId, 'encerrar')
      toast.success('Contrato encerrado!')
      loadData()
      if (selectedContract?.id === contractId) {
        setSelectedContract({ ...selectedContract, status: 'encerrado' })
      }
    } catch (err: unknown) {
      console.error(err)
      toast.error('Erro ao encerrar contrato.')
    }
  }

  const handleCancelContract = async (contractId: string) => {
    if (
      !confirm(
        'Atenção: Cancelar este contrato cancelará todas as parcelas pendentes. Deseja continuar?',
      )
    )
      return
    try {
      await fleetApi.updateContractAction(contractId, 'cancelar')
      toast.success('Contrato cancelado.')
      loadData()
      if (selectedContract?.id === contractId) {
        setSelectedContract({ ...selectedContract, status: 'cancelado' })
      }
    } catch (err: unknown) {
      console.error(err)
      toast.error('Erro ao cancelar contrato.')
    }
  }

  const handlePrintContract = () => {
    window.print()
  }

  const filteredContracts = contracts.filter((c) => {
    const term = search.toLowerCase()
    const matchesSearch =
      c.contract_number.toLowerCase().includes(term) ||
      (c.expand?.client?.full_name && c.expand.client.full_name.toLowerCase().includes(term)) ||
      (c.expand?.vehicle?.plate && c.expand.vehicle.plate.toLowerCase().includes(term))
    const matchesStatus = statusFilter === 'todos' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  // Veículos disponíveis para novo contrato
  const availableVehicles = vehicles.filter((v) => v.status === 'disponivel')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-blue-700" />
            Contratos de Locação
          </h1>
          <p className="text-sm text-slate-500">
            Geração automática de recebimentos, trava de conflitos de veículos e controle de caução
          </p>
        </div>
        <Button
          onClick={() => {
            if (availableVehicles.length > 0) {
              setFormContract((prev) => ({ ...prev, vehicle: availableVehicles[0].id }))
            }
            if (clients.length > 0) {
              setFormContract((prev) => ({ ...prev, client: clients[0].id }))
            }
            setIsCreateOpen(true)
          }}
          className="bg-blue-700 hover:bg-blue-800 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Novo Contrato
        </Button>
      </div>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por número de contrato, cliente ou placa..."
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
            <SelectItem value="encerrado">Encerrado</SelectItem>
            <SelectItem value="cancelado">Cancelado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela de Contratos */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nº do Contrato</TableHead>
                <TableHead>Locatário</TableHead>
                <TableHead>Veículo / Placa</TableHead>
                <TableHead>Vigência</TableHead>
                <TableHead>Periodicidade / Parcela</TableHead>
                <TableHead>Valor Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredContracts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                    Nenhum contrato encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filteredContracts.map((ctr) => (
                  <TableRow
                    key={ctr.id}
                    className={`cursor-pointer ${
                      selectedContract?.id === ctr.id ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                    }`}
                    onClick={() => loadContractDetails(ctr)}
                  >
                    <TableCell className="font-mono font-bold text-xs text-blue-700 dark:text-blue-400">
                      {ctr.contract_number}
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                      {ctr.expand?.client?.full_name || 'Cliente'}
                    </TableCell>
                    <TableCell className="text-xs">
                      {ctr.expand?.vehicle?.brand} {ctr.expand?.vehicle?.model}{' '}
                      <span className="font-mono font-bold ml-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {ctr.expand?.vehicle?.plate}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">
                      {formatDateBR(ctr.start_date)} até {formatDateBR(ctr.end_date)}
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="capitalize font-medium">{ctr.frequency}</span> •{' '}
                      <span className="font-mono">
                        {formatCurrencyBRL(ctr.installment_value_cents)}
                      </span>{' '}
                      ({ctr.installment_count}x)
                    </TableCell>
                    <TableCell className="font-mono font-semibold text-xs">
                      {formatCurrencyBRL(ctr.total_value_cents)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          ctr.status === 'ativo'
                            ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                            : ctr.status === 'encerrado'
                              ? 'border-slate-400 text-slate-600 bg-slate-50'
                              : 'border-rose-400 text-rose-600 bg-rose-50'
                        }
                      >
                        {ctr.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-blue-700"
                        onClick={() => loadContractDetails(ctr)}
                      >
                        Ver detalhes
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Painel de Detalhes do Contrato Selecionado */}
      {selectedContract && (
        <Card className="border-blue-200 bg-white dark:bg-slate-900 shadow-md print:border-none print:shadow-none">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-bold text-blue-700">
                    {selectedContract.contract_number}
                  </span>
                  <Badge variant="outline" className="capitalize">
                    {selectedContract.status}
                  </Badge>
                </div>
                <CardDescription className="mt-1">
                  Locatário: {selectedContract.expand?.client?.full_name} • Veículo:{' '}
                  {selectedContract.expand?.vehicle?.brand}{' '}
                  {selectedContract.expand?.vehicle?.model} (
                  {selectedContract.expand?.vehicle?.plate})
                </CardDescription>
              </div>

              <div className="flex items-center gap-2 print:hidden">
                <Button variant="outline" size="sm" onClick={handlePrintContract}>
                  <Printer className="w-4 h-4 mr-1" />
                  Imprimir / PDF
                </Button>

                {selectedContract.status === 'ativo' && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const d = new Date(selectedContract.end_date)
                        d.setDate(d.getDate() + 30)
                        setRenewEndDate(d.toISOString().slice(0, 10))
                        setIsRenewOpen(true)
                      }}
                    >
                      <RefreshCw className="w-4 h-4 mr-1 text-blue-600" />
                      Renovar
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="text-emerald-700 hover:bg-emerald-50"
                      onClick={() => handleEndContract(selectedContract.id)}
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1" />
                      Encerrar
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="text-rose-600 hover:bg-rose-50"
                      onClick={() => handleCancelContract(selectedContract.id)}
                    >
                      <XCircle className="w-4 h-4 mr-1" />
                      Cancelar
                    </Button>
                  </>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            {/* Resumo Financeiro do Contrato */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="text-xs text-slate-500 block">Valor Total</span>
                <span className="font-mono text-sm font-semibold">
                  {formatCurrencyBRL(selectedContract.total_value_cents)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="text-xs text-slate-500 block">Caução Contratual</span>
                <span className="font-mono text-sm font-semibold text-emerald-700">
                  {formatCurrencyBRL(selectedContract.security_deposit_cents || 0)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="text-xs text-slate-500 block">Limite de Km</span>
                <span className="font-mono text-sm font-semibold">
                  {selectedContract.mileage_limit_km
                    ? `${selectedContract.mileage_limit_km.toLocaleString('pt-BR')} km`
                    : 'Livre'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="text-xs text-slate-500 block">Km Excedente</span>
                <span className="font-mono text-sm font-semibold">
                  {formatCurrencyBRL(selectedContract.excess_km_rate_cents || 0)}/km
                </span>
              </div>
            </div>

            {/* Parcelas e Recebíveis Gerados Automaticamente */}
            <div>
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center justify-between">
                <span>
                  Recebíveis Gerados Automaticamente ({contractReceivables.length} parcelas)
                </span>
              </h2>

              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                      <TableHead className="w-16">Nº</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Valor Previsto</TableHead>
                      <TableHead>Valor Recebido</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contractReceivables.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-mono text-xs">#{r.installment_number}</TableCell>
                        <TableCell className="text-xs">{formatDateBR(r.due_date)}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {formatCurrencyBRL(r.base_amount_cents)}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-emerald-700">
                          {formatCurrencyBRL(r.received_cents)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              r.status === 'pago'
                                ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                                : r.status === 'parcial'
                                  ? 'border-blue-500 text-blue-700 bg-blue-50'
                                  : 'border-slate-300 text-slate-600'
                            }
                          >
                            {r.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Histórico de Eventos do Contrato */}
            <div>
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">
                Histórico de Operações
              </h2>
              <div className="border rounded-lg p-3 space-y-2 text-xs">
                {contractEvents.length === 0 ? (
                  <p className="text-slate-400">Nenhum evento registrado.</p>
                ) : (
                  contractEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between border-b pb-1.5 last:border-0 last:pb-0"
                    >
                      <div>
                        <span className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                          [{ev.action}]
                        </span>{' '}
                        <span>{ev.details}</span>
                      </div>
                      <span className="text-slate-400 font-mono text-[11px]">
                        {formatDateBR(ev.created)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Diálogo de Criação de Contrato */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Criar Novo Contrato de Locação</DialogTitle>
            <DialogDescription>
              A seleção de veículo é validada contra períodos conflitantes. As parcelas serão
              geradas no banco automaticamente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="clientSelect">Cliente / Locatário *</Label>
                <Select
                  value={formContract.client}
                  onValueChange={(val) => setFormContract({ ...formContract, client: val })}
                >
                  <SelectTrigger id="clientSelect">
                    <SelectValue placeholder="Selecione o cliente" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.full_name} ({c.cpf})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="vehicleSelect">Veículo *</Label>
                <Select
                  value={formContract.vehicle}
                  onValueChange={(val) => setFormContract({ ...formContract, vehicle: val })}
                >
                  <SelectTrigger id="vehicleSelect">
                    <SelectValue placeholder="Selecione o veículo" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.brand} {v.model} - {v.plate} ({v.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="startDate">Data Inicial *</Label>
                <Input
                  id="startDate"
                  type="date"
                  required
                  value={formContract.start_date}
                  onChange={(e) => setFormContract({ ...formContract, start_date: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="endDate">Data Final Prevista *</Label>
                <Input
                  id="endDate"
                  type="date"
                  required
                  value={formContract.end_date}
                  onChange={(e) => setFormContract({ ...formContract, end_date: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="firstDue">Primeiro Vencimento *</Label>
                <Input
                  id="firstDue"
                  type="date"
                  required
                  value={formContract.first_due_date}
                  onChange={(e) =>
                    setFormContract({ ...formContract, first_due_date: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="frequency">Periodicidade</Label>
                <Select
                  value={formContract.frequency}
                  onValueChange={(val: Contract['frequency']) =>
                    setFormContract({ ...formContract, frequency: val })
                  }
                >
                  <SelectTrigger id="frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="semanal">Semanal</SelectItem>
                    <SelectItem value="quinzenal">Quinzenal</SelectItem>
                    <SelectItem value="mensal">Mensal</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="installments">Quantidade de Parcelas *</Label>
                <Input
                  id="installments"
                  type="number"
                  min="1"
                  max="120"
                  required
                  value={formContract.installment_count}
                  onChange={(e) =>
                    setFormContract({ ...formContract, installment_count: Number(e.target.value) })
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="instValue">Valor da Parcela (R$) *</Label>
                <Input
                  id="instValue"
                  type="number"
                  step="0.01"
                  required
                  value={formContract.installment_value_cents / 100}
                  onChange={(e) =>
                    setFormContract({
                      ...formContract,
                      installment_value_cents: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="deposit">Valor da Caução (R$)</Label>
                <Input
                  id="deposit"
                  type="number"
                  step="0.01"
                  value={formContract.security_deposit_cents / 100}
                  onChange={(e) =>
                    setFormContract({
                      ...formContract,
                      security_deposit_cents: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="mileage">Limite de Km</Label>
                <Input
                  id="mileage"
                  type="number"
                  value={formContract.mileage_limit_km}
                  onChange={(e) =>
                    setFormContract({ ...formContract, mileage_limit_km: Number(e.target.value) })
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="excess">Taxa Km Excedente (R$)</Label>
                <Input
                  id="excess"
                  type="number"
                  step="0.01"
                  value={formContract.excess_km_rate_cents / 100}
                  onChange={(e) =>
                    setFormContract({
                      ...formContract,
                      excess_km_rate_cents: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="terms">Termos e Condições Específicas</Label>
              <Textarea
                id="terms"
                value={formContract.terms}
                onChange={(e) => setFormContract({ ...formContract, terms: e.target.value })}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-700 hover:bg-blue-800 text-white"
              >
                {isSubmitting ? 'Gerando parcelas...' : 'Gerar Contrato'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Diálogo de Renovação de Contrato */}
      <Dialog open={isRenewOpen} onOpenChange={setIsRenewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renovar Contrato</DialogTitle>
            <DialogDescription>
              Adicione parcelas adicionais e estenda a data final da locação.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRenewSubmit} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="renewEnd">Nova Data Final *</Label>
              <Input
                id="renewEnd"
                type="date"
                required
                value={renewEndDate}
                onChange={(e) => setRenewEndDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="renewInst">Parcelas Adicionais a Gerar *</Label>
              <Input
                id="renewInst"
                type="number"
                min="1"
                max="24"
                required
                value={renewInstallments}
                onChange={(e) => setRenewInstallments(Number(e.target.value))}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsRenewOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-700 hover:bg-blue-800 text-white"
              >
                {isSubmitting ? 'Processando...' : 'Confirmar Renovação'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
