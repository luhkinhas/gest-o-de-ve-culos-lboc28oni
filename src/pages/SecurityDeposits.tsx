import React, { useEffect, useState, useTransition } from 'react'
import {
  ShieldCheck,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  DollarSign,
  AlertCircle,
  FileText,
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
import type { SecurityDeposit, Contract, PaymentMethod } from '@/types/fleet'
import { toast } from 'sonner'

export default function SecurityDepositsPage() {
  const [deposits, setDeposits] = useState<SecurityDeposit[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('todos')

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Form State
  const [formData, setFormData] = useState({
    contract: '',
    movement_date: new Date().toISOString().slice(0, 10),
    type: 'recebimento' as SecurityDeposit['type'],
    amount_cents: 120000,
    method: 'pix' as PaymentMethod,
    notes: '',
  })

  const loadData = async () => {
    try {
      const [dep, ctr] = await Promise.all([
        fleetApi.listSecurityDeposits(),
        fleetApi.listContracts(),
      ])
      startTransition(() => {
        setDeposits(dep)
        setContracts(ctr)
      })
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar cauções.')
    }
  }

  useEffect(() => {
    document.title = 'Cauções | Gestão de Locação de Veículos'
    loadData()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await fleetApi.createSecurityDeposit(formData)
      toast.success('Movimentação de caução registrada com sucesso!')
      setIsDialogOpen(false)
      loadData()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar movimentação de caução.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Totais do módulo de caução (separados do faturamento)
  const totalReceived = deposits
    .filter((d) => d.type === 'recebimento')
    .reduce((acc, d) => acc + d.amount_cents, 0)

  const totalReturned = deposits
    .filter((d) => d.type === 'devolucao')
    .reduce((acc, d) => acc + d.amount_cents, 0)

  const totalRetained = deposits
    .filter((d) => d.type === 'retencao')
    .reduce((acc, d) => acc + d.amount_cents, 0)

  const netBalance = totalReceived - totalReturned - totalRetained

  const filtered = deposits.filter((d) => {
    const term = search.toLowerCase()
    const clientName = d.expand?.contract?.expand?.client?.full_name?.toLowerCase() || ''
    const ctrNum = d.expand?.contract?.contract_number?.toLowerCase() || ''
    const matchesSearch = clientName.includes(term) || ctrNum.includes(term)
    const matchesType = typeFilter === 'todos' || d.type === typeFilter
    return matchesSearch && matchesType
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-blue-700" />
            Controle de Cauções
          </h1>
          <p className="text-sm text-slate-500">
            Gestão de depósitos de garantia, devoluções e retenções justificadas (controlado
            separadamente da receita)
          </p>
        </div>

        <Button
          onClick={() => {
            if (contracts.length > 0) {
              setFormData((prev) => ({ ...prev, contract: contracts[0].id }))
            }
            setIsDialogOpen(true)
          }}
          className="bg-blue-700 hover:bg-blue-800 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Registrar Movimento
        </Button>
      </div>

      {/* KPI Cards de Caução */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-blue-200 bg-blue-50/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase text-blue-800">
              Cauções em Custódia (Saldo)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-950">{formatCurrencyBRL(netBalance)}</p>
            <p className="text-xs text-blue-700 mt-1">Garantia retida da frota</p>
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-emerald-800">Total Recebido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-emerald-700">
              {formatCurrencyBRL(totalReceived)}
            </p>
            <p className="text-xs text-emerald-600 mt-1">Depósitos iniciais de contratos</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">Total Devolvido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-800">{formatCurrencyBRL(totalReturned)}</p>
            <p className="text-xs text-slate-500 mt-1">Restituído no encerramento</p>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-amber-800">
              Retenções Justificadas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-amber-700">{formatCurrencyBRL(totalRetained)}</p>
            <p className="text-xs text-amber-600 mt-1">Avarias, multas e débitos</p>
          </CardContent>
        </Card>
      </div>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por cliente ou contrato..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white dark:bg-slate-900"
          />
        </div>

        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px] bg-white dark:bg-slate-900">
            <SelectValue placeholder="Tipo de movimento" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os tipos</SelectItem>
            <SelectItem value="recebimento">Recebimento</SelectItem>
            <SelectItem value="devolucao">Devolução</SelectItem>
            <SelectItem value="retencao">Retenção</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela de Movimentos */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo de Movimento</TableHead>
                <TableHead>Contrato</TableHead>
                <TableHead>Locatário</TableHead>
                <TableHead>Forma</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Observações / Motivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                    Nenhum registro de caução encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="text-xs font-mono">
                      {formatDateBR(d.movement_date)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          d.type === 'recebimento'
                            ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                            : d.type === 'devolucao'
                              ? 'border-blue-500 text-blue-700 bg-blue-50'
                              : 'border-amber-500 text-amber-700 bg-amber-50'
                        }
                      >
                        {d.type === 'recebimento'
                          ? 'Recebimento'
                          : d.type === 'devolucao'
                            ? 'Devolução'
                            : 'Retenção'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-blue-700">
                      {d.expand?.contract?.contract_number || 'Contrato'}
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      {d.expand?.contract?.expand?.client?.full_name || 'Locatário'}
                    </TableCell>
                    <TableCell className="text-xs uppercase">{d.method}</TableCell>
                    <TableCell className="font-mono text-xs font-bold">
                      {formatCurrencyBRL(d.amount_cents)}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500 max-w-xs truncate">
                      {d.notes || '-'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Diálogo de Novo Movimento de Caução */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Movimento de Caução</DialogTitle>
            <DialogDescription>
              A caução é mantida em conta de garantia e não compõe o faturamento de locação
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="contractSelect">Contrato de Locação *</Label>
              <Select
                value={formData.contract}
                onValueChange={(val) => setFormData({ ...formData, contract: val })}
              >
                <SelectTrigger id="contractSelect">
                  <SelectValue placeholder="Selecione o contrato" />
                </SelectTrigger>
                <SelectContent>
                  {contracts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.contract_number} - {c.expand?.client?.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="typeSelect">Tipo de Movimento *</Label>
                <Select
                  value={formData.type}
                  onValueChange={(val: SecurityDeposit['type']) =>
                    setFormData({ ...formData, type: val })
                  }
                >
                  <SelectTrigger id="typeSelect">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recebimento">Recebimento (Entrada de Caução)</SelectItem>
                    <SelectItem value="devolucao">Devolução ao Cliente</SelectItem>
                    <SelectItem value="retencao">Retenção Justificada</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="amountDeposit">Valor (R$) *</Label>
                <Input
                  id="amountDeposit"
                  type="number"
                  step="0.01"
                  required
                  value={formData.amount_cents / 100}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      amount_cents: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="methodDeposit">Forma de Pagamento</Label>
                <Select
                  value={formData.method}
                  onValueChange={(val: PaymentMethod) => setFormData({ ...formData, method: val })}
                >
                  <SelectTrigger id="methodDeposit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="dinheiro">Dinheiro</SelectItem>
                    <SelectItem value="transferencia">Transferência</SelectItem>
                    <SelectItem value="boleto">Boleto</SelectItem>
                    <SelectItem value="cartao">Cartão</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="dateDeposit">Data</Label>
                <Input
                  id="dateDeposit"
                  type="date"
                  value={formData.movement_date}
                  onChange={(e) => setFormData({ ...formData, movement_date: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="notesDeposit">Observações / Justificativa</Label>
              <Input
                id="notesDeposit"
                placeholder="Ex: Caução em dinheiro entregue na vistoria"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-700 hover:bg-blue-800 text-white"
              >
                {isSubmitting ? 'Salvando...' : 'Salvar Registro'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
