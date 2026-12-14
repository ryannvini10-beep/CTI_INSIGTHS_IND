package com.senai.projintrv.service;

import org.springframework.stereotype.Service;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class PythonEtlService {

    public void enviar(
        String arquivoNome,
        int totalLinhas,
        int linhasInvalidas,
        int comAviso,
        List linhasValidas
    ) {
    }

    public Map<String, Object> processarLinhasValidadas(Object pedido) {
        Map<String, Object> resp = new HashMap<>();
        resp.put("status", "processado");
        return resp;
    }
}