import React, { useEffect, useState, useTransition } from 'react'
import {
  AlertTriangle,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  Calendar,
  DollarSign,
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
import { useAuth } from '@/context/AuthContext'
import { formatCurrencyBRL, formatDateBR } from '@/lib/formatters'
import type { Fine, Vehicle, Client, Contract } from '@/types/fleet'
import { toast } from 'sonner'

export default function FinesPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'administrador'

  const [fines, setFines] = useState<Fine[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('todos')

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [selectedFine, setSelectedFine] = useState<Fine | null>(null)
  const [confirmClientId, setConfirmClientId] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Form State
  const [formData, setFormData] = useState({
    vehicle: '',
    contract: '',
    suggested_client: '',
    infraction: 'Velocidade superior à máxima permitida em até 20%',
    infraction_date: new Date().toISOString().slice(0, 10),
    due_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    amount_cents: 13016,
    status: 'pendente' as Fine['status'],
  })

  const loadData = async () => {
    try {
      const [fn, v, c, ctr] = await Promise.all([
        fleetApi.listFines(),
        fleetApi.listVehicles(),
        fleetApi.listClients(),
        fleetApi.listContracts(),
      ])
      startTransition(() => {
        setFines(fn)
        setVehicles(v)
        setClients(c)
        setContracts(ctr)
      })
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar multas.')
    }
  }

  useEffect(() => {
    document.title = 'Multas | Gestão de Locação de Veículos'
    loadData()
  }, [])

  // Sugestão automática de condutor conforme veículo e data
  const handleVehicleOrDateChange = (vehicleId: string, dateStr: string) => {
    const matchingContract = contracts.find(
      (c) => c.vehicle === vehicleId && c.start_date <= dateStr && c.end_date >= dateStr,
    )

    setFormData((prev) => ({
      ...prev,
      vehicle: vehicleId,
      infraction_date: dateStr,
      contract: matchingContract?.id || '',
      suggested_client: matchingContract?.client || '',
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await fleetApi.createFine(formData)
      toast.success('Multa lançada com sucesso! Aguardando confirmação do administrador.')
      setIsDialogOpen(false)
      loadData()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao cadastrar multa.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleOpenConfirm = (fine: Fine) => {
    setSelectedFine(fine)
    setConfirmClientId(fine.suggested_client || clients[0]?.id || '')
    setIsConfirmOpen(true)
  }

  const handleConfirmClient = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFine) return
    setIsSubmitting(true)
    try {
      await fleetApi.confirmFineClient(selectedFine.id, confirmClientId)
      toast.success('Condutor responsável confirmado pelo administrador!')
      setIsConfirmOpen(false)
      loadData()
    } catch (err: unknown) {
      console.error(err)
      const msg = err instanceof Error ? err.message : 'Falha na confirmação.'
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const filtered = fines.filter((f) => {
    const term = search.toLowerCase()
    const plate = f.expand?.vehicle?.plate?.toLowerCase() || ''
    const inf = f.infraction.toLowerCase()
    const client =
      f.expand?.assigned_client?.full_name?.toLowerCase() ||
      f.expand?.suggested_client?.full_name?.toLowerCase() ||
      ''
    const matchesSearch = plate.includes(term) || inf.includes(term) || client.includes(term)
    const matchesStatus = statusFilter === 'todos' || f.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-blue-700" />
            Gestão de Multas e Infrações
          </h1>
          <p className="text-sm text-slate-500">
            Sugestão de condutor conforme contrato de locação com confirmação obrigatória de
            administrador
          </p>
        </div>

        <Button
          onClick={() => {
            if (vehicles.length > 0) {
              handleVehicleOrDateChange(vehicles[0].id, formData.infraction_date)
            }
            setIsDialogOpen(true)
          }}
          className="bg-blue-700 hover:bg-blue-800 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Lançar Multa
        </Button>
      </div>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por placa, condutor ou infração..."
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
            <SelectItem value="pendente">Aguardando Confirmação</SelectItem>
            <SelectItem value="confirmada">Confirmada</SelectItem>
            <SelectItem value="paga">Paga</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela de Multas */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data Infração</TableHead>
                <TableHead>Veículo / Placa</TableHead>
                <TableHead>Infração Cometida</TableHead>
                <TableHead>Condutor Responsável</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                    Nenhuma multa registrada.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((f) => {
                  const assigned = f.expand?.assigned_client
                  const suggested = f.expand?.suggested_client

                  return (
                    <TableRow key={f.id}>
                      <TableCell className="font-mono text-xs">
                        {formatDateBR(f.infraction_date)}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        {f.expand?.vehicle?.brand} {f.expand?.vehicle?.model}{' '}
                        <span className="font-mono ml-1 px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                          {f.expand?.vehicle?.plate}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-medium max-w-xs truncate">
                        {f.infraction}
                      </TableCell>
                      <TableCell className="text-xs">
                        {assigned ? (
                          <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            {assigned.full_name}
                          </span>
                        ) : suggested ? (
                          <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[11px] font-medium flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Sugerido: {suggested.full_name}
                          </span>
                        ) : (
                          <span className="text-slate-400">Não identificado</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-bold text-rose-600">
                        {formatCurrencyBRL(f.amount_cents)}
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {formatDateBR(f.due_date)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            f.status === 'confirmada'
                              ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                              : f.status === 'pendente'
                                ? 'border-amber-500 text-amber-700 bg-amber-50'
                                : 'border-slate-400'
                          }
                        >
                          {f.status === 'pendente'
                            ? 'Aguardando Admin'
                            : f.status === 'confirmada'
                              ? 'Confirmada'
                              : f.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {f.status === 'pendente' && isAdmin && (
                          <Button
                            size="sm"
                            className="bg-blue-700 hover:bg-blue-800 text-white h-7 text-xs"
                            onClick={() => handleOpenConfirm(f)}
                          >
                            <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                            Confirmar
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Diálogo de Lançamento de Multa */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Lançar Infração de Trânsito</DialogTitle>
            <DialogDescription>
              O sistema sugere automaticamente o cliente locatário com base nas datas do contrato.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="fineVeh">Veículo Infrator *</Label>
                <Select
                  value={formData.vehicle}
                  onValueChange={(val) => handleVehicleOrDateChange(val, formData.infraction_date)}
                >
                  <SelectTrigger id="fineVeh">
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
                <Label htmlFor="fineDate">Data e Hora da Infração *</Label>
                <Input
                  id="fineDate"
                  type="date"
                  required
                  value={formData.infraction_date}
                  onChange={(e) => handleVehicleOrDateChange(formData.vehicle, e.target.value)}
                />
              </div>
            </div>

            {formData.suggested_client && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs flex items-center justify-between">
                <div>
                  <span className="font-bold text-blue-900 block">
                    Condutor Sugerido pelo Contrato:
                  </span>
                  <p className="text-blue-800">
                    {clients.find((c) => c.id === formData.suggested_client)?.full_name}
                  </p>
                </div>
                <Badge variant="outline" className="border-blue-400 text-blue-800">
                  Período Compatível
                </Badge>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="fineInf">Descrição da Infração *</Label>
              <Input
                id="fineInf"
                required
                value={formData.infraction}
                onChange={(e) => setFormData({ ...formData, infraction: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="fineAmount">Valor da Multa (R$) *</Label>
                <Input
                  id="fineAmount"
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
                <Label htmlFor="fineDue">Prazo Limite para Indicação</Label>
                <Input
                  id="fineDue"
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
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
                {isSubmitting ? 'Salvando...' : 'Lançar Infração'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Diálogo de Confirmação do Administrador */}
      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar Condutor Responsável</DialogTitle>
            <DialogDescription>
              Ação exclusiva de Administrador: confirme o cliente que responderá pelos pontos e
              reembolso da multa.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmClient} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="confirmClientSelect">Cliente Responsável *</Label>
              <Select value={confirmClientId} onValueChange={setConfirmClientId}>
                <SelectTrigger id="confirmClientSelect">
                  <SelectValue />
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

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsConfirmOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-700 hover:bg-blue-800 text-white"
              >
                {isSubmitting ? 'Confirmando...' : 'Confirmar Atribuição'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
