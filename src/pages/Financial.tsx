import React, { useEffect, useState, useTransition } from 'react'
import {
  Landmark,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Download,
  Printer,
  Calendar,
  Filter,
  DollarSign,
  Car,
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
import type {
  FinancialEntry,
  FinancialAccount,
  Vehicle,
  FinancialNature,
  FinancialCategory,
} from '@/types/fleet'
import { toast } from 'sonner'

export default function FinancialPage() {
  const [entries, setEntries] = useState<FinancialEntry[]>([])
  const [accounts, setAccounts] = useState<FinancialAccount[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])

  const [search, setSearch] = useState('')
  const [natureFilter, setNatureFilter] = useState('todos')
  const [categoryFilter, setCategoryFilter] = useState('todos')

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Form State para lançamento manual (despesas administrativas, seguros, etc.)
  const [formData, setFormData] = useState({
    entry_date: new Date().toISOString().slice(0, 10),
    nature: 'saida' as FinancialNature,
    category: 'seguro' as FinancialCategory,
    amount_cents: 28000,
    description: '',
    account: '',
    vehicle: '',
  })

  const loadData = async () => {
    try {
      const [ent, acc, v] = await Promise.all([
        fleetApi.listFinancialEntries(),
        fleetApi.listFinancialAccounts(),
        fleetApi.listVehicles(),
      ])
      startTransition(() => {
        setEntries(ent)
        setAccounts(acc)
        setVehicles(v)
      })
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar livro-caixa financeiro.')
    }
  }

  useEffect(() => {
    document.title = 'Financeiro | Gestão de Locação de Veículos'
    loadData()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await fleetApi.createFinancialEntry({
        ...formData,
        account: formData.account || accounts[0]?.id,
        vehicle: formData.vehicle === 'none' ? undefined : formData.vehicle,
        automatic: false,
      })
      toast.success('Lançamento financeiro realizado!')
      setIsDialogOpen(false)
      loadData()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao registrar lançamento financeiro.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Exportação CSV
  const handleExportCSV = () => {
    const headers = [
      'Data',
      'Natureza',
      'Categoria',
      'Descrição',
      'Valor (R$)',
      'Veículo / Placa',
      'Origem',
    ]

    const rows = filtered.map((e) => [
      formatDateBR(e.entry_date),
      e.nature === 'entrada' ? 'Entrada' : 'Saída',
      e.category,
      `"${e.description.replace(/"/g, '""')}"`,
      (e.amount_cents / 100).toFixed(2),
      e.expand?.vehicle?.plate || 'Geral/Empresa',
      e.automatic ? 'Automático (Recebimento)' : 'Manual',
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `livro-caixa-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Totais
  const totalIncomeCents = entries
    .filter((e) => e.nature === 'entrada')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const totalExpenseCents = entries
    .filter((e) => e.nature === 'saida')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const netBalanceCents = totalIncomeCents - totalExpenseCents

  const filtered = entries.filter((e) => {
    const term = search.toLowerCase()
    const desc = e.description.toLowerCase()
    const plate = e.expand?.vehicle?.plate?.toLowerCase() || ''
    const matchesSearch = desc.includes(term) || plate.includes(term)
    const matchesNature = natureFilter === 'todos' || e.nature === natureFilter
    const matchesCat = categoryFilter === 'todos' || e.category === categoryFilter
    return matchesSearch && matchesNature && matchesCat
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Landmark className="w-6 h-6 text-blue-700" />
            Livro-Caixa e Lançamentos Financeiros
          </h1>
          <p className="text-sm text-slate-500">
            Controle de entradas e saídas sem duplicidade (pagamentos de recebíveis são lançados
            automaticamente)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download className="w-4 h-4 mr-1" />
            Exportar CSV
          </Button>

          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-1" />
            Imprimir
          </Button>

          <Button
            onClick={() => {
              if (accounts.length > 0) {
                setFormData((prev) => ({ ...prev, account: accounts[0].id }))
              }
              setIsDialogOpen(true)
            }}
            className="bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Plus className="w-4 h-4 mr-1" />
            Novo Lançamento
          </Button>
        </div>
      </div>

      {/* KPI Cards Financeiros */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-emerald-200 bg-emerald-50/20">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold uppercase text-emerald-800">
              Total de Entradas (Receitas)
            </CardTitle>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-emerald-700">
              {formatCurrencyBRL(totalIncomeCents)}
            </p>
            <p className="text-xs text-emerald-600 mt-1">Locações, taxas e juros</p>
          </CardContent>
        </Card>

        <Card className="border-rose-200 bg-rose-50/20">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold uppercase text-rose-800">
              Total de Saídas (Despesas)
            </CardTitle>
            <ArrowDownRight className="w-4 h-4 text-rose-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-rose-700">
              {formatCurrencyBRL(totalExpenseCents)}
            </p>
            <p className="text-xs text-rose-600 mt-1">Seguros, manutenção e taxas</p>
          </CardContent>
        </Card>

        <Card
          className={
            netBalanceCents >= 0 ? 'border-blue-200 bg-blue-50/20' : 'border-rose-200 bg-rose-50/20'
          }
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold uppercase text-blue-900">
              Saldo Operacional Realizado
            </CardTitle>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-bold ${netBalanceCents >= 0 ? 'text-blue-900' : 'text-rose-700'}`}
            >
              {formatCurrencyBRL(netBalanceCents)}
            </p>
            <p className="text-xs text-slate-500 mt-1">Resultado de caixa líquido</p>
          </CardContent>
        </Card>
      </div>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por descrição ou placa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white dark:bg-slate-900"
          />
        </div>

        <div className="flex items-center gap-2">
          <Select value={natureFilter} onValueChange={setNatureFilter}>
            <SelectTrigger className="w-[140px] bg-white dark:bg-slate-900">
              <SelectValue placeholder="Natureza" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas</SelectItem>
              <SelectItem value="entrada">Entradas</SelectItem>
              <SelectItem value="saida">Saídas</SelectItem>
            </SelectContent>
          </Select>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px] bg-white dark:bg-slate-900">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas categorias</SelectItem>
              <SelectItem value="locacao">Locação</SelectItem>
              <SelectItem value="quilometragem_excedente">Km Excedente</SelectItem>
              <SelectItem value="juros_multas_contratuais">Juros e Multas</SelectItem>
              <SelectItem value="seguro">Seguro</SelectItem>
              <SelectItem value="manutencao">Manutenção</SelectItem>
              <SelectItem value="pneus">Pneus</SelectItem>
              <SelectItem value="ipva">IPVA / Licenciamento</SelectItem>
              <SelectItem value="despesas_administrativas">Administrativo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabela do Livro-Caixa */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Natureza</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Veículo / Placa</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                    Nenhum lançamento financeiro encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-mono text-xs">
                      {formatDateBR(e.entry_date)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          e.nature === 'entrada'
                            ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                            : 'border-rose-500 text-rose-700 bg-rose-50'
                        }
                      >
                        {e.nature === 'entrada' ? 'Entrada' : 'Saída'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-semibold capitalize">
                      {e.category.replace(/_/g, ' ')}
                    </TableCell>
                    <TableCell className="text-xs text-slate-800 dark:text-slate-200 max-w-sm truncate">
                      {e.description}
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {e.expand?.vehicle?.plate ? (
                        <span className="font-semibold bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {e.expand.vehicle.plate}
                        </span>
                      ) : (
                        <span className="text-slate-400">Geral</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {e.automatic ? (
                        <span className="text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded font-medium text-[11px]">
                          Automático (Recebimento)
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[11px]">Manual</span>
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono font-bold text-xs ${
                        e.nature === 'entrada' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {e.nature === 'entrada' ? '+' : '-'}
                      {formatCurrencyBRL(e.amount_cents)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Diálogo de Novo Lançamento Manual */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Novo Lançamento Financeiro</DialogTitle>
            <DialogDescription>
              Lance despesas operacionais ou receitas avulsas com vínculo opcional ao veículo
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="natureEntry">Natureza *</Label>
                <Select
                  value={formData.nature}
                  onValueChange={(val: FinancialNature) =>
                    setFormData({ ...formData, nature: val })
                  }
                >
                  <SelectTrigger id="natureEntry">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="saida">Saída (Despesa)</SelectItem>
                    <SelectItem value="entrada">Entrada (Receita)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="categoryEntry">Categoria *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(val: FinancialCategory) =>
                    setFormData({ ...formData, category: val })
                  }
                >
                  <SelectTrigger id="categoryEntry">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="seguro">Seguro</SelectItem>
                    <SelectItem value="manutencao">Manutenção</SelectItem>
                    <SelectItem value="pneus">Pneus</SelectItem>
                    <SelectItem value="ipva">IPVA</SelectItem>
                    <SelectItem value="licenciamento">Licenciamento</SelectItem>
                    <SelectItem value="financiamento">Financiamento</SelectItem>
                    <SelectItem value="rastreamento">Rastreamento</SelectItem>
                    <SelectItem value="despesas_administrativas">
                      Despesas Administrativas
                    </SelectItem>
                    <SelectItem value="locacao">Locação</SelectItem>
                    <SelectItem value="outras_receitas">Outras Receitas</SelectItem>
                    <SelectItem value="outras_despesas">Outras Despesas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="amountEntry">Valor (R$) *</Label>
                <Input
                  id="amountEntry"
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

              <div className="space-y-1">
                <Label htmlFor="dateEntry">Data</Label>
                <Input
                  id="dateEntry"
                  type="date"
                  value={formData.entry_date}
                  onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="descEntry">Descrição do Lançamento *</Label>
              <Input
                id="descEntry"
                required
                placeholder="Ex: Parcela do seguro mensal da frota"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="vehEntry">Veículo (Opcional)</Label>
                <Select
                  value={formData.vehicle}
                  onValueChange={(val) => setFormData({ ...formData, vehicle: val })}
                >
                  <SelectTrigger id="vehEntry">
                    <SelectValue placeholder="Vincular veículo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum (Empresa Geral)</SelectItem>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.brand} {v.model} - {v.plate}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="accEntry">Conta Financeira</Label>
                <Select
                  value={formData.account}
                  onValueChange={(val) => setFormData({ ...formData, account: val })}
                >
                  <SelectTrigger id="accEntry">
                    <SelectValue placeholder="Conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name} ({a.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
                {isSubmitting ? 'Salvando...' : 'Lançar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
