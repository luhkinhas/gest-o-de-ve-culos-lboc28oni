import React, { useEffect, useState, useTransition } from 'react'
import {
  ClipboardCheck,
  Plus,
  Search,
  Fuel,
  Printer,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft,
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
import { formatDateBR, formatKm } from '@/lib/formatters'
import type { Inspection, Contract, Vehicle, FuelLevel } from '@/types/fleet'
import { toast } from 'sonner'

export default function InspectionsPage() {
  const [inspections, setInspections] = useState<Inspection[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('todos')
  const [selectedInspection, setSelectedInspection] = useState<Inspection | null>(null)

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Form State
  const [formData, setFormData] = useState({
    contract: '',
    vehicle: '',
    client: '',
    type: 'entrega' as Inspection['type'],
    inspection_date: new Date().toISOString().slice(0, 10),
    odometer_km: 45000,
    fuel_level: 'cheio' as FuelLevel,
    damages: 'Sem avarias visíveis. Pneus em bom estado.',
    accessories: 'Manual, chave reserva, macaco, triângulo e chave de roda presentes.',
    client_confirmed: true,
  })

  const loadData = async () => {
    try {
      const [insp, ctr, v] = await Promise.all([
        fleetApi.listInspections(),
        fleetApi.listContracts(),
        fleetApi.listVehicles(),
      ])
      startTransition(() => {
        setInspections(insp)
        setContracts(ctr)
        setVehicles(v)
      })
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar vistorias.')
    }
  }

  useEffect(() => {
    document.title = 'Vistorias | Gestão de Locação de Veículos'
    loadData()
  }, [])

  const handleContractSelect = (contractId: string) => {
    const ctr = contracts.find((c) => c.id === contractId)
    if (ctr) {
      const v = vehicles.find((veh) => veh.id === ctr.vehicle)
      setFormData((prev) => ({
        ...prev,
        contract: ctr.id,
        vehicle: ctr.vehicle,
        client: ctr.client,
        odometer_km: v?.odometer_km || 30000,
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await fleetApi.createInspection(formData)
      toast.success('Laudo de vistoria registrado com sucesso!')
      setIsDialogOpen(false)
      loadData()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar vistoria.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const filtered = inspections.filter((i) => {
    const term = search.toLowerCase()
    const plate = i.expand?.vehicle?.plate?.toLowerCase() || ''
    const client = i.expand?.client?.full_name?.toLowerCase() || ''
    const matchesSearch = plate.includes(term) || client.includes(term)
    const matchesType = typeFilter === 'todos' || i.type === typeFilter
    return matchesSearch && matchesType
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-blue-700" />
            Laudos de Vistoria (Entrega × Devolução)
          </h1>
          <p className="text-sm text-slate-500">
            Acompanhamento de quilometragem, combustível, pneus, avarias e confirmação do cliente
          </p>
        </div>

        <Button
          onClick={() => {
            if (contracts.length > 0) {
              handleContractSelect(contracts[0].id)
            }
            setIsDialogOpen(true)
          }}
          className="bg-blue-700 hover:bg-blue-800 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Vistoria
        </Button>
      </div>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por placa do veículo ou cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white dark:bg-slate-900"
          />
        </div>

        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px] bg-white dark:bg-slate-900">
            <SelectValue placeholder="Tipo de vistoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todas as vistorias</SelectItem>
            <SelectItem value="entrega">Entrega (Início)</SelectItem>
            <SelectItem value="devolucao">Devolução (Encerramento)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela de Vistorias */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Veículo / Placa</TableHead>
                <TableHead>Locatário</TableHead>
                <TableHead>Quilometragem</TableHead>
                <TableHead>Combustível</TableHead>
                <TableHead>Confirmação</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                    Nenhum laudo de vistoria cadastrado.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((i) => (
                  <TableRow
                    key={i.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedInspection(i)}
                  >
                    <TableCell className="font-mono text-xs">
                      {formatDateBR(i.inspection_date)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          i.type === 'entrega'
                            ? 'border-blue-500 text-blue-700 bg-blue-50'
                            : 'border-emerald-500 text-emerald-700 bg-emerald-50'
                        }
                      >
                        {i.type === 'entrega' ? 'Entrega' : 'Devolução'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      {i.expand?.vehicle?.brand} {i.expand?.vehicle?.model}{' '}
                      <span className="font-mono ml-1 px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {i.expand?.vehicle?.plate}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">
                      {i.expand?.client?.full_name || 'Locatário'}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatKm(i.odometer_km)}</TableCell>
                    <TableCell className="text-xs font-semibold capitalize flex items-center gap-1">
                      <Fuel className="w-3.5 h-3.5 text-slate-400" />
                      {i.fuel_level}
                    </TableCell>
                    <TableCell>
                      {i.client_confirmed ? (
                        <span className="inline-flex items-center text-xs text-emerald-700 font-semibold gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Assinado
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Pendente</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-blue-700"
                        onClick={() => setSelectedInspection(i)}
                      >
                        Ver Laudo
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Relatório / Detalhe de Vistoria para Impressão */}
      {selectedInspection && (
        <Card className="border-blue-200 bg-white dark:bg-slate-900 shadow-md print:border-none print:shadow-none">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-blue-700 uppercase">
                    Laudo de {selectedInspection.type}
                  </Badge>
                  <CardTitle className="text-lg font-bold">
                    {selectedInspection.expand?.vehicle?.brand}{' '}
                    {selectedInspection.expand?.vehicle?.model} (
                    {selectedInspection.expand?.vehicle?.plate})
                  </CardTitle>
                </div>
                <CardDescription className="mt-1">
                  Data: {formatDateBR(selectedInspection.inspection_date)} • Locatário:{' '}
                  {selectedInspection.expand?.client?.full_name}
                </CardDescription>
              </div>

              <div className="flex items-center gap-2 print:hidden">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="w-4 h-4 mr-1" />
                  Imprimir Laudo PDF
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setSelectedInspection(null)}>
                  Fechar
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6 space-y-4 text-xs">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="text-slate-500 block">Odômetro / Km</span>
                <span className="font-mono text-sm font-semibold">
                  {formatKm(selectedInspection.odometer_km)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="text-slate-500 block">Nível de Combustível</span>
                <span className="text-sm font-semibold capitalize flex items-center gap-1">
                  <Fuel className="w-4 h-4 text-slate-500" />
                  {selectedInspection.fuel_level}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="text-slate-500 block">Assinatura Cliente</span>
                <span className="text-sm font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Confirmada
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="text-slate-500 block">Contrato</span>
                <span className="font-mono text-sm font-semibold text-blue-700">
                  {selectedInspection.expand?.contract?.contract_number || 'Vinculado'}
                </span>
              </div>
            </div>

            <div className="p-3 border rounded-lg space-y-1">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Condições de Lataria, Vidros, Pneus e Avarias:
              </span>
              <p className="text-slate-600 dark:text-slate-300">
                {selectedInspection.damages || 'Nenhuma avaria apontada.'}
              </p>
            </div>

            <div className="p-3 border rounded-lg space-y-1">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Acessórios, Equipamentos e Chaves:
              </span>
              <p className="text-slate-600 dark:text-slate-300">
                {selectedInspection.accessories || 'Itens padrão conferidos e em ordem.'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Diálogo de Nova Vistoria */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Laudo de Vistoria</DialogTitle>
            <DialogDescription>
              Checklist de entrega ou devolução do veículo ao locatário
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="contractInsp">Contrato *</Label>
                <Select
                  value={formData.contract}
                  onValueChange={(val) => handleContractSelect(val)}
                >
                  <SelectTrigger id="contractInsp">
                    <SelectValue placeholder="Selecione o contrato" />
                  </SelectTrigger>
                  <SelectContent>
                    {contracts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.contract_number} ({c.expand?.vehicle?.plate})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="typeInsp">Tipo de Vistoria</Label>
                <Select
                  value={formData.type}
                  onValueChange={(val: Inspection['type']) =>
                    setFormData({ ...formData, type: val })
                  }
                >
                  <SelectTrigger id="typeInsp">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entrega">Entrega (Início da Locação)</SelectItem>
                    <SelectItem value="devolucao">Devolução (Encerramento)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="dateInsp">Data da Vistoria</Label>
                <Input
                  id="dateInsp"
                  type="date"
                  value={formData.inspection_date}
                  onChange={(e) => setFormData({ ...formData, inspection_date: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="odometerInsp">Km no Painel *</Label>
                <Input
                  id="odometerInsp"
                  type="number"
                  required
                  value={formData.odometer_km}
                  onChange={(e) =>
                    setFormData({ ...formData, odometer_km: Number(e.target.value) })
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="fuelInsp">Nível Combustível</Label>
                <Select
                  value={formData.fuel_level}
                  onValueChange={(val: FuelLevel) => setFormData({ ...formData, fuel_level: val })}
                >
                  <SelectTrigger id="fuelInsp">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="reserva">Reserva</SelectItem>
                    <SelectItem value="1/4">1/4 Tanque</SelectItem>
                    <SelectItem value="1/2">1/2 Tanque</SelectItem>
                    <SelectItem value="3/4">3/4 Tanque</SelectItem>
                    <SelectItem value="cheio">Tanque Cheio</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="damagesInsp">Avarias, Pneus e Lataria</Label>
              <Textarea
                id="damagesInsp"
                value={formData.damages}
                onChange={(e) => setFormData({ ...formData, damages: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="accInsp">Equipamentos e Acessórios</Label>
              <Input
                id="accInsp"
                value={formData.accessories}
                onChange={(e) => setFormData({ ...formData, accessories: e.target.value })}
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
                {isSubmitting ? 'Salvando...' : 'Registrar Vistoria'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
