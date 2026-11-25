import React, { useEffect, useState, useTransition } from 'react'
import {
  Wrench,
  Plus,
  Search,
  Calendar,
  AlertTriangle,
  CheckCircle2,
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
import { formatCurrencyBRL, formatDateBR, formatKm } from '@/lib/formatters'
import type { Maintenance, Vehicle } from '@/types/fleet'
import { toast } from 'sonner'

export default function MaintenancesPage() {
  const [maintenances, setMaintenances] = useState<Maintenance[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('todos')

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Form State
  const [formData, setFormData] = useState({
    vehicle: '',
    service_type: 'Revisão Preventiva',
    description: 'Troca de óleo 5W30, filtro de óleo, filtro de ar e combustível.',
    provider: 'Oficina Central AutoCenter',
    service_date: new Date().toISOString().slice(0, 10),
    amount_cents: 48000,
    next_service_date: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
    next_odometer_km: 45000,
    status: 'agendada' as Maintenance['status'],
  })

  const loadData = async () => {
    try {
      const [m, v] = await Promise.all([fleetApi.listMaintenances(), fleetApi.listVehicles()])
      startTransition(() => {
        setMaintenances(m)
        setVehicles(v)
      })
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar manutenções.')
    }
  }

  useEffect(() => {
    document.title = 'Manutenções | Gestão de Locação de Veículos'
    loadData()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await fleetApi.createMaintenance(formData)
      toast.success('Registro de manutenção salvo com sucesso!')
      setIsDialogOpen(false)
      loadData()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar manutenção.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateStatus = async (id: string, newStatus: Maintenance['status']) => {
    try {
      await fleetApi.updateMaintenance(id, { status: newStatus })
      toast.success(`Status atualizado para ${newStatus}!`)
      loadData()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao atualizar status.')
    }
  }

  const filtered = maintenances.filter((m) => {
    const term = search.toLowerCase()
    const plate = m.expand?.vehicle?.plate?.toLowerCase() || ''
    const desc = m.description.toLowerCase()
    const prov = m.provider.toLowerCase()
    const matchesSearch = plate.includes(term) || desc.includes(term) || prov.includes(term)
    const matchesStatus = statusFilter === 'todos' || m.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Wrench className="w-6 h-6 text-blue-700" />
            Manutenções e Alertas Preventivos
          </h1>
          <p className="text-sm text-slate-500">
            Controle de revisões preventivas, reparos corretivos, oficinas e custos por veículo
          </p>
        </div>

        <Button
          onClick={() => {
            if (vehicles.length > 0) {
              setFormData((prev) => ({ ...prev, vehicle: vehicles[0].id }))
            }
            setIsDialogOpen(true)
          }}
          className="bg-blue-700 hover:bg-blue-800 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Registrar Manutenção
        </Button>
      </div>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por placa, serviço ou oficina..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white dark:bg-slate-900"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px] bg-white dark:bg-slate-900">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            <SelectItem value="agendada">Agendada</SelectItem>
            <SelectItem value="concluida">Concluída</SelectItem>
            <SelectItem value="cancelada">Cancelada</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela de Manutenções */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Veículo / Placa</TableHead>
                <TableHead>Tipo de Serviço</TableHead>
                <TableHead>Oficina / Fornecedor</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Próxima Revisão</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                    Nenhum registro de manutenção encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-mono text-xs">
                      {formatDateBR(m.service_date)}
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      {m.expand?.vehicle?.brand} {m.expand?.vehicle?.model}{' '}
                      <span className="font-mono ml-1 px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {m.expand?.vehicle?.plate}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="font-semibold">{m.service_type}</span>
                      <p className="text-slate-500 text-[11px] truncate max-w-xs">
                        {m.description}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                      {m.provider}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-rose-600">
                      {formatCurrencyBRL(m.amount_cents)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {m.next_service_date && (
                        <span className="block font-mono">{formatDateBR(m.next_service_date)}</span>
                      )}
                      {m.next_odometer_km && (
                        <span className="text-[11px] text-slate-400">
                          {formatKm(m.next_odometer_km)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          m.status === 'concluida'
                            ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                            : m.status === 'agendada'
                              ? 'border-amber-500 text-amber-700 bg-amber-50'
                              : 'border-slate-300 text-slate-500'
                        }
                      >
                        {m.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {m.status === 'agendada' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-emerald-700 hover:bg-emerald-50 h-7 text-xs"
                          onClick={() => handleUpdateStatus(m.id, 'concluida')}
                        >
                          Concluir
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Diálogo de Nova Manutenção */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Manutenção de Veículo</DialogTitle>
            <DialogDescription>
              Lance custos de peças, oficina e agende a próxima revisão preventiva
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="vehMaint">Veículo *</Label>
                <Select
                  value={formData.vehicle}
                  onValueChange={(val) => setFormData({ ...formData, vehicle: val })}
                >
                  <SelectTrigger id="vehMaint">
                    <SelectValue placeholder="Selecione o veículo" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.brand} {v.model} - {v.plate}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="serviceType">Tipo de Manutenção *</Label>
                <Select
                  value={formData.service_type}
                  onValueChange={(val) => setFormData({ ...formData, service_type: val })}
                >
                  <SelectTrigger id="serviceType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Revisão Preventiva">Revisão Preventiva</SelectItem>
                    <SelectItem value="Troca de Óleo e Filtros">Troca de Óleo e Filtros</SelectItem>
                    <SelectItem value="Pneus e Alinhamento">Pneus e Alinhamento</SelectItem>
                    <SelectItem value="Freios e Suspensão">Freios e Suspensão</SelectItem>
                    <SelectItem value="Bateria e Elétrica">Bateria e Elétrica</SelectItem>
                    <SelectItem value="Reparo Corretivo / Mecânica">
                      Reparo Corretivo / Mecânica
                    </SelectItem>
                    <SelectItem value="Outras Manutenções">Outras</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="dateMaint">Data do Serviço</Label>
                <Input
                  id="dateMaint"
                  type="date"
                  value={formData.service_date}
                  onChange={(e) => setFormData({ ...formData, service_date: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="amountMaint">Valor Total (R$) *</Label>
                <Input
                  id="amountMaint"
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
                <Label htmlFor="statusMaint">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(val: Maintenance['status']) =>
                    setFormData({ ...formData, status: val })
                  }
                >
                  <SelectTrigger id="statusMaint">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="agendada">Agendada</SelectItem>
                    <SelectItem value="concluida">Concluída</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="providerMaint">Oficina / Prestador de Serviço *</Label>
              <Input
                id="providerMaint"
                required
                placeholder="Nome da oficina ou concessionária"
                value={formData.provider}
                onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="descMaint">Descrição dos Serviços e Peças</Label>
              <Textarea
                id="descMaint"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 border-t">
              <div className="space-y-1">
                <Label htmlFor="nextDate">Data da Próxima Revisão</Label>
                <Input
                  id="nextDate"
                  type="date"
                  value={formData.next_service_date}
                  onChange={(e) => setFormData({ ...formData, next_service_date: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="nextKm">Km da Próxima Revisão</Label>
                <Input
                  id="nextKm"
                  type="number"
                  value={formData.next_odometer_km}
                  onChange={(e) =>
                    setFormData({ ...formData, next_odometer_km: Number(e.target.value) })
                  }
                />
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
                {isSubmitting ? 'Salvando...' : 'Salvar Manutenção'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
