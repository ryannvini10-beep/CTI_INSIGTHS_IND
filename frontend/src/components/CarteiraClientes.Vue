<template>
  <section class="mt-6">
    <div class="mb-4">
      <h2 class="text-lg font-bold text-[#0F172A]">Carteira de clientes</h2>
      <p class="mt-1 text-xs text-slate-500">
        Faturamento por cliente, calculado a partir dos registros importados
      </p>
    </div>

    <!-- SEM DADOS -->
    <div
      v-if="!carteira.length"
      class="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500"
    >
      Importe uma planilha com as colunas de cliente e valor para ver a carteira.
    </div>

    <template v-else>
      <!-- INDICADORES -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article
          v-for="item in resumo"
          :key="item.titulo"
          class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <p class="text-sm text-slate-500">{{ item.titulo }}</p>
          <p class="mt-2 text-2xl font-bold tabular-nums text-[#0F172A]">{{ item.valor }}</p>
          <p class="mt-1 truncate text-xs text-slate-400">{{ item.detalhe }}</p>
        </article>
      </div>

      <!-- TOP 10 -->
      <article class="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 class="mb-4 font-bold text-[#0F172A]">10 maiores clientes</h3>
        <div class="h-[340px]">
          <Bar :data="dadosTop" :options="opcoesTop" />
        </div>
      </article>

      <!-- TABELA -->
      <article class="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="font-bold text-[#0F172A]">Todos os clientes</h3>
            <p class="mt-1 text-xs text-slate-500">
              Curva ABC: A concentra os primeiros 80% do faturamento, B os 15% seguintes e C o restante
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <input
              v-model="busca"
              type="search"
              placeholder="Buscar cliente"
              aria-label="Buscar cliente"
              class="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <select
              v-model="classe"
              aria-label="Filtrar por classe"
              class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Todas as classes</option>
              <option value="A">Classe A</option>
              <option value="B">Classe B</option>
              <option value="C">Classe C</option>
            </select>
          </div>
        </div>

        <div class="max-h-96 overflow-auto">
          <table class="w-full min-w-[640px] text-sm">
            <thead class="sticky top-0 bg-white text-left text-xs text-slate-500">
              <tr class="border-b border-slate-200">
                <th class="py-2 pr-3">Cliente</th>
                <th class="px-3 py-2 text-right">Faturamento</th>
                <th class="px-3 py-2 text-right">Participação</th>
                <th class="px-3 py-2">Segmento</th>
                <th class="px-3 py-2">Consultor</th>
                <th class="px-3 py-2">Contratação</th>
                <th class="py-2 pl-3 text-center">Curva ABC</th>
              </tr>
            </thead>
            <tbody class="tabular-nums">
              <tr v-for="c in filtrados" :key="c.nome" class="border-b border-slate-100 hover:bg-slate-50">
                <td class="py-2.5 pr-3 font-medium text-[#0F172A]">{{ c.nome }}</td>
                <td class="px-3 py-2.5 text-right">{{ moeda(c.total) }}</td>
                <td class="px-3 py-2.5 text-right">{{ percentual(c.participacao) }}</td>
                <td class="px-3 py-2.5">{{ c.segmento || '-' }}</td>
                <td class="px-3 py-2.5">{{ c.consultor || '-' }}</td>
                <td class="px-3 py-2.5">
                  {{ c.contratacao !== null ? new Date(c.contratacao).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '-' }}
                </td>
                <td class="py-2.5 pl-3 text-center">
                  <span class="rounded-md px-2 py-0.5 text-xs font-bold" :class="coresClasse[c.classe]">
                    {{ c.classe }}
                  </span>
                </td>
              </tr>
              <tr v-if="!filtrados.length">
                <td colspan="7" class="py-6 text-center text-slate-500">Nenhum cliente com esse filtro.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>
    </template>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { Chart as ChartJS, Tooltip, CategoryScale, LinearScale, BarElement } from 'chart.js'
import { Bar } from 'vue-chartjs'

ChartJS.register(Tooltip, CategoryScale, LinearScale, BarElement)

const props = defineProps({
  registros: { type: Array, default: () => [] }
})

const busca = ref('')
const classe = ref('')

const coresClasse = {
  A: 'bg-teal-50 text-teal-700',
  B: 'bg-blue-50 text-blue-700',
  C: 'bg-slate-100 text-slate-600'
}

// Nomes de coluna aceitos (sem acento, espaço ou "_"). Ajuste conforme sua planilha.
const COLUNAS = {
  cliente: ['cliente', 'nomecliente', 'nomedocliente', 'razaosocial', 'nome'],
  valor: ['faturamentoanual', 'valortotal', 'faturamento', 'valor', 'total', 'valorvenda', 'receita'],
  data: ['datacontratacao', 'datavenda', 'datacompra', 'dataemissao', 'data'],
  segmento: ['segmento'],
  consultor: ['consultor', 'nomeconsultor']
}

const normalizar = (texto) =>
  String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

function campo(linha, tipo) {
  const chaves = Object.keys(linha)
  for (const nome of COLUNAS[tipo]) {
    const chave = chaves.find((k) => normalizar(k) === nome)
    if (chave) return linha[chave]
  }
}

// Aceita 1234.5, "1234.50", "1.234,50" e "R$ 1.234,50"
function paraNumero(v) {
  if (typeof v === 'number') return v
  let s = String(v ?? '').replace(/[^\d,.-]/g, '')
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  return s ? Number(s) : NaN
}

// Aceita "dd/mm/aaaa" e "aaaa-mm-dd"
function paraData(v) {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.getTime()
  const s = String(v ?? '')
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  const t = Date.parse(br ? `${br[3]}-${br[2]}-${br[1]}` : s.slice(0, 10))
  return Number.isNaN(t) ? null : t
}

const carteira = computed(() => {
  const mapa = new Map()

  for (const linha of props.registros) {
    const nome = String(campo(linha, 'cliente') ?? '').trim()
    const valor = paraNumero(campo(linha, 'valor'))
    if (!nome || !Number.isFinite(valor)) continue

    const id = nome.toLocaleLowerCase('pt-BR')
    const c = mapa.get(id) || { nome, total: 0, segmento: '', consultor: '', contratacao: null }
    c.total += valor
    c.segmento ||= String(campo(linha, 'segmento') ?? '').trim()
    c.consultor ||= String(campo(linha, 'consultor') ?? '').trim()
    const data = paraData(campo(linha, 'data'))
    if (data !== null && (c.contratacao === null || data < c.contratacao)) c.contratacao = data
    mapa.set(id, c)
  }

  const lista = [...mapa.values()].sort((a, b) => b.total - a.total)
  const geral = lista.reduce((soma, c) => soma + c.total, 0)
  let acumulado = 0

  return lista.map((c) => {
    const antes = geral > 0 ? acumulado / geral : 0
    acumulado += c.total
    return {
      ...c,
      participacao: geral > 0 ? c.total / geral : 0,
      classe: antes < 0.8 ? 'A' : antes < 0.95 ? 'B' : 'C'
    }
  })
})

const filtrados = computed(() =>
  carteira.value.filter(
    (c) => normalizar(c.nome).includes(normalizar(busca.value)) && (!classe.value || c.classe === classe.value)
  )
)

const moeda = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const percentual = (v) => v.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 1 })

const resumo = computed(() => {
  const lista = carteira.value
  const total = lista.reduce((s, c) => s + c.total, 0)

  return [
    { titulo: 'Faturamento anual total', valor: moeda(total), detalhe: 'Soma de todos os clientes' },
    { titulo: 'Clientes na carteira', valor: lista.length.toLocaleString('pt-BR'), detalhe: `${lista.filter((c) => c.classe === 'A').length} na classe A` },
    { titulo: 'Média por cliente', valor: moeda(lista.length ? total / lista.length : 0), detalhe: 'Faturamento anual' },
    { titulo: 'Maior cliente', valor: percentual(lista[0]?.participacao || 0), detalhe: lista[0]?.nome }
  ]
})

const dadosTop = computed(() => ({
  labels: carteira.value.slice(0, 10).map((c) => c.nome),
  datasets: [
    {
      label: 'Faturamento',
      data: carteira.value.slice(0, 10).map((c) => c.total),
      backgroundColor: '#2563EB',
      borderRadius: 5,
      maxBarThickness: 22
    }
  ]
}))

const opcoesTop = {
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { callbacks: { label: (ctx) => moeda(ctx.parsed.x) } }
  },
  scales: {
    x: { beginAtZero: true, grid: { color: '#E2E8F0' }, ticks: { callback: (v) => moeda(Number(v)) } },
    y: { grid: { display: false } }
  }
}
</script>