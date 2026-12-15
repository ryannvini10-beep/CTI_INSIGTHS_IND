import { defineStore } from 'pinia'
import * as XLSX from 'xlsx'

const MAX_SIZE = 20 * 1024 * 1024

// Mesmas regras do cida/limpeza.py: se mudar lá, mude aqui também.
const COLUNAS = [
  'codigo_cliente', 'nome_cliente', 'consultor', 'segmento', 'nivel_cliente',
  'faturamento_anual', 'servicos_contratados', 'data_contratacao', 'cidade', 'uf'
]
const OBRIGATORIAS = COLUNAS.slice(0, 8)

const SEGMENTOS = {
  ind: 'Indústria', industria: 'Indústria', industrial: 'Indústria',
  com: 'Comércio', comercio: 'Comércio',
  serv: 'Serviços', servico: 'Serviços', servicos: 'Serviços',
  saude: 'Saúde',
  edu: 'Educação', educacao: 'Educação',
  tec: 'Tecnologia', ti: 'Tecnologia', tecnologia: 'Tecnologia'
}
const SERVICOS = {
  'internet dedicada': 'Internet Dedicada', 'link empresarial': 'Link Empresarial',
  firewall: 'Firewall', backup: 'Backup', mpls: 'MPLS', cloud: 'Cloud'
}
const NIVEIS = ['A', 'B', 'C']
const PARTICULAS = ['de', 'da', 'do', 'das', 'dos', 'e']

const semAcento = texto => String(texto).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const simples = texto => semAcento(texto).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const limpar = valor => String(valor ?? '').replace(/\s+/g, ' ').trim()
const vazio = valor => limpar(valor) === ''

const titulo = texto =>
  texto
    .toLowerCase()
    .split(' ')
    .map((p, i) => (i > 0 && PARTICULAS.includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(' ')

// Mesmo comportamento do parse_numero
function paraNumero(valor) {
  if (typeof valor === 'number') return valor
  let t = String(valor).replace(/R\$|\s/g, '')
  if (!/^-?[0-9.,]+$/.test(t)) return NaN
  if (t.includes('.') && t.includes(',')) {
    t = t.lastIndexOf(',') > t.lastIndexOf('.')
      ? t.replace(/\./g, '').replace(',', '.')
      : t.replace(/,/g, '')
  } else if (t.includes(',')) {
    t = t.split(',').length > 2 ? t.replace(/,/g, '') : t.replace(',', '.')
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, '')
  }
  return Number(t)
}

// Devolve "aaaa-mm-dd" ou null
function paraData(valor) {
  let partes
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null
    // 1h de folga: o SheetJS pode devolver 23:59 do dia anterior
    const d = new Date(valor.getTime() + 3600000)
    partes = [d.getFullYear(), d.getMonth() + 1, d.getDate()]
  } else {
    const s = String(valor).trim()
    const br = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/)
    if (!br && !iso) return null
    partes = (br ? [br[3], br[2], br[1]] : iso.slice(1, 4)).map(Number)
  }
  const [ano, mes, dia] = partes
  const d = new Date(Date.UTC(ano, mes - 1, dia))
  if (d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null
  return d.toISOString().slice(0, 10)
}

function lerCsv(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    // CSV salvo pelo Excel no Windows
    return new TextDecoder('windows-1252').decode(buffer)
  }
}

function readRows(buffer, extension) {
  // raw no CSV evita que "1.500,50" e "05/03/2026" sejam convertidos errado
  const workbook = extension === 'csv'
    ? XLSX.read(lerCsv(buffer), { type: 'string', raw: true })
    : XLSX.read(buffer, { type: 'array', cellDates: true })

  if (!workbook.SheetNames.length) {
    throw new Error('O arquivo não possui nenhuma planilha.')
  }

  return XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], {
    header: 1,
    defval: '',
    raw: true,
    blankrows: true // mantém o número real de cada linha
  })
}

function validarRegistros(rows) {
  // "Código Cliente", "codigoCliente" e "codigo_cliente" são a mesma coluna
  const chave = texto => simples(texto).replace(/ /g, '')
  const headers = (rows[0] || []).map(chave)
  const indice = Object.fromEntries(COLUNAS.map(c => [c, headers.indexOf(chave(c.replace(/_/g, '')))]))

  const faltando = OBRIGATORIAS.filter(c => indice[c] < 0)
  if (faltando.length) {
    throw new Error(`Colunas obrigatórias ausentes: ${faltando.join(', ')}. Encontradas: ${(rows[0] || []).join(', ')}.`)
  }

  const validos = []
  const invalidos = []
  const erros = []
  const codigos = new Set()

  rows.slice(1).forEach((row, index) => {
    if (row.every(vazio)) return

    const linha = index + 2
    const original = Object.fromEntries(COLUNAS.map(c => [c, row[indice[c]] ?? '']))
    const record = { linha }
    for (const c of COLUNAS) record[c] = limpar(original[c])

    const errosDaLinha = []
    const erro = (campo, codigo, mensagem) =>
      errosDaLinha.push({ linha, campo, codigo, mensagem, valor: limpar(original[campo]) })

    for (const c of OBRIGATORIAS) {
      if (vazio(original[c])) erro(c, 'CAMPO_VAZIO', 'Campo obrigatório não preenchido.')
    }

    record.codigo_cliente = record.codigo_cliente.toUpperCase()
    record.consultor = titulo(record.consultor)
    record.nivel_cliente = record.nivel_cliente.toUpperCase()
    record.uf = /^[a-z]{2}$/i.test(record.uf) ? record.uf.toUpperCase() : ''

    if (record.segmento) {
      const oficial = SEGMENTOS[simples(record.segmento)]
      if (oficial) record.segmento = oficial
      else erro('segmento', 'SEGMENTO_DESCONHECIDO', 'Segmento não reconhecido.')
    }

    if (record.nivel_cliente && !NIVEIS.includes(record.nivel_cliente)) {
      erro('nivel_cliente', 'NIVEL_INVALIDO', 'O nível deve ser A, B ou C.')
    }

    if (!vazio(original.faturamento_anual)) {
      const numero = paraNumero(original.faturamento_anual)
      if (!Number.isFinite(numero)) erro('faturamento_anual', 'VALOR_INVALIDO', 'Não é um número.')
      else if (numero < 0) erro('faturamento_anual', 'VALOR_NEGATIVO', 'O faturamento não pode ser negativo.')
      else record.faturamento_anual = numero
    }

    if (!vazio(original.data_contratacao)) {
      const data = paraData(original.data_contratacao)
      if (data) record.data_contratacao = data
      else erro('data_contratacao', 'DATA_INVALIDA', 'Use dd/mm/aaaa ou aaaa-mm-dd.')
    }

    if (record.servicos_contratados) {
      const nomes = record.servicos_contratados
        .split(';')
        .map(limpar)
        .filter(Boolean)
        .map(p => SERVICOS[simples(p)] || titulo(p))
      record.servicos_contratados = [...new Set(nomes)].join('; ')
      if (!nomes.length) erro('servicos_contratados', 'CAMPO_VAZIO', 'Nenhum serviço informado.')
    }

    if (record.codigo_cliente) {
      if (codigos.has(record.codigo_cliente)) {
        erro('codigo_cliente', 'CODIGO_DUPLICADO', 'Código repetido; vale a primeira ocorrência.')
      }
      codigos.add(record.codigo_cliente)
    }

    if (errosDaLinha.length) {
      erros.push(...errosDaLinha)
      invalidos.push(record)
    } else {
      validos.push(record)
    }
  })

  return { validos, invalidos, erros, avisos: [] }
}

export const useUploadStore = defineStore('upload', {
  state: () => ({
    selectedFile: null,
    error: '',
    history: [],
    validationResult: null,
    maxSize: MAX_SIZE,
    allowedExtensions: ['xlsx', 'csv']
  }),

  getters: {
    hasFile: state => state.selectedFile !== null,

    selectedFileName: state => state.selectedFile?.name || '',

    selectedFileSize: state => state.selectedFile?.size || 0,

    totalFiles: state => state.history.length
  },

  actions: {
    async validateFile(file) {
      this.error = ''
      this.validationResult = null
      this.selectedFile = null

      if (!file) {
        this.error = 'Nenhum arquivo foi selecionado.'
        return false
      }

      const extension = file.name.split('.').pop().toLowerCase()

      if (!this.allowedExtensions.includes(extension)) {
        this.error = 'Selecione um arquivo .XLSX ou .CSV.'
        return false
      }

      if (file.size > this.maxSize) {
        this.error = 'O arquivo ultrapassa o limite de 20 MB.'
        return false
      }

      if (file.size === 0) {
        this.error = 'O arquivo está vazio.'
        return false
      }

      const entry = {
        id: `${Date.now()}-${Math.random()}`,
        name: file.name,
        date: new Date().toLocaleString('pt-BR'),
        rows: 0,
        errors: 0,
        warnings: 0,
        validRows: 0,
        invalidRows: 0,
        status: 'PROCESSANDO'
      }

      this.selectedFile = file
      this.history.unshift(entry)

      try {
        const rows = readRows(await file.arrayBuffer(), extension)
        const { validos, invalidos, erros, avisos } = validarRegistros(rows)
        const totalLinhas = validos.length + invalidos.length

        if (!totalLinhas) {
          throw new Error('A planilha está vazia ou contém apenas o cabeçalho.')
        }

        const status = validos.length ? 'NORMALIZADO' : 'ERRO_SCHEMA'

        this.validationResult = {
          status,
          totalLinhas,
          totalValidos: validos.length,
          totalInvalidos: invalidos.length,
          totalErros: erros.length,
          totalAvisos: avisos.length,
          erros,
          avisos,
          registrosValidos: validos,
          registrosInvalidos: invalidos,
          preview: validos.slice(0, 100),
          arquivo: file.name
        }

        const historyEntry = this.history.find(item => item.id === entry.id)
        if (historyEntry) {
          Object.assign(historyEntry, {
            rows: totalLinhas,
            errors: erros.length,
            warnings: avisos.length,
            validRows: validos.length,
            invalidRows: invalidos.length,
            status
          })
        }

        if (!validos.length) {
          this.error = 'Nenhuma linha passou na validação.'
          return false
        }

        return true
      } catch (error) {
        console.error('Erro ao ler a planilha:', error)

        const historyEntry = this.history.find(item => item.id === entry.id)
        if (historyEntry) {
          historyEntry.status = 'ERRO_SCHEMA'
          historyEntry.errors = 1
        }

        const mensagem = error.message || 'Não foi possível ler o arquivo.'

        this.validationResult = {
          status: 'ERRO_SCHEMA',
          totalLinhas: 0,
          totalValidos: 0,
          totalInvalidos: 0,
          totalErros: 1,
          totalAvisos: 0,
          erros: [{ linha: 1, campo: 'planilha', codigo: 'ERRO_LEITURA', mensagem }],
          avisos: [],
          registrosValidos: [],
          registrosInvalidos: [],
          preview: [],
          arquivo: file.name
        }

        this.error = mensagem
        return false
      }
    },

    removeHistory(id) {
      this.history = this.history.filter(item => item.id !== id)
    },

    clearError() {
      this.error = ''
    },

    clearSelectedFile() {
      this.selectedFile = null
      this.validationResult = null
    },

    clearHistory() {
      this.history = []
    }
  }
})