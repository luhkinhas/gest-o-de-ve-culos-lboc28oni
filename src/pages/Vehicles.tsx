import React, { useEffect, useState, useTransition } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Car,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  FileText,
  Wrench,
  AlertTriangle,
  History,
  TrendingUp,
  CheckCircle2,
  Calendar,
  DollarSign,
  Shield,
  Edit2,
  Trash2,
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
import { formatCurrencyBRL, formatDateBR, formatKm } from '@/lib/formatters'
import type { Vehicle, Contract, Maintenance, Fine, FinancialEntry } from '@/types/fleet'
import { toast } from 'sonner'

export default function VehiclesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [maintenances, setMaintenances] = useState<Maintenance[]>([])
  const [fines, setFines] = useState<Fine[]>([])
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>([])

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('todos')
  const [sortField, setSortField] = useState<'brand' | 'year' | 'odometer_km'>('brand')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Form State
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    year: 2023,
    plate: '',
    renavam: '',
    chassis: '',
    color: 'Branco',
    daily_rate_cents: 12000,
    acquisition_value_cents: 6500000,
    insurance_cents: 280000,
    financing_cents: 0,
    odometer_km: 30000,
    status: 'disponivel' as Vehicle['status'],
    notes: '',
  })

  const loadAll = async () => {
    try {
      const [v, ctr, maint, fn, fin] = await Promise.all([
        fleetApi.listVehicles(),
        fleetApi.listContracts(),
        fleetApi.listMaintenances(),
        fleetApi.listFines(),
        fleetApi.listFinancialEntries(),
      ])
      startTransition(() => {
        setVehicles(v)
        setContracts(ctr)
        setMaintenances(maint)
        setFines(fn)
        setFinancialEntries(fin)
      })

      const paramId = searchParams.get('id')
      if (paramId) {
        const found = v.find((item) => item.id === paramId)
        if (found) setSelectedVehicle(found)
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar veículos.')
    }
  }

  useEffect(() => {
    document.title = 'Veículos | Gestão de Locação de Veículos'
    loadAll()
  }, [])

  const filteredVehicles = vehicles
    .filter((v) => {
      const term = search.toLowerCase()
      const matchesSearch =
        v.brand.toLowerCase().includes(term) ||
        v.model.toLowerCase().includes(term) ||
        v.plate.toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'todos' || v.status === statusFilter
      return matchesSearch && matchesStatus
    })
    .sort((a, b) => {
      let result = 0
      if (sortField === 'brand') result = a.brand.localeCompare(b.brand)
      if (sortField === 'year') result = a.year - b.year
      if (sortField === 'odometer_km') result = a.odometer_km - b.odometer_km
      return sortOrder === 'asc' ? result : -result
    })

  const handleOpenCreate = () => {
    setEditingVehicle(null)
    setFormData({
      brand: '',
      model: '',
      year: new Date().getFullYear(),
      plate: '',
      renavam: '',
      chassis: '',
      color: 'Branco',
      daily_rate_cents: 12000,
      acquisition_value_cents: 6500000,
      insurance_cents: 280000,
      financing_cents: 0,
      odometer_km: 1000,
      status: 'disponivel',
      notes: '',
    })
    setIsFormOpen(true)
  }

  const handleOpenEdit = (v: Vehicle) => {
    setEditingVehicle(v)
    setFormData({
      brand: v.brand,
      model: v.model,
      year: v.year,
      plate: v.plate,
      renavam: v.renavam || '',
      chassis: v.chassis || '',
      color: v.color,
      daily_rate_cents: v.daily_rate_cents,
      acquisition_value_cents: v.acquisition_value_cents,
      insurance_cents: v.insurance_cents || 0,
      financing_cents: v.financing_cents || 0,
      odometer_km: v.odometer_km,
      status: v.status,
      notes: v.notes || '',
    })
    setIsFormOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (editingVehicle) {
        await fleetApi.updateVehicle(editingVehicle.id, formData)
        toast.success('Veículo atualizado com sucesso!')
      } else {
        await fleetApi.createVehicle(formData)
        toast.success('Novo veículo cadastrado com sucesso!')
      }
      setIsFormOpen(false)
      loadAll()
    } catch (err: unknown) {
      console.error(err)
      toast.error('Erro ao salvar veículo. Verifique se a placa já existe.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Ficha de histórico do veículo selecionado
  const vehicleContracts = selectedVehicle
    ? contracts.filter((c) => c.vehicle === selectedVehicle.id)
    : []
  const vehicleMaintenances = selectedVehicle
    ? maintenances.filter((m) => m.vehicle === selectedVehicle.id)
    : []
  const vehicleFines = selectedVehicle ? fines.filter((f) => f.vehicle === selectedVehicle.id) : []
  const vehicleFinancial = selectedVehicle
    ? financialEntries.filter((f) => f.vehicle === selectedVehicle.id)
    : []

  const vehicleIncomeCents = vehicleFinancial
    .filter((f) => f.nature === 'entrada')
    .reduce((acc, f) => acc + f.amount_cents, 0)
  const vehicleExpenseCents = vehicleFinancial
    .filter((f) => f.nature === 'saida')
    .reduce((acc, f) => acc + f.amount_cents, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Car className="w-6 h-6 text-blue-700" />
            Gestão da Frota de Veículos
          </h1>
          <p className="text-sm text-slate-500">
            Cadastre, consulte e analise a ficha detalhada de cada veículo da frota
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="bg-blue-700 hover:bg-blue-800 text-white">
          <Plus className="w-4 h-4 mr-2" />
          Cadastrar Veículo
        </Button>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex flex-1 items-center gap-2 w-full sm:max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar por placa, modelo ou marca..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] bg-white dark:bg-slate-900">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os status</SelectItem>
              <SelectItem value="disponivel">Disponível</SelectItem>
              <SelectItem value="alugado">Alugado</SelectItem>
              <SelectItem value="manutencao">Manutenção</SelectItem>
              <SelectItem value="inativo">Inativo</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
            }}
            className="bg-white dark:bg-slate-900"
            title="Alternar ordem"
          >
            <ArrowUpDown className="w-4 h-4 mr-1" />
            {sortOrder === 'asc' ? 'Crescente' : 'Decrescente'}
          </Button>
        </div>
      </div>

      {/* Tabela de Veículos */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Veículo / Modelo</TableHead>
                <TableHead>Placa / Ano</TableHead>
                <TableHead>Cor</TableHead>
                <TableHead>Quilometragem</TableHead>
                <TableHead>Diária Estimada</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVehicles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                    Nenhum veículo encontrado com os filtros aplicados.
                  </TableCell>
                </TableRow>
              ) : (
                filteredVehicles.map((v) => (
                  <TableRow
                    key={v.id}
                    className={`cursor-pointer ${
                      selectedVehicle?.id === v.id ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                    }`}
                    onClick={() => {
                      setSelectedVehicle(v)
                      setSearchParams({ id: v.id })
                    }}
                  >
                    <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
                      {v.brand} {v.model}
                    </TableCell>
                    <TableCell>
                      <span className="font-mono font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs">
                        {v.plate}
                      </span>{' '}
                      <span className="text-xs text-slate-500 ml-1">({v.year})</span>
                    </TableCell>
                    <TableCell className="text-xs">{v.color}</TableCell>
                    <TableCell className="font-mono text-xs">{formatKm(v.odometer_km)}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatCurrencyBRL(v.daily_rate_cents)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          v.status === 'disponivel'
                            ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                            : v.status === 'alugado'
                              ? 'border-blue-500 text-blue-700 bg-blue-50'
                              : 'border-amber-500 text-amber-700 bg-amber-50'
                        }
                      >
                        {v.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(v)}
                          title="Editar"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-blue-700"
                          onClick={() => {
                            setSelectedVehicle(v)
                            setSearchParams({ id: v.id })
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

      {/* Ficha Individual Detalhada */}
      {selectedVehicle && (
        <Card className="border-blue-200 bg-white dark:bg-slate-900 shadow-md">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-blue-700 font-mono text-sm px-2">
                    {selectedVehicle.plate}
                  </Badge>
                  <CardTitle className="text-xl font-bold">
                    {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
                  </CardTitle>
                </div>
                <CardDescription className="mt-1">
                  Ficha detalhada com histórico operacional, financeiro, contratos e manutenções
                </CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => handleOpenEdit(selectedVehicle)}>
                  <Edit2 className="w-4 h-4 mr-1" />
                  Editar Dados
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            <Tabs defaultValue="detalhes" className="space-y-4">
              <TabsList className="grid grid-cols-5 w-full max-w-2xl">
                <TabsTrigger value="detalhes">Dados Gerais</TabsTrigger>
                <TabsTrigger value="contratos">Contratos ({vehicleContracts.length})</TabsTrigger>
                <TabsTrigger value="manutencoes">
                  Manutenções ({vehicleMaintenances.length})
                </TabsTrigger>
                <TabsTrigger value="multas">Multas ({vehicleFines.length})</TabsTrigger>
                <TabsTrigger value="financeiro">Financeiro</TabsTrigger>
              </TabsList>

              {/* Aba: Dados Gerais */}
              <TabsContent value="detalhes" className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-xs text-slate-500 block">RENAVAM</span>
                    <span className="font-mono text-sm font-semibold">
                      {selectedVehicle.renavam || 'Não informado'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-xs text-slate-500 block">Chassi</span>
                    <span className="font-mono text-sm font-semibold truncate block">
                      {selectedVehicle.chassis || 'Não informado'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-xs text-slate-500 block">Valor Aquisição</span>
                    <span className="font-mono text-sm font-semibold text-emerald-700">
                      {formatCurrencyBRL(selectedVehicle.acquisition_value_cents)}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-xs text-slate-500 block">Seguro Anual</span>
                    <span className="font-mono text-sm font-semibold">
                      {formatCurrencyBRL(selectedVehicle.insurance_cents || 0)}
                    </span>
                  </div>
                </div>

                {selectedVehicle.notes && (
                  <div className="p-3 rounded-lg bg-amber-50/50 border border-amber-200 text-xs">
                    <span className="font-semibold text-amber-900 block mb-1">
                      Observações internas:
                    </span>
                    <p className="text-amber-800">{selectedVehicle.notes}</p>
                  </div>
                )}
              </TabsContent>

              {/* Aba: Contratos do Veículo */}
              <TabsContent value="contratos">
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border rounded-lg">
                  {vehicleContracts.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      Nenhum contrato registrado para este veículo.
                    </div>
                  ) : (
                    vehicleContracts.map((c) => (
                      <div key={c.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {c.contract_number}
                          </span>
                          <p className="text-slate-500">
                            Início: {formatDateBR(c.start_date)} • Término:{' '}
                            {formatDateBR(c.end_date)}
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

              {/* Aba: Manutenções */}
              <TabsContent value="manutencoes">
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border rounded-lg">
                  {vehicleMaintenances.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      Nenhuma manutenção registrada para este veículo.
                    </div>
                  ) : (
                    vehicleMaintenances.map((m) => (
                      <div key={m.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {m.service_type}
                          </span>{' '}
                          - <span className="text-slate-500">{m.provider}</span>
                          <p className="text-slate-500">{m.description}</p>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-semibold text-rose-600">
                            {formatCurrencyBRL(m.amount_cents)}
                          </span>
                          <p className="text-[11px] text-slate-400">
                            Data: {formatDateBR(m.service_date)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* Aba: Multas */}
              <TabsContent value="multas">
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border rounded-lg">
                  {vehicleFines.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      Nenhuma infração registrada para este veículo.
                    </div>
                  ) : (
                    vehicleFines.map((f) => (
                      <div key={f.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {f.infraction}
                          </span>
                          <p className="text-slate-500">
                            Data: {formatDateBR(f.infraction_date)} • Situação: {f.status}
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-rose-600">
                          {formatCurrencyBRL(f.amount_cents)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* Aba: Financeiro do Veículo */}
              <TabsContent value="financeiro" className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-3 border rounded-lg bg-emerald-50/30">
                    <span className="text-xs text-emerald-800 font-semibold block">
                      Receitas Acumuladas
                    </span>
                    <span className="font-mono text-lg font-bold text-emerald-700">
                      {formatCurrencyBRL(vehicleIncomeCents)}
                    </span>
                  </div>
                  <div className="p-3 border rounded-lg bg-rose-50/30">
                    <span className="text-xs text-rose-800 font-semibold block">Custos Totais</span>
                    <span className="font-mono text-lg font-bold text-rose-700">
                      {formatCurrencyBRL(vehicleExpenseCents)}
                    </span>
                  </div>
                  <div className="p-3 border rounded-lg bg-blue-50/30">
                    <span className="text-xs text-blue-800 font-semibold block">
                      Resultado Operacional
                    </span>
                    <span className="font-mono text-lg font-bold text-blue-700">
                      {formatCurrencyBRL(vehicleIncomeCents - vehicleExpenseCents)}
                    </span>
                  </div>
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
            <DialogTitle>
              {editingVehicle ? 'Editar Veículo' : 'Cadastrar Novo Veículo'}
            </DialogTitle>
            <DialogDescription>
              Preencha os dados cadastrais do veículo para controle de locação e custos
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="brand">Marca *</Label>
                <Input
                  id="brand"
                  required
                  placeholder="Ex: Fiat, Chevrolet, Volkswagen"
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="model">Modelo *</Label>
                <Input
                  id="model"
                  required
                  placeholder="Ex: Onix, Gol, HB20"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="plate">Placa *</Label>
                <Input
                  id="plate"
                  required
                  placeholder="Ex: ABC1D23"
                  className="font-mono uppercase"
                  value={formData.plate}
                  onChange={(e) =>
                    setFormData({ ...formData, plate: e.target.value.toUpperCase() })
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="year">Ano de Fabricação *</Label>
                <Input
                  id="year"
                  type="number"
                  required
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="color">Cor</Label>
                <Input
                  id="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="renavam">RENAVAM</Label>
                <Input
                  id="renavam"
                  placeholder="11 dígitos"
                  value={formData.renavam}
                  onChange={(e) => setFormData({ ...formData, renavam: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="chassis">Chassi</Label>
                <Input
                  id="chassis"
                  placeholder="17 caracteres"
                  value={formData.chassis}
                  onChange={(e) => setFormData({ ...formData, chassis: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="odometer">Km Atual *</Label>
                <Input
                  id="odometer"
                  type="number"
                  required
                  value={formData.odometer_km}
                  onChange={(e) =>
                    setFormData({ ...formData, odometer_km: Number(e.target.value) })
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="dailyRate">Diária Sugerida (R$)</Label>
                <Input
                  id="dailyRate"
                  type="number"
                  step="0.01"
                  value={formData.daily_rate_cents / 100}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      daily_rate_cents: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="acquisition">Valor Aquisição (R$)</Label>
                <Input
                  id="acquisition"
                  type="number"
                  step="0.01"
                  value={formData.acquisition_value_cents / 100}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      acquisition_value_cents: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="status">Status do Veículo</Label>
                <Select
                  value={formData.status}
                  onValueChange={(val: Vehicle['status']) =>
                    setFormData({ ...formData, status: val })
                  }
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="disponivel">Disponível</SelectItem>
                    <SelectItem value="alugado">Alugado</SelectItem>
                    <SelectItem value="manutencao">Em Manutenção</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="insurance">Seguro Anual (R$)</Label>
                <Input
                  id="insurance"
                  type="number"
                  step="0.01"
                  value={formData.insurance_cents / 100}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      insurance_cents: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                placeholder="Detalhes sobre garantia, acessórios, rastreador, etc."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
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
                {isSubmitting ? 'Salvando...' : 'Salvar Veículo'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
