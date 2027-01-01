# QinSunset

QinSunset is the Java 21 / Maven / Jetty 11 backend of **Qinpel** (*Quick Interface to Power Intelligence*) and the base of the **Pointel** information platform. It serves public files, graphical user interfaces, authorized filesystem access, command dispatching and monitoring, multi-DBMS database queries, structured register CRUD, versioned database migrations, Groovy script execution, remote workstation agent coordination, and runtime server configuration.

* Database migrations API documentation: [MIGRATIONS.md](./MIGRATIONS.md)

## Service Modules & HTTP Endpoints

[`Service.java`](./src/main/java/br/com/pointel/qin_sunset/Service.java) registers 11 HTTP service hooks:

* **PUB** (`/pub/*`): Static public file serving (e.g., [`qin_desk`](../qin_desk), [`qin_soul`](../qin_soul)).
* **APP** (`/list/app`, `/app/*`): Authorized user application listing and static app hosting (`qia_*`).
* **DIR** (`/dir/list`, `/dir/new`, `/dir/copy`, `/dir/move`, `/dir/del`, `/file/read`, `/file/write`, `/file/append`, `/file/copy`, `/file/move`, `/file/del`): Authorized directory and file operations.
* **CMD** (`/list/cmd`, `/cmd/run`): Command listing and asynchronous execution/monitoring.
* **BAS** (`/list/base`, `GET /base`, `GET /base/{name}`, `POST /base`, `PUT /base/{name}`, `DELETE /base/{name}`): Database storage listing and full base CRUD with atomic persistence to `bases.json`, live DBCP2 connection pool lifecycle management, and support for **PostgreSQL**, **MySQL/MariaDB**, **SQLite**, **HSQLDB**, **Apache Derby**, and **Firebird**.
* **REG** (`/reg/top`, `/reg/see`, `/reg/can`, `/reg/new`, `/reg/ask`, `/reg/set`, `/reg/del`): Structured table metadata inspection, permission checks, and CRUD operations.
* **MIG** (`/mig/init`, `/mig/register`, `/mig/definitions`, `/mig/status`, `/mig/plan`, `/mig/upgrade`, `/mig/downgrade`, `/mig/validate`, `/mig/history`, `/mig/baseline`, `/mig/repair`, `/mig/unlock`, `/mig/lock`): Multi-DBMS DDL migration engine with SHA-256 verification, locking, dry-run planning, baseline/repair, and audit logging — see [MIGRATIONS.md](./MIGRATIONS.md).
* **GIZ** (`/list/giz`, `/giz/run`): Groovy 4 script listing and execution with database, PDFBox, Apache POI, and Apache Commons support.
* **TEL** (`/tel/ping`, `/tel/live`): Remote workstation agent module (`Tel`) used by [`qin_suntel`](../qin_suntel), currently providing ping and liveness heartbeat registration persisted to SQLite (`serves_tel.sdb`).
* **UTL** (`/ping`, `/lang`, `/enter`, `/logged`, `/config/*`, `/issued`, plus redirect rules): Health check, language, authentication/session endpoints, config lookup, async process output polling, and default `/` to `/pub/qin_desk/index.html` redirect.
* **WAY** (`/way/setup`, `/way/bases`, `/way/users`, `/way/groups`): Administrative endpoints for reading and updating server configuration files.

## Configuration & CLI Options

[`QinSunset.java`](./src/main/java/br/com/pointel/qin_sunset/QinSunset.java) loads runtime JSON configuration from the working directory:

* `setup.json`: Server settings and service flags. Defaults in [`Setup.java`](./src/main/java/br/com/pointel/qin_sunset/core/Setup.java) use host `localhost`, port `5490`, language `en`, and all `serves*` flags `false`. Deployment presets are provided in [`setup-test.json`](./setup-test.json) (port `8080`) and [`setup-prod.json`](./setup-prod.json) (port `80`).
* `bases.json`, `users.json`, and `groups.json`: Database connections, user credentials/permissions, and permission groups.

### CLI Flags

| Flag | Long Option | Description |
| --- | --- | --- |
| `-?` | `--help` | Print usage information |
| `-n` | `--name <arg>` | Server name |
| `-l` | `--lang <arg>` | Default server language |
| `-h` | `--host <arg>` | Host address to bind |
| `-p` | `--port <arg>` | Port to listen on |
| `-f` | `--folder <arg>` | Base working folder |
| `-u` | `--serves-pub` | Enable public files module (`PUB`) |
| `-a` | `--serves-app` | Enable applications module (`APP`) |
| `-d` | `--serves-dir` | Enable directories/files module (`DIR`) |
| `-c` | `--serves-cmd` | Enable commands module (`CMD`) |
| `-b` | `--serves-bas` | Enable database storage module (`BAS`) |
| `-r` | `--serves-reg` | Enable register CRUD module (`REG`) |
| `-m` | `--serves-mig` | Enable database migrations module (`MIG`) |
| `-g` | `--serves-giz` | Enable Groovy scripts module (`GIZ`) |
| `-t` | `--serves-tel` | Enable workstation agent module (`TEL`) |

## Project Structure

* `src/main/java/br/com/pointel/qin_sunset/`:
  * `QinSunset.java` and `Service.java`: CLI entrypoint and embedded Jetty server
  * `core/`: Runtime configuration, auth/permissions, users, groups, and issued process state
  * `hook/`: HTTP servlet definitions (`Serves*.java`)
  * `ords/`: Business logic handlers (`Orders*.java`)
  * `swap/`: Request/response DTOs and constants
  * `work/`: Execution runners and the migration engine (`MigEngine`, `MigDialect`, `MigLockManager`, `MigRiskAnalyzer`, `MigSqlSplitter`)
* `src/main/java/br/com/pointel/wiz_jarch/`: Embedded Java architecture utilities (`data/`, `flow/`, `mage/`)
* `src/test/java/br/com/pointel/qin_sunset/mig/`: JUnit 5 tests (`MigDialectTest`, `MigEngineTest`, `MigSqlSplitterTest`, `ServesMigHttpTest`)

## Build, Test & Deployment

### Prerequisites

* **Java 21** and **Maven**
* **Python 3** (for deployment scripts)

### Maven Commands ([`pom.xml`](./pom.xml))

* `mvn test`: Runs the JUnit 5 test suite.
* `mvn clean install` (or `mvn clean package`): Builds `./dist/qin_sunset.jar` and copies runtime dependencies to `./dist/lib/`.

### Deployment Scripts

Run from inside `qin_sunset/`:

* `python put_test.py`: Runs `mvn clean install` and deploys `dist/`, [`setup-test.json`](./setup-test.json) (as `setup.json`), `qinpel.bat`, and `qinpel.sh` to `../dist/test/`.
* `python put_prod.py`: Runs `mvn clean install` and deploys `dist/`, [`setup-prod.json`](./setup-prod.json) (as `setup.json`), `qinpel.bat`, and `qinpel.sh` to `../dist/prod/`.

### Running

Start the server directly or from the deployed `dist/test/` or `dist/prod/` folder:

* `java -jar qin_sunset.jar [options]`
* `qinpel.bat` (Windows) or `./qinpel.sh` (Linux/macOS), which invoke `../jre/bin/java -jar qin_sunset.jar`

## License

Licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See [LICENSE.txt](./LICENSE.txt) for details.
