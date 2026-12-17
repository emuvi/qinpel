# Sistema de Migrações do QinSunset

O módulo de migrações do `qin_sunset` permite gerenciar a evolução estrutural (DDL) das bases configuradas no Qinpel (`bases.json`) diretamente via API REST autenticada, com versionamento imutável, verificação por SHA-256, exclusão mútua, reversibilidade planejada (`upgrade` / `downgrade`), simulação (`plan`) e trilha imutável de auditoria.

---

## 1. Ativação

O serviço de migrações exige que tanto o acesso às bases (`servesBas`) quanto o módulo de migrações (`servesMig`) estejam habilitados.

### Via `setup.json`
```json
{
  "servesBas": true,
  "servesMig": true
}
```

### Via linha de comando
```bash
java -jar qin_sunset.jar -b -m
# ou
java -jar qin_sunset.jar --serves-bas --serves-mig
```

### Permissões de usuário
- **Operações de escrita/administração** (`init`, `register`, `upgrade`, `downgrade`, `baseline`, `repair`, `unlock`, `DELETE /mig/lock`): exigem usuário autenticado com `master: true`.
- **Operações de leitura/simulação** (`definitions`, `status`, `plan`, `validate`, `history`): exigem usuário autenticado com `master: true` ou permissão `allowBas` na base consultada.

---

## 2. Estrutura de Dados (Tabelas prefixadas com `qinpel`)

O comando `POST /mig/init` cria de forma idempotente 4 tabelas na própria base alvo selecionada:

| Tabela | Finalidade |
| --- | --- |
| `qinpel_mig_definitions` | Catálogo imutável das migrações registradas via API (`version`, `name`, `up_sql`, `down_sql`, `up_checksum`, `down_checksum`, flags `transactional`, `reversible`, `destructive_up`, `destructive_down`). |
| `qinpel_mig_state` | Estado consolidado apenas das versões ativamente aplicadas (ou em estado `DIRTY`), com `applied_order` monotônico para `downgrade` na ordem inversa exata. |
| `qinpel_mig_log` | Trilha de auditoria append-only e imutável de toda operação (`INIT`, `UP`, `DOWN`, `BASELINE`, `REPAIR`, `UNLOCK`) e de cada statement executado (`SUCCESS`, `FAILED`, `ROLLED_BACK`). Nunca sofre `UPDATE` ou `DELETE`. |
| `qinpel_mig_lock` | Controle de concorrência distribuída via registro de *lease* com `owner_token` e `expires_at`. |

Índices criados em `qinpel_mig_log`:
- `idx_qinpel_mig_log_run (run_id)`
- `idx_qinpel_mig_log_ver (version)`
- `idx_qinpel_mig_log_time (executed_at)`

---

## 3. Endpoints REST (`/mig/*`)

Todas as requisições exigem sessão autenticada obtida em `POST /enter` (cookie de sessão Jetty) e todas as respostas utilizam `Content-Type: application/json; charset=UTF-8`.

### Resumo das rotas

| Método e Rota | Permissão | Finalidade | Códigos típicos |
| --- | --- | --- | --- |
| `POST /mig/init` | Master | Inicializa o esquema `qinpel_mig_*` na base alvo | `201 Created` / `200 OK` |
| `POST /mig/register` | Master | Registra uma definição imutável de migração (idempotente se checksum igual) | `201 Created` / `200 OK` / `409 Conflict` |
| `GET` ou `POST /mig/definitions` | Leitura na base | Lista as definições registradas na base | `200 OK` |
| `GET` ou `POST /mig/status` | Leitura na base | Estado atual (`NOT_INITIALIZED`, `HEALTHY`, `DIRTY`, `LOCKED`), aplicadas, pendentes e lock | `200 OK` |
| `POST /mig/plan` | Leitura na base | Simula `UPGRADE` ou `DOWNGRADE` (*dry-run* sem alterar o banco) | `200 OK` |
| `POST /mig/upgrade` | Master | Aplica migrações pendentes até `toVersion` ou `latest` | `200 OK` / `409` / `422` / `500` |
| `POST /mig/downgrade` | Master | Reverte por `steps` ou até `toVersion` | `200 OK` / `400` / `409` / `422` / `500` |
| `POST /mig/validate` | Leitura na base | Valida integridade de checksums e ausência de estado `DIRTY` | `200 OK` / `409 Conflict` |
| `GET` ou `POST /mig/history` | Leitura na base | Consulta paginada ao log imutável `qinpel_mig_log` | `200 OK` |
| `POST /mig/baseline` | Master | Marca uma base legada como estando na versão alvo sem rodar DDL | `200 OK` / `409` / `422` |
| `POST /mig/repair` | Master | Resolve estado `DIRTY` (`REMOVE` ou `MARK_APPLIED`) com justificativa | `200 OK` / `409` |
| `POST /mig/unlock` | Master | Libera lock expirado (ou ativo com `force: true`) | `200 OK` / `409` |
| `DELETE /mig/lock` | Master | Atalho administrativo via query (`?base=...&force=true&reason=...`) | `200 OK` / `409` |

### Exemplos de Payloads

#### 1. Inicializar o esquema de migrações em uma base
`POST /mig/init` (aceita JSON ou texto puro com o nome da base):
```json
{
  "base": "incorpel"
}
```
Resposta `201 Created`:
```json
{
  "base": "incorpel",
  "dialect": "POSTGRESQL",
  "initialized": true,
  "createdTables": [
    "qinpel_mig_definitions",
    "qinpel_mig_state",
    "qinpel_mig_log",
    "qinpel_mig_lock"
  ],
  "existingTables": [],
  "runId": "8b7d89f8-63b3-4784-b8fc-28a3919c87a9"
}
```

#### 2. Registrar uma migração
`POST /mig/register`:
```json
{
  "base": "incorpel",
  "version": "20261217101500",
  "name": "create_orders_table",
  "description": "Cria tabela orders e índice por customer_id",
  "author": "time-plataforma",
  "transactional": true,
  "reversible": true,
  "upSql": "CREATE TABLE orders (id BIGSERIAL PRIMARY KEY, customer_id BIGINT NOT NULL); CREATE INDEX idx_orders_customer ON orders (customer_id);",
  "downSql": "DROP INDEX IF EXISTS idx_orders_customer; DROP TABLE IF EXISTS orders;"
}
```
- Se `reversible` não for informado, assume `true` quando `downSql` é fornecido e `false` caso contrário.
- `destructiveUp` e `destructiveDown` são detectados automaticamente via análise estática (`DROP TABLE`, `DROP COLUMN`, `TRUNCATE`, `DROP SCHEMA`, `DROP VIEW`, etc.) quando omitidos.
- Reenviar a mesma `version` com o mesmo conteúdo retorna `200 OK` com `alreadyExisted: true`; conteúdo diferente retorna `409 Conflict` (`DEFINITION_CONFLICT`).

#### 3. Simular plano (*dry-run*)
`POST /mig/plan`:
```json
{
  "base": "incorpel",
  "direction": "UPGRADE",
  "toVersion": "latest"
}
```
Para simular downgrade:
```json
{
  "base": "incorpel",
  "direction": "DOWNGRADE",
  "steps": 1
}
```

#### 4. Executar Upgrade
`POST /mig/upgrade`:
```json
{
  "base": "incorpel",
  "toVersion": "latest",
  "allowDestructive": false,
  "lockTimeoutMs": 5000,
  "statementTimeoutMs": 60000,
  "reason": "Deploy release v1.0"
}
```

#### 5. Executar Downgrade
`POST /mig/downgrade` (informe **apenas** `steps` **ou** `toVersion`; enviar ambos ou nenhum retorna `400 INVALID_DOWNGRADE_TARGET`):
```json
{
  "base": "incorpel",
  "steps": 1,
  "confirmDestructive": true,
  "lockTimeoutMs": 5000,
  "statementTimeoutMs": 60000,
  "reason": "Rollback aprovado"
}
```

#### 6. Consultar Histórico Imutável
`GET /mig/history?base=incorpel&version=20261217101500&direction=DOWN&limit=50&offset=0`
ou `POST /mig/history`:
```json
{
  "base": "incorpel",
  "direction": "UP",
  "status": "SUCCESS",
  "limit": 50,
  "offset": 0
}
```

#### 7. Baseline e Repair
`POST /mig/baseline`:
```json
{
  "base": "incorpel",
  "toVersion": "20261217101500",
  "reason": "Banco legado já em produção nessa versão"
}
```
`POST /mig/repair`:
```json
{
  "base": "incorpel",
  "version": "20261217102000",
  "action": "REMOVE",
  "reason": "Tabela parcial removida manualmente após falha no statement 2"
}
```
(`action` aceita `"REMOVE"` ou `"MARK_APPLIED"`).

---

## 4. Comportamento Multi-SGBD e Garantias

O motor detecta automaticamente o dialeto a partir da configuração da base (`BasedWays` / `DatabaseMetaData`) entre **PostgreSQL**, **MySQL/MariaDB**, **SQLite**, **HSQLDB**, **Apache Derby** e **Firebird**:

- **DDL Transacional vs. Não Transacional**:
  - **PostgreSQL, SQLite, Derby e Firebird**: suportam DDL transacional quando `transactional = true`. Em caso de falha no meio da migração, toda a migração sofre `ROLLBACK`, a tabela `qinpel_mig_state` permanece intacta e os statements anteriores/atual são gravados em `qinpel_mig_log` como `ROLLED_BACK` e `FAILED` fora da transação desfeita.
  - **MySQL e HSQLDB** (ou migrações marcadas com `transactional: false`, como `CREATE INDEX CONCURRENTLY` no PostgreSQL): instruções DDL fazem commit implícito. Se uma migração de múltiplos statements falhar a partir do 2º statement, a versão é registrada em `qinpel_mig_state` com `status = 'DIRTY'`, bloqueando novos `upgrade`/`downgrade` com `409 DIRTY_STATE` até intervenção manual auditada via `POST /mig/repair`.
- **Concorrência e Timeouts Defensivos**:
  - Toda operação de mutação adquire trava local por base + *advisory lock* nativo (em PostgreSQL via `pg_try_advisory_lock` e MySQL via `GET_LOCK`) + registro de *lease* em `qinpel_mig_lock`.
  - `lockTimeoutMs` e `statementTimeoutMs` configuram timeouts defensivos por conexão (ex.: `lock_timeout` / `statement_timeout` no PostgreSQL, `lock_wait_timeout` no MySQL, `PRAGMA busy_timeout` no SQLite) e são restaurados antes de devolver a conexão ao pool.

### Códigos de Erro Padronizados (`MigErrorRes`)
- `400 Bad Request`: parâmetros ausentes ou inválidos (`MISSING_BASE`, `INVALID_VERSION`, `INVALID_DOWNGRADE_TARGET`, `INVALID_JSON`, etc.).
- `403 Forbidden`: `servesBas`/`servesMig` desabilitado, usuário não autenticado ou sem permissão.
- `404 Not Found`: base não encontrada em `bases.json` (`BASE_NOT_FOUND`).
- `409 Conflict`: esquema não inicializado (`SCHEMA_NOT_INITIALIZED`), lock em uso (`LOCK_CONFLICT`), versão já registrada com conteúdo diferente (`DEFINITION_CONFLICT`), checksum divergente (`CHECKSUM_MISMATCH`) ou estado `DIRTY` (`DIRTY_STATE`).
- `422 Unprocessable Entity`: caminho de downgrade contém migração não reversível (`NOT_REVERSIBLE`), operação destrutiva sem confirmação (`DESTRUCTIVE_NOT_CONFIRMED`) ou versão alvo inexistente/não aplicada.
- `500 Internal Server Error`: erro SQL durante execução (retorna `runId`, `failedVersion`, `statementOrder` e flag `dirty`).
