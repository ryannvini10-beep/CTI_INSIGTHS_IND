import pandas as pd
import logging
from sqlalchemy.engine import Engine
from typing import Any
 
from limpeza import tratar
from analise import calcular
from banco import criar_lote, gravar_resultado, marcar_erro
 
log = logging.getLogger("analytics")
 
 
def processar_lote(
    engine: Engine,
    arquivo_nome: str,
    linhas: list[dict[str, Any]],
    recebidas: int,
    invalidas: int,
    com_aviso: int
) -> int:
 
    # 1. Criar o lote no banco de dados
    lote_id = criar_lote(
        engine=engine,
        arquivo_nome=arquivo_nome,
        recebidas=recebidas,
        invalidas=invalidas,
        validas=len(linhas),
        com_aviso=com_aviso
    )
 
    try:
        # 2. Extração: converter os dados JSON em DataFrame
        df = pd.DataFrame(linhas).astype(object)
 
        # 3. Transformação: limpar e padronizar os dados
        resultado = tratar(df)
 
        # 4. Verificar se existem dados válidos
        if resultado.tratado.empty:
            raise ValueError(
                "Nenhuma linha válida após a limpeza."
            )
 
        # 5. Calcular a quantidade de linhas rejeitadas
        rejeitadas_etl = len(resultado.rejeitadas)
 
        # 6. Calcular as estatísticas
        estatisticas = calcular(
            resultado,
            recebidas
        )
 
        # 7. Carga: gravar os resultados no PostgreSQL
        gravar_resultado(
            engine=engine,
            lote_id=lote_id,
            tratado=resultado.tratado,
            payload=estatisticas,
            rejeitadas_etl=rejeitadas_etl
        )
 
        log.info("Lote %s processado com sucesso.", lote_id)
 
        # 8. Retornar o identificador do lote
        return lote_id
 
    except Exception as erro:
 
        log.exception("Erro ao processar o lote %s", lote_id)
 
        # Atualizar o status do lote no banco de dados
        try:
            marcar_erro(
                engine=engine,
                lote_id=lote_id,
                mensagem=str(erro)
            )
        except Exception:
            log.exception("Não foi possível registrar o erro do lote.")
 
        # Propagar o erro para a API
        raise