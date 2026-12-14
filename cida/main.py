from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any

# Importa a sua função de ETL criada em processar_lote.py
from processar_lote import processar_lote

# Instância principal exigida pelo Uvicorn (python -m uvicorn main:app --reload)
app = FastAPI(title="ETL Python API", version="1.0")

# Estrutura dos dados que o Spring Boot vai enviar para o FastAPI
class LotePayload(BaseModel):
    arquivo_nome: str
    linhas: List[Dict[str, Any]]
    recebidas: int
    invalidas: int
    com_aviso: int

@app.get("/")
def home():
    return {"status": "API Python em execução", "porta": 8000}

@app.post("/api/lotes/processar")
def executar_processamento(payload: LotePayload):
    try:
        # Nota: Aqui você deve passar a sua engine de conexão com o banco Azure.
        # Exemplo: engine = banco.conectar() (ou importar do seu módulo de banco)
        engine = None  # Ajuste conforme a inicialização do seu banco.py
        
        lote_id = processar_lote(
            engine=engine,
            arquivo_nome=payload.arquivo_nome,
            linhas=payload.linhas,
            recebidas=payload.recebidas,
            invalidas=payload.invalidas,
            com_aviso=payload.com_aviso
        )
        return {"mensagem": "Lote processado com sucesso", "lote_id": lote_id}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))